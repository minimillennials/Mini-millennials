"""Shared fixtures. Tests never touch a real MongoDB, Resend or Meta.

- Environment is set BEFORE `server` is imported. `load_dotenv` does not override existing
  variables, so the real backend/.env (API keys!) cannot leak into the test run.
- `server.db` is replaced with an in-memory fake for every test.
- Outbound HTTP via `notifications.httpx.AsyncClient` is blocked unless a test installs a mock.
"""
import asyncio
import copy
import os
import sys
import uuid
from pathlib import Path

import httpx
import pytest

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

TEST_ADMIN_EMAIL = "admin@test.example"
TEST_ADMIN_PASSWORD = "Test-Admin-Passw0rd!"
TEST_JWT_SECRET = "t" * 48

os.environ.update(
    MONGO_URL="mongodb://localhost:1",  # never connected to: the db is faked
    DB_NAME="test_db",
    JWT_SECRET=TEST_JWT_SECRET,
    ADMIN_EMAIL=TEST_ADMIN_EMAIL,
    ADMIN_PASSWORD=TEST_ADMIN_PASSWORD,
    CORS_ORIGINS="https://minimillennials.in",
    APP_ENV="",
    TRUST_PROXY="",
    ENABLE_API_DOCS="",
    # Blank (not absent) so .env values are not loaded; notifications read these at import time.
    RESEND_API_KEY="",
    EMAIL_FROM_ADDRESS="",
    EMAIL_REPLY_TO="",
    OWNER_EMAIL="",
    OWNER_WHATSAPP_NUMBERS="",
    WHATSAPP_ACCESS_TOKEN="",
    WHATSAPP_PHONE_NUMBER_ID="",
    WHATSAPP_TEMPLATE_NAME="",
    WHATSAPP_ENQUIRY_TEMPLATE_NAME="",
)
os.environ.pop("WHATSAPP_API_VERSION", None)

import notifications as N  # noqa: E402
import server as S  # noqa: E402

REAL_ASYNC_CLIENT = httpx.AsyncClient


# ---------- In-memory fake of the Motor API used by server.py ----------

def _matches(doc: dict, query: dict) -> bool:
    return all(doc.get(k) == v for k, v in (query or {}).items())


def _project(doc: dict, projection: dict | None) -> dict:
    out = copy.deepcopy(doc)
    for key, flag in (projection or {}).items():
        if flag == 0:
            out.pop(key, None)
    return out


class FakeCursor:
    def __init__(self, docs):
        self._docs = docs

    def sort(self, key, direction=1):
        self._docs = sorted(self._docs, key=lambda d: d.get(key, ""), reverse=direction == -1)
        return self

    async def to_list(self, length):
        return self._docs[:length]


class FakeCollection:
    def __init__(self):
        self.docs: list[dict] = []

    async def create_index(self, *args, **kwargs):
        return None

    async def insert_one(self, doc):
        stored = copy.deepcopy(doc)
        stored["_id"] = uuid.uuid4().hex
        doc["_id"] = stored["_id"]  # the real driver mutates the caller's dict too
        self.docs.append(stored)

    async def insert_many(self, docs):
        for doc in docs:
            await self.insert_one(dict(doc))

    async def find_one(self, query=None, projection=None):
        for doc in self.docs:
            if _matches(doc, query):
                return _project(doc, projection)
        return None

    def find(self, query=None, projection=None):
        return FakeCursor([_project(d, projection) for d in self.docs if _matches(d, query)])

    async def update_one(self, query, update, upsert=False):
        for doc in self.docs:
            if _matches(doc, query):
                doc.update(copy.deepcopy(update.get("$set", {})))
                return type("Result", (), {"matched_count": 1})()
        if upsert:
            new_doc = dict(query)
            new_doc.update(copy.deepcopy(update.get("$set", {})))
            await self.insert_one(new_doc)
        return type("Result", (), {"matched_count": 0})()

    async def delete_one(self, query):
        for index, doc in enumerate(self.docs):
            if _matches(doc, query):
                del self.docs[index]
                return type("Result", (), {"deleted_count": 1})()
        return type("Result", (), {"deleted_count": 0})()

    async def count_documents(self, query):
        return sum(1 for d in self.docs if _matches(d, query))


class FakeDB:
    def __init__(self):
        self.users = FakeCollection()
        self.enquiries = FakeCollection()
        self.admissions = FakeCollection()
        self.site_content = FakeCollection()
        self.gallery = FakeCollection()
        self.gallery_files = FakeCollection()


# ---------- Fixtures ----------

@pytest.fixture(autouse=True)
def isolated_state(monkeypatch):
    """Fresh fake DB, fresh rate-limit counters, no real outbound HTTP, for every test."""
    db = FakeDB()
    monkeypatch.setattr(S, "db", db)
    S._rate_hits.clear()
    monkeypatch.setenv("APP_ENV", "")

    def blocked(*args, **kwargs):
        raise AssertionError("Real outbound HTTP attempted in a test; use the mock_http fixture")

    monkeypatch.setattr(N.httpx, "AsyncClient", blocked)
    yield db
    S._rate_hits.clear()


@pytest.fixture
def db(isolated_state):
    return isolated_state


@pytest.fixture
def client():
    from fastapi.testclient import TestClient

    # No `with`: startup/shutdown events (real Mongo seeding) are intentionally not run.
    return TestClient(S.app)


@pytest.fixture
def admin_user(db):
    asyncio.run(
        db.users.insert_one(
            {
                "email": TEST_ADMIN_EMAIL,
                "password_hash": S.hash_password(TEST_ADMIN_PASSWORD),
                "name": "Test Admin",
                "role": "admin",
            }
        )
    )
    return TEST_ADMIN_EMAIL


@pytest.fixture
def admin_headers(admin_user):
    return {"Authorization": f"Bearer {S.create_token(admin_user)}"}


@pytest.fixture
def seeded_content(db):
    asyncio.run(db.site_content.insert_one(copy.deepcopy(S.DEFAULT_CONTENT)))
    return db.site_content


@pytest.fixture
def spawned(monkeypatch):
    """Capture background notification jobs instead of running them."""
    calls = []
    monkeypatch.setattr(S, "_spawn_notification", lambda collection, doc, notifier: calls.append((collection, doc, notifier)))
    return calls


@pytest.fixture
def mock_http(monkeypatch):
    """Route notifications' httpx.AsyncClient through a handler. Returns the list of seen requests."""
    seen: list[httpx.Request] = []

    def install(handler):
        def wrapped(request: httpx.Request):
            seen.append(request)
            return handler(request)

        def factory(*args, **kwargs):
            kwargs.pop("transport", None)
            return REAL_ASYNC_CLIENT(*args, transport=httpx.MockTransport(wrapped), **kwargs)

        monkeypatch.setattr(N.httpx, "AsyncClient", factory)
        return seen

    return install


@pytest.fixture
def email_config(monkeypatch):
    monkeypatch.setattr(N, "RESEND_API_KEY", "re_test_key")
    monkeypatch.setattr(N, "EMAIL_FROM_ADDRESS", "notifications@minimillennials.in")
    monkeypatch.setattr(N, "EMAIL_FROM_NAME", "Mini Millennials")
    monkeypatch.setattr(N, "EMAIL_REPLY_TO", "owner@example.com")
    monkeypatch.setattr(N, "OWNER_EMAIL", "owner@example.com")


@pytest.fixture
def whatsapp_config(monkeypatch):
    monkeypatch.setenv("WHATSAPP_ACCESS_TOKEN", "wa_test_token")
    monkeypatch.setenv("WHATSAPP_PHONE_NUMBER_ID", "123456")
    monkeypatch.setenv("WHATSAPP_TEMPLATE_NAME", "new_admission")
    monkeypatch.setenv("WHATSAPP_ENQUIRY_TEMPLATE_NAME", "new_enquiry")
    monkeypatch.setenv("OWNER_WHATSAPP_NUMBERS", "+91 98765 43210, 919000000001")


VALID_ENQUIRY = {
    "parent_name": "Priya Sen",
    "child_name": "Aarav",
    "child_age": "3 years",
    "phone": "+91 98765 43210",
    "email": "priya@example.com",
    "program": "Nursery",
    "preferred_timing": "Morning",
    "visit_date": "",
    "message": "Interested in admission.",
}

VALID_ADMISSION = {
    "child_name": "Aarav Sen",
    "dob": "2022-03-15",
    "gender": "Male",
    "class_applying": "Nursery",
    "parent_name": "Priya Sen",
    "relation": "Mother",
    "phone": "9876543210",
    "whatsapp": "9876543210",
    "email": "priya@example.com",
    "address": "12 Park Street, Kolkata",
    "message": "Looking forward.",
}


@pytest.fixture
def valid_enquiry():
    return dict(VALID_ENQUIRY)


@pytest.fixture
def valid_admission():
    return dict(VALID_ADMISSION)
