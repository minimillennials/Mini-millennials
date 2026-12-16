from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import uuid
import asyncio
import logging
import re
import json
import time
from collections import defaultdict, deque
from datetime import date, datetime, timezone, timedelta
from typing import Any, Literal, Optional

import bcrypt
import jwt
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, ValidationError, field_validator

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

# Interactive API docs are off unless explicitly enabled (ENABLE_API_DOCS=true), e.g. for local dev.
_DOCS_ENABLED = os.environ.get("ENABLE_API_DOCS", "").strip().lower() in ("1", "true", "yes")
app = FastAPI(
    title="Little Sprouts Preschool API",
    docs_url="/docs" if _DOCS_ENABLED else None,
    redoc_url=None,
    openapi_url="/openapi.json" if _DOCS_ENABLED else None,
)
api_router = APIRouter(prefix="/api")

JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALGORITHM = "HS256"
ADMIN_EMAIL = os.environ["ADMIN_EMAIL"].lower()
ADMIN_PASSWORD = os.environ["ADMIN_PASSWORD"]

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

from notifications import (
    notify_owner_admission,
    notify_owner_enquiry,
)


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


# Used to spend the same bcrypt time when the email is unknown (avoids revealing which emails exist).
_DUMMY_HASH = bcrypt.hashpw(b"not-a-real-password", bcrypt.gensalt()).decode("utf-8")


def create_token(email: str) -> str:
    payload = {"sub": email, "role": "admin", "exp": datetime.now(timezone.utc) + timedelta(hours=12)}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


security = HTTPBearer(auto_error=False)


async def get_admin(creds: HTTPAuthorizationCredentials = Depends(security)):
    if not creds:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(creds.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    if not isinstance(payload, dict):
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    subject = payload.get("sub")
    if not isinstance(subject, str) or not subject.strip() or payload.get("role") != "admin":
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    user = await db.users.find_one({"email": subject.strip().lower()}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


# ---------- Rate limiting (in-memory, per process) ----------
# Fine for a single worker. With several workers/instances each keeps its own counters;
# move to a shared store (or the reverse proxy) if the app is scaled out.
_TRUST_PROXY = os.environ.get("TRUST_PROXY", "").strip().lower() in ("1", "true", "yes")
_rate_hits: dict[str, deque] = defaultdict(deque)


def _client_ip(request: Request) -> str:
    if _TRUST_PROXY:
        forwarded = request.headers.get("x-forwarded-for", "")
        first = forwarded.split(",")[0].strip()
        if first:
            return first
    return request.client.host if request.client else "unknown"


def rate_limit(name: str, limit: int, window_seconds: int):
    async def dependency(request: Request):
        now = time.monotonic()
        key = f"{name}:{_client_ip(request)}"
        hits = _rate_hits[key]
        while hits and now - hits[0] > window_seconds:
            hits.popleft()
        if len(hits) >= limit:
            retry_after = max(1, int(window_seconds - (now - hits[0])))
            raise HTTPException(
                status_code=429,
                detail="Too many requests. Please try again later.",
                headers={"Retry-After": str(retry_after)},
            )
        hits.append(now)
        if len(_rate_hits) > 10000:
            for stale in [k for k, v in _rate_hits.items() if not v or now - v[-1] > 3600]:
                _rate_hits.pop(stale, None)
    return dependency


login_rate_limit = rate_limit("login", 10, 15 * 60)
form_rate_limit = rate_limit("form", 5, 10 * 60)


# ---------- Background notifications ----------
_background_tasks: set = set()


async def _notify_and_record(collection, doc: dict, notifier) -> None:
    """Run the owner notification and store the outcome (no PII) on the record."""
    try:
        result = await notifier(doc)
    except Exception as e:
        logger.error("Notification task failed: %s", type(e).__name__)
        result = {"status": "failed", "reason": type(e).__name__}
    try:
        await collection.update_one(
            {"id": doc["id"]},
            {"$set": {"notifications": result, "notified_at": datetime.now(timezone.utc).isoformat()}},
        )
    except Exception as e:
        logger.error("Could not store notification status: %s", type(e).__name__)


def _spawn_notification(collection, doc: dict, notifier) -> None:
    # Keep a reference so the task is not garbage-collected mid-flight.
    task = asyncio.create_task(_notify_and_record(collection, doc, notifier))
    _background_tasks.add(task)
    task.add_done_callback(_background_tasks.discard)


class LoginInput(BaseModel):
    email: str
    password: str


_EMAIL_PATTERN = re.compile(
    r"^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@"
    r"(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$"
)
def _required_text(value: Any, field_name: str, max_length: int) -> Any:
    if not isinstance(value, str):
        return value
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field_name} is required")
    if len(cleaned) > max_length:
        raise ValueError(f"{field_name} must be {max_length} characters or fewer")
    return cleaned


def _optional_text(value: Any, field_name: str, max_length: int) -> Any:
    if not isinstance(value, str):
        return value
    cleaned = value.strip()
    if len(cleaned) > max_length:
        raise ValueError(f"{field_name} must be {max_length} characters or fewer")
    return cleaned


def _validated_email(value: Any) -> Any:
    if not isinstance(value, str):
        return value
    cleaned = _required_text(value, "Email", 254)
    local_part = cleaned.partition("@")[0]
    if len(local_part) > 64 or not _EMAIL_PATTERN.fullmatch(cleaned):
        raise ValueError("Enter a valid email address")
    return cleaned


def _validated_phone(value: Any, field_name: str, optional: bool = False) -> Any:
    if not isinstance(value, str):
        return value
    cleaned = value.strip()
    if optional and not cleaned:
        return ""
    if not cleaned:
        raise ValueError(f"{field_name} is required")
    if len(cleaned) > 20:
        raise ValueError(f"Enter a valid {field_name.lower()}")
    has_leading_plus = cleaned.startswith("+")
    number = cleaned[1:] if has_leading_plus else cleaned
    if not number or (has_leading_plus and not ("0" <= number[0] <= "9")):
        raise ValueError(f"Enter a valid {field_name.lower()}")

    digit_count = 0
    in_parentheses = False
    parentheses_used = False
    group_has_digit = False
    separators = " .-"

    for index, character in enumerate(number):
        previous = number[index - 1] if index else None
        following = number[index + 1] if index + 1 < len(number) else None
        is_digit = "0" <= character <= "9"

        if is_digit:
            digit_count += 1
            if in_parentheses:
                group_has_digit = True
        elif character == "(":
            previous_is_digit = previous is not None and "0" <= previous <= "9"
            if parentheses_used or in_parentheses or not (previous is None or previous_is_digit or previous in separators):
                raise ValueError(f"Enter a valid {field_name.lower()}")
            if not (following and "0" <= following <= "9"):
                raise ValueError(f"Enter a valid {field_name.lower()}")
            in_parentheses = True
            parentheses_used = True
            group_has_digit = False
        elif character == ")":
            if not in_parentheses or not group_has_digit or not (previous and "0" <= previous <= "9"):
                raise ValueError(f"Enter a valid {field_name.lower()}")
            in_parentheses = False
        elif character in separators:
            if in_parentheses or not (previous and ("0" <= previous <= "9" or previous == ")")):
                raise ValueError(f"Enter a valid {field_name.lower()}")
            if not (following and ("0" <= following <= "9" or following == "(")):
                raise ValueError(f"Enter a valid {field_name.lower()}")
        else:
            raise ValueError(f"Enter a valid {field_name.lower()}")

    if in_parentheses or not 7 <= digit_count <= 15:
        raise ValueError(f"Enter a valid {field_name.lower()}")
    return cleaned


def _validated_iso_date(value: Any, field_name: str, optional: bool = False) -> Any:
    if not isinstance(value, str):
        return value
    cleaned = value.strip()
    if optional and not cleaned:
        return ""
    if not cleaned:
        raise ValueError(f"{field_name} is required")
    try:
        parsed = date.fromisoformat(cleaned)
    except ValueError as exc:
        raise ValueError(f"{field_name} must be a valid YYYY-MM-DD date") from exc
    if parsed.isoformat() != cleaned:
        raise ValueError(f"{field_name} must use YYYY-MM-DD format")
    return cleaned


class EnquiryInput(BaseModel):
    parent_name: str
    child_name: str
    child_age: str
    phone: str
    email: str
    program: str = ""
    preferred_timing: str = ""
    visit_date: str = ""
    message: str = ""

    @field_validator("parent_name", "child_name", mode="before")
    @classmethod
    def validate_names(cls, value: str) -> str:
        return _required_text(value, "Name", 100)

    @field_validator("child_age", mode="before")
    @classmethod
    def validate_child_age(cls, value: str) -> str:
        return _required_text(value, "Child age", 40)

    @field_validator("phone", mode="before")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        return _validated_phone(value, "Phone number")

    @field_validator("email", mode="before")
    @classmethod
    def validate_email(cls, value: str) -> str:
        return _validated_email(value)

    @field_validator("program", mode="before")
    @classmethod
    def validate_program(cls, value: str) -> str:
        return _optional_text(value, "Program", 100)

    @field_validator("preferred_timing", mode="before")
    @classmethod
    def validate_preferred_timing(cls, value: str) -> str:
        return _optional_text(value, "Preferred timing", 100)

    @field_validator("visit_date", mode="before")
    @classmethod
    def validate_visit_date(cls, value: str) -> str:
        return _validated_iso_date(value, "Visit date", optional=True)

    @field_validator("message", mode="before")
    @classmethod
    def validate_message(cls, value: str) -> str:
        return _optional_text(value, "Message", 2000)


class GalleryInput(BaseModel):
    url: str
    caption: str = ""
    category: str = "Classrooms"

    @field_validator("url", mode="before")
    @classmethod
    def validate_url(cls, value: str) -> str:
        cleaned = _required_text(value, "Image URL", 2000)
        if not isinstance(cleaned, str):
            return cleaned
        is_https = cleaned.lower().startswith("https://") and len(cleaned) > len("https://")
        is_site_path = cleaned.startswith("/") and not cleaned.startswith("//")
        if (not is_https and not is_site_path) or re.search(r"\s", cleaned):
            raise ValueError("Image URL must start with https:// (or be a site path like /photo.jpg)")
        return cleaned

    @field_validator("caption", mode="before")
    @classmethod
    def validate_caption(cls, value: str) -> str:
        return _optional_text(value, "Caption", 200)

    @field_validator("category", mode="before")
    @classmethod
    def validate_category(cls, value: str) -> str:
        return _required_text(value, "Category", 50)


class EnquiryStatusInput(BaseModel):
    status: Literal["New", "Contacted", "Tour Scheduled"]


class AdmissionStatusInput(BaseModel):
    status: Literal["New", "Contacted", "Visit Scheduled", "Admitted"]


class AdmissionInput(BaseModel):
    child_name: str
    dob: str
    gender: str
    class_applying: str
    parent_name: str
    relation: str
    phone: str
    whatsapp: str = ""
    email: str
    address: str = ""
    message: str = ""

    @field_validator("child_name", "parent_name", mode="before")
    @classmethod
    def validate_names(cls, value: str) -> str:
        return _required_text(value, "Name", 100)

    @field_validator("dob", mode="before")
    @classmethod
    def validate_date_of_birth(cls, value: str) -> str:
        cleaned = _validated_iso_date(value, "Date of birth")
        if date.fromisoformat(cleaned) > datetime.now(timezone.utc).date():
            raise ValueError("Date of birth cannot be in the future")
        return cleaned

    @field_validator("gender", mode="before")
    @classmethod
    def validate_gender(cls, value: str) -> str:
        return _required_text(value, "Gender", 30)

    @field_validator("class_applying", mode="before")
    @classmethod
    def validate_class_applying(cls, value: str) -> str:
        return _required_text(value, "Class applying for", 100)

    @field_validator("relation", mode="before")
    @classmethod
    def validate_relation(cls, value: str) -> str:
        return _required_text(value, "Relation", 40)

    @field_validator("phone", mode="before")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        return _validated_phone(value, "Phone number")

    @field_validator("whatsapp", mode="before")
    @classmethod
    def validate_whatsapp(cls, value: str) -> str:
        return _validated_phone(value, "WhatsApp number", optional=True)

    @field_validator("email", mode="before")
    @classmethod
    def validate_email(cls, value: str) -> str:
        return _validated_email(value)

    @field_validator("address", mode="before")
    @classmethod
    def validate_address(cls, value: str) -> str:
        return _optional_text(value, "Address", 500)

    @field_validator("message", mode="before")
    @classmethod
    def validate_message(cls, value: str) -> str:
        return _optional_text(value, "Message", 2000)


DEFAULT_CONTENT = {
    "key": "main",
    "school_name": "MINI MILLENNIALS",
    "tagline": "Preschool & Daycare Activity Centre",
    "hero_line1": "Where",
    "hero_line2": "growing minds",
    "hero_line3": "bloom.",
    "hero_subtitle": "A joyful preschool, daycare and activity centre in the heart of Kolkata, where children aged 1.5–5.5 learn through play, imagination and gentle structure.",
    "hero_image": "/classroom-1.jpg",
    "established": "2026",
    "admissions_note": "Admissions Open 2026–27",
    "about_intro": "Mini Millennials, Kolkata, began with one simple belief — childhood deserves wonder. Our campus blends the warmth of a home with the curiosity of a laboratory, giving every child room to grow roots and wings at their own pace.",
    "founder_note": "We don't prepare children for school. We prepare them for life — one story, one muddy puddle, one 'why?' at a time.",
    "founder_name": "The Mini Millennials Team",
    "founder_role": "Founders & Centre Heads",
    "stats": [
        {"value": "1:8", "label": "Teacher–Child Ratio"},
        {"value": "100%", "label": "Safe, CCTV-secured Campus"},
        {"value": "40+", "label": "Weekly Activities"},
        {"value": "4", "label": "Classes from Playgroup to UKG"},
    ],
    "chapters": [
        {"title": "Our Philosophy", "text": "Childhood is not a race. We follow a play-based, child-led approach where curiosity sets the syllabus. Every day blends free exploration with gentle routines — circle time, stories, art, music and outdoor play — so children build confidence, language and friendships naturally."},
        {"title": "Safety First, Always", "text": "CCTV-monitored classrooms, verified and trained staff, secure pick-up gates, child-safe furniture and pediatric first-aid certified educators. Parents receive daily photo updates, and our doors open only for authorised guardians. Nothing matters more than your child's safety."},
        {"title": "Play-Meets-Purpose Curriculum", "text": "Our STEAM-powered curriculum turns play into preparation — sensory bins become science labs, block corners become engineering studios, and story time builds early literacy. By kindergarten, our sprouts are reading-ready, number-confident and endlessly curious."},
    ],
    "classes": [
        {"name": "Playgroup", "age": "1.5 – 2.5 yrs", "essay": "Our playgroup is a warm, sunlit world built for a child's very first steps into learning. Soft play corners, sensory bins, picture books and gentle music fill the room, while loving educators guide toddlers through songs, rhymes and free exploration. There is no pressure here — only play with purpose. By the end of playgroup, children separate from parents happily, follow simple routines, speak early words and phrases, learn to share and take turns, and build strong motor skills through climbing, stacking and scribbling. Most importantly, they fall in love with coming to school — the finest foundation a child can get."},
        {"name": "Nursery", "age": "2.5 – 3.5 yrs", "essay": "Nursery at Mini Millennials turns curiosity into confidence. Our classrooms buzz with storytelling, puppet shows, art, sand and water play, and joyful early-phonics games. Children discover letters, numbers, colours and shapes through hands-on activity stations instead of rote drills, while circle time builds language, listening and friendship. Outdoor play keeps growing bodies strong. By the end of nursery, children speak in full sentences, hold crayons with control, count objects, recite rhymes from memory, express their needs clearly and play cooperatively with classmates — curious, happy and fully ready for the gentle structure of kindergarten."},
        {"name": "Lower Kindergarten", "age": "3.5 – 4.5 yrs", "essay": "Lower Kindergarten is where little learners become little readers. Through phonics, pattern games and playful writing practice, children begin blending sounds, tracing letters and recognising everyday words. Number work comes alive with blocks, beads and real-life counting, while theme-based projects on family, seasons, animals and festivals widen their world. Art, music and role play keep imagination at the centre of every day. By the end of Lower Kindergarten, children read simple words, write letters and numbers, speak confidently before classmates, follow multi-step instructions and show growing independence in their daily routines."},
        {"name": "Upper Kindergarten", "age": "4.5 – 5.5 yrs", "essay": "Upper Kindergarten prepares children to walk into big school with their heads held high. Reading grows from words to sentences and small storybooks; writing flows from letters to words and simple sentences; maths explores numbers, patterns, comparisons and early addition — all through games, never pressure. Children lead show-and-tell, work in teams, solve little problems and take charge of classroom jobs, building responsibility and self-belief. By the end of Upper Kindergarten, a Mini Millennials graduate reads independently, writes neatly, thinks logically, asks wonderful questions and manages their own belongings — school-ready, socially confident and emotionally secure."},
    ],
    "fees": [
        {"name": "Playgroup", "age": "1.5 – 2.5 yrs", "price": "₹2,800", "period": "/month", "popular": False, "features": ["9 AM – 12 PM · Mon–Fri", "Play-based learning", "Snacks included", "1:8 educator ratio"]},
        {"name": "Nursery", "age": "2.5 – 3.5 yrs", "price": "₹3,200", "period": "/month", "popular": True, "features": ["9 AM – 12 PM · Mon–Fri", "Phonics & early numeracy", "Art, music & movement", "Snacks included"]},
        {"name": "Lower Kindergarten", "age": "3.5 – 4.5 yrs", "price": "₹3,500", "period": "/month", "popular": False, "features": ["9 AM – 12 PM · Mon–Fri", "Reading & writing readiness", "STEAM projects", "Weekly assessments"]},
        {"name": "Upper Kindergarten", "age": "4.5 – 5.5 yrs", "price": "₹3,800", "period": "/month", "popular": False, "features": ["9 AM – 12 PM · Mon–Fri", "School-readiness program", "Confident public speaking", "Weekly assessments"]},
    ],
    "timings": [
        {"label": "School Hours (All Classes)", "time": "9:00 AM – 12:00 PM"},
        {"label": "Office Hours", "time": "9:00 AM – 12:00 PM"},
    ],
    "faqs": [
        {"q": "What is the right age for admission?", "a": "We welcome children from 1.5 years into Playgroup, 2.5 years into Nursery, 3.5 years into Lower Kindergarten and 4.5 years into Upper Kindergarten. Classes run 9:00 AM to 12:00 PM, Monday to Friday, and admissions are open throughout the year, subject to seat availability."},
        {"q": "Do you provide meals and snacks?", "a": "Yes. Our in-house kitchen prepares fresh, nutritionist-planned vegetarian meals and snacks. Menus rotate weekly and are shared with parents every Monday. We happily accommodate allergies and dietary preferences."},
        {"q": "How do you keep children safe?", "a": "Our campus is CCTV-monitored with secure, guard-manned gates. All staff are background-verified and first-aid certified. Children are released only to authorised guardians with photo ID, and parents receive daily updates and photos."},
        {"q": "My child is not potty trained. Is that okay?", "a": "Absolutely. Our educators gently support toilet training in partnership with parents, following each child's readiness and routine. Just send a change of clothes — we handle the rest with patience and care."},
        {"q": "How can I reach the school office?", "a": "Call or WhatsApp us on 90625 13155 or 90515 25896 between 9:00 AM and 12:00 PM, Monday to Friday. You can also email minimillennials2026@gmail.com — we usually reply within a few hours."},
        {"q": "How can fees be paid?", "a": "Fees can be paid monthly, quarterly or annually via UPI, bank transfer or card at the school office. Annual plans carry a concession, and sibling discounts apply to the younger child. Visit us at 25A, Shamsul Huda Road, Kolkata 700017 for the detailed fee prospectus."},
    ],
    "contact": {
        "phone": "90625 13155",
        "phone2": "90515 25896",
        "email": "minimillennials2026@gmail.com",
        "address": "25A, Shamsul Huda Road, Ground Floor, Kolkata 700017, West Bengal, India",
        "hours": "Mon – Fri · 9:00 AM – 12:00 PM (School & Office)",
        "map_url": "https://www.google.com/maps?q=25A+Shamsul+Huda+Road,+Kolkata+700017&output=embed",
        "instagram": "mini._millennials",
        "facebook": "mini.millennials1",
    },
    "seo": {
        "title": "MINI MILLENNIALS | Preschool & Daycare Activity Centre, Kolkata",
        "description": "MINI MILLENNIALS — where growing minds bloom. Preschool, daycare and activity centre at Shamsul Huda Road, Kolkata for ages 1.5–5.5. Playgroup to Upper Kindergarten. Call or WhatsApp 90625 13155.",
        "keywords": "preschool in kolkata, daycare in kolkata, playgroup, nursery admission kolkata, lower kindergarten, upper kindergarten, mini millennials, preschool shamsul huda road, activity centre for kids",
    },
}

SEED_GALLERY = [
    {"url": "https://images.unsplash.com/photo-1786292949404-084cbd10c7b1?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NzV8MHwxfHNlYXJjaHw0fHxwcmVzY2hvb2wlMjBjaGlsZHJlbiUyMGNsYXNzcm9vbSUyMGxlYXJuaW5nJTIwcGxheWluZ3xlbnwwfHx8fDE3ODg1OTg3MzR8MA&ixlib=rb-4.1.0&q=85", "caption": "Sunlit kindergarten classroom", "category": "Kindergarten"},
    {"url": "https://images.unsplash.com/photo-1761208663763-c4d30657c910?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NzV8MHwxfHNlYXJjaHwxfHxwcmVzY2hvb2wlMjBjaGlsZHJlbiUyMGNsYXNzcm9vbSUyMGxlYXJuaW5nJTIwcGxheWluZ3xlbnwwfHx8fDE3ODg1OTg3MzR8MA&ixlib=rb-4.1.0&q=85", "caption": "Playgroup discovery corner", "category": "Playgroup"},
    {"url": "https://images.unsplash.com/photo-1777056491418-d4ff81a4ad92?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NzV8MHwxfHNlYXJjaHwyfHxwcmVzY2hvb2wlMjBjaGlsZHJlbiUyMGNsYXNzcm9vbSUyMGxlYXJuaW5nJTIwcGxheWluZ3xlbnwwfHx8fDE3ODg1OTg3MzR8MA&ixlib=rb-4.1.0&q=85", "caption": "Nursery activity table", "category": "Nursery"},
    {"url": "https://images.unsplash.com/photo-1746010531981-3bd12f88e5ce?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1OTV8MHwxfHNlYXJjaHwyfHxkYXljYXJlJTIwa2lkcyUyMHBsYXlncm91bmQlMjBhY3Rpdml0aWVzJTIwYXJ0fGVufDB8fHx8MTc4ODU5ODczNHww&ixlib=rb-4.1.0&q=85", "caption": "Outdoor playground & swings", "category": "Outdoor"},
    {"url": "https://images.unsplash.com/photo-1763218812866-a237afef2cc0?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1OTV8MHwxfHNlYXJjaHwzfHxkYXljYXJlJTIwa2lkcyUyMHBsYXlncm91bmQlMjBhY3Rpdml0aWVzJTIwYXJ0fGVufDB8fHx8MTc4ODU5ODczNHww&ixlib=rb-4.1.0&q=85", "caption": "Rainbow sensory path", "category": "Outdoor"},
    {"url": "https://images.unsplash.com/photo-1707760457564-4a5bc08be1cc?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1OTV8MHwxfHNlYXJjaHwxfHxkYXljYXJlJTIwa2lkcyUyMHBsYXlncm91bmQlMjBhY3Rpdml0aWVzJTIwYXJ0fGVufDB8fHx8MTc4ODU5ODczNHww&ixlib=rb-4.1.0&q=85", "caption": "Activity studio from above", "category": "Activity Studio"},
]


@api_router.get("/")
async def root():
    return {"status": "ok", "service": "Little Sprouts Preschool API"}


@api_router.post("/auth/login", dependencies=[Depends(login_rate_limit)])
async def login(payload: LoginInput):
    email = payload.email.lower().strip()
    user = await db.users.find_one({"email": email})
    password_valid = False
    try:
        stored_hash = user.get("password_hash", "") if user else ""
        password_valid = verify_password(payload.password, stored_hash or _DUMMY_HASH) and bool(user and stored_hash)
    except (TypeError, ValueError):
        password_valid = False
    if not user or not password_valid or user.get("role") != "admin":
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_token(email)
    return {"token": token, "user": {"email": email, "name": user.get("name", "Admin"), "role": "admin"}}


@api_router.get("/auth/me")
async def me(admin=Depends(get_admin)):
    return admin


@api_router.get("/content")
async def get_content():
    doc = await db.site_content.find_one({"key": "main"}, {"_id": 0})
    if not doc:
        await db.site_content.insert_one(dict(DEFAULT_CONTENT))
        doc = await db.site_content.find_one({"key": "main"}, {"_id": 0})
    return doc


_CONTENT_MAX_BYTES = 200_000
_CONTENT_MAX_STRING = 5000
_CONTENT_MAX_LIST = 100
_CONTENT_MAX_DEPTH = 5


def _check_content_value(value: Any, path: str, depth: int = 0) -> None:
    if depth > _CONTENT_MAX_DEPTH:
        raise HTTPException(status_code=422, detail=f"{path}: nested too deeply")
    if value is None or isinstance(value, (bool, int, float)):
        return
    if isinstance(value, str):
        if len(value) > _CONTENT_MAX_STRING:
            raise HTTPException(status_code=422, detail=f"{path}: text is too long")
        return
    if isinstance(value, list):
        if len(value) > _CONTENT_MAX_LIST:
            raise HTTPException(status_code=422, detail=f"{path}: too many items")
        for index, item in enumerate(value):
            _check_content_value(item, f"{path}[{index}]", depth + 1)
        return
    if isinstance(value, dict):
        for child_key, child in value.items():
            if not isinstance(child_key, str) or child_key.startswith("$") or "." in child_key:
                raise HTTPException(status_code=422, detail=f"{path}: invalid field name")
            _check_content_value(child, f"{path}.{child_key}", depth + 1)
        return
    raise HTTPException(status_code=422, detail=f"{path}: unsupported value")


def _sanitize_content(payload: dict) -> dict:
    """Keep only known top-level content fields, with the same type as the defaults."""
    try:
        size = len(json.dumps(payload))
    except (TypeError, ValueError):
        raise HTTPException(status_code=422, detail="Invalid content payload")
    if size > _CONTENT_MAX_BYTES:
        raise HTTPException(status_code=413, detail="Content is too large")
    clean: dict[str, Any] = {}
    for field, value in payload.items():
        if field == "key" or field not in DEFAULT_CONTENT:
            continue  # unknown fields are ignored, never written
        expected = type(DEFAULT_CONTENT[field])
        if not isinstance(value, expected):
            raise HTTPException(status_code=422, detail=f"{field}: expected {expected.__name__}")
        _check_content_value(value, field)
        clean[field] = value
    return clean


@api_router.put("/content")
async def update_content(payload: dict, admin=Depends(get_admin)):
    clean = _sanitize_content(payload)
    if clean:
        await db.site_content.update_one({"key": "main"}, {"$set": clean}, upsert=True)
    return await db.site_content.find_one({"key": "main"}, {"_id": 0})


@api_router.get("/gallery")
async def get_gallery():
    return await db.gallery.find({}, {"_id": 0}).to_list(200)


@api_router.post("/gallery")
async def add_gallery_item(payload: GalleryInput, admin=Depends(get_admin)):
    item = {"id": str(uuid.uuid4()), **payload.model_dump()}
    await db.gallery.insert_one(item)
    item.pop("_id", None)
    return item


# Uploaded photos live in MongoDB (`gallery_files`), so they survive redeploys on hosts with an
# ephemeral disk. One document per file: the size cap keeps it well under MongoDB's 16 MB limit.
MAX_UPLOAD_BYTES = 5 * 1024 * 1024
_MEDIA_PREFIX = "/api/media/"


def _sniff_image_type(data: bytes) -> Optional[str]:
    """Identify the image from its leading bytes; the client's Content-Type is not trusted."""
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data.startswith((b"GIF87a", b"GIF89a")):
        return "image/gif"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


async def _read_upload(request: Request) -> bytes:
    too_large = HTTPException(status_code=413, detail="Image is too large (maximum 5 MB)")
    declared = request.headers.get("content-length", "")
    if declared.isdigit() and int(declared) > MAX_UPLOAD_BYTES:
        raise too_large
    data = bytearray()
    async for chunk in request.stream():
        data.extend(chunk)
        if len(data) > MAX_UPLOAD_BYTES:
            raise too_large
    return bytes(data)


# The body is the raw file. It is read inside the handler, i.e. only after get_admin has passed.
@api_router.post("/gallery/upload")
async def upload_gallery_item(
    request: Request, caption: str = "", category: str = "Classrooms", admin=Depends(get_admin)
):
    file_id = str(uuid.uuid4())
    try:
        payload = GalleryInput(url=f"{_MEDIA_PREFIX}{file_id}", caption=caption, category=category)
    except ValidationError as e:
        raise HTTPException(status_code=422, detail="; ".join(err["msg"] for err in e.errors()))
    data = await _read_upload(request)
    content_type = _sniff_image_type(data)
    if content_type is None:
        raise HTTPException(status_code=415, detail="Only JPG, PNG, WEBP or GIF images are allowed")
    await db.gallery_files.insert_one({
        "id": file_id,
        "content_type": content_type,
        "data": data,
        "size": len(data),
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    item = {"id": str(uuid.uuid4()), **payload.model_dump()}
    try:
        await db.gallery.insert_one(item)
    except Exception:
        await db.gallery_files.delete_one({"id": file_id})  # do not leave an orphaned file
        raise
    item.pop("_id", None)
    return item


@api_router.get("/media/{file_id}")
async def get_media(file_id: str):
    doc = await db.gallery_files.find_one({"id": file_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Image not found")
    return Response(
        content=bytes(doc["data"]),
        media_type=doc["content_type"],
        headers={
            # An id is never reused for different bytes.
            "Cache-Control": "public, max-age=31536000, immutable",
            # The website is on a different site from the API and must be able to show the image.
            "Cross-Origin-Resource-Policy": "cross-origin",
        },
    )


@api_router.delete("/gallery/{item_id}")
async def delete_gallery_item(item_id: str, admin=Depends(get_admin)):
    item = await db.gallery.find_one({"id": item_id}, {"_id": 0})
    result = await db.gallery.delete_one({"id": item_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Image not found")
    url = (item or {}).get("url", "")
    # Remove the stored file unless another gallery entry still shows it.
    if url.startswith(_MEDIA_PREFIX) and await db.gallery.count_documents({"url": url}) == 0:
        await db.gallery_files.delete_one({"id": url[len(_MEDIA_PREFIX):]})
    return {"deleted": True}


@api_router.post("/enquiries", dependencies=[Depends(form_rate_limit)])
async def create_enquiry(payload: EnquiryInput):
    enquiry = {
        "id": str(uuid.uuid4()),
        **payload.model_dump(),
        "status": "New",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.enquiries.insert_one(enquiry)
    _spawn_notification(db.enquiries, enquiry, notify_owner_enquiry)
    return {"id": enquiry["id"], "message": "Enquiry received"}


@api_router.get("/enquiries")
async def list_enquiries(admin=Depends(get_admin)):
    return await db.enquiries.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)


@api_router.patch("/enquiries/{enquiry_id}")
async def update_enquiry_status(enquiry_id: str, payload: EnquiryStatusInput, admin=Depends(get_admin)):
    result = await db.enquiries.update_one({"id": enquiry_id}, {"$set": {"status": payload.status}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Enquiry not found")
    return {"updated": True}


@api_router.delete("/enquiries/{enquiry_id}")
async def delete_enquiry(enquiry_id: str, admin=Depends(get_admin)):
    result = await db.enquiries.delete_one({"id": enquiry_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Enquiry not found")
    return {"deleted": True}


@api_router.post("/admissions", dependencies=[Depends(form_rate_limit)])
async def create_admission(payload: AdmissionInput):
    doc = {
        "id": str(uuid.uuid4()),
        **payload.model_dump(),
        "status": "New",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.admissions.insert_one(doc)
    _spawn_notification(db.admissions, doc, notify_owner_admission)
    return {"id": doc["id"], "message": "Admission application received"}


@api_router.get("/admissions")
async def list_admissions(admin=Depends(get_admin)):
    return await db.admissions.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)


@api_router.patch("/admissions/{admission_id}")
async def update_admission_status(admission_id: str, payload: AdmissionStatusInput, admin=Depends(get_admin)):
    result = await db.admissions.update_one({"id": admission_id}, {"$set": {"status": payload.status}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Application not found")
    return {"updated": True}


@api_router.delete("/admissions/{admission_id}")
async def delete_admission(admission_id: str, admin=Depends(get_admin)):
    result = await db.admissions.delete_one({"id": admission_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Application not found")
    return {"deleted": True}


app.include_router(api_router)

_PUBLIC_CACHEABLE = ("/api/content", "/api/gallery")


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    response.headers.setdefault("Cross-Origin-Resource-Policy", "same-site")
    is_media = request.url.path.startswith(_MEDIA_PREFIX) and response.status_code == 200
    if not is_media and not request.url.path.startswith(_PUBLIC_CACHEABLE):
        response.headers["Cache-Control"] = "no-store"  # auth, enquiries, admissions: never cache
    return response


# Auth uses a Bearer header (no cookies), so credentials are not needed.
# Set CORS_ORIGINS to the production site origin(s), comma-separated, e.g. https://minimillennials.in
_cors_origins = [o.strip() for o in os.environ.get("CORS_ORIGINS", "http://localhost:3000").split(",") if o.strip()]
if "*" in _cors_origins:
    logger.warning("CORS_ORIGINS allows every origin; set it to the production site origin before deploying")
app.add_middleware(
    CORSMiddleware,
    allow_credentials=False,
    allow_origins=_cors_origins,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


def _check_secret_strength() -> None:
    """Warn in development; refuse to start in production (APP_ENV=production) with weak secrets."""
    problems = []
    if len(JWT_SECRET) < 32:
        problems.append("JWT_SECRET must be at least 32 characters")
    if len(ADMIN_PASSWORD) < 12 or ADMIN_PASSWORD.isalnum() and (ADMIN_PASSWORD.islower() or ADMIN_PASSWORD.isdigit()):
        problems.append("ADMIN_PASSWORD must be at least 12 characters and not just lowercase letters/digits")
    if not problems:
        return
    if os.environ.get("APP_ENV", "").strip().lower() == "production":
        raise RuntimeError("Weak configuration: " + "; ".join(problems))
    for problem in problems:
        logger.warning("Weak configuration (blocked when APP_ENV=production): %s", problem)


@app.on_event("startup")
async def startup():
    _check_secret_strength()
    await db.users.create_index("email", unique=True)
    await db.enquiries.create_index("created_at")
    await db.gallery_files.create_index("id", unique=True)
    existing = await db.users.find_one({"email": ADMIN_EMAIL})
    if existing is None:
        await db.users.insert_one({
            "email": ADMIN_EMAIL,
            "password_hash": hash_password(ADMIN_PASSWORD),
            "name": "School Admin",
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info("Seeded admin account")
    elif not verify_password(ADMIN_PASSWORD, existing["password_hash"]):
        await db.users.update_one({"email": ADMIN_EMAIL}, {"$set": {"password_hash": hash_password(ADMIN_PASSWORD)}})
        logger.info("Updated admin password from env")
    if await db.site_content.count_documents({"key": "main"}) == 0:
        await db.site_content.insert_one(dict(DEFAULT_CONTENT))
        logger.info("Seeded site content")
    if await db.gallery.count_documents({}) == 0:
        await db.gallery.insert_many([{"id": str(uuid.uuid4()), **g} for g in SEED_GALLERY])
        logger.info("Seeded gallery")


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
