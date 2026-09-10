import asyncio
import ipaddress
import logging
import os
import re
from html import escape
from html.parser import HTMLParser
from typing import Any, Optional
from urllib.parse import urlparse

import httpx

logger = logging.getLogger(__name__)

EMAIL_BASE_URL = "https://integrations.emergentagent.com"
EMAIL_KEY = os.environ.get("EMERGENT_EMAIL_KEY")
EMAIL_FROM_NAME = os.environ.get("EMAIL_FROM_NAME", "Mini Millennials")
EMAIL_REPLY_TO = os.environ.get("EMAIL_REPLY_TO")
OWNER_EMAIL = os.environ.get("OWNER_EMAIL")

def _whatsapp_recipients() -> tuple[str, ...]:
    raw_numbers = os.environ.get("OWNER_WHATSAPP_NUMBERS", "")
    recipients = []
    for index, raw_number in enumerate(raw_numbers.split(","), start=1):
        value = raw_number.strip()
        if not value:
            continue
        if not re.fullmatch(r"\+?[0-9][0-9().\s-]*", value):
            logger.warning("Skipping malformed WhatsApp recipient at configuration position %d", index)
            continue
        digits = re.sub(r"\D", "", value)
        if not 8 <= len(digits) <= 15:
            logger.warning("Skipping WhatsApp recipient with invalid length at configuration position %d", index)
            continue
        recipients.append(digits)
    return tuple(dict.fromkeys(recipients))

_SHORTENERS = ("bit.ly", "tinyurl.com", "t.co", "is.gd", "cutt.ly", "goo.gl", "rebrand.ly")
_CRED_ASK = ("reply with your password", "reply with the code", "send your password", "cvv",
             "send us your password", "enter your password below", "confirm your card number",
             "your full card number", "seed phrase", "recovery phrase", "verify your card",
             "social security number", "confirm your bank details")
_HOSTISH = re.compile(r"\b(?:https?://)?((?:[a-z0-9-]+\.)+[a-z]{2,})", re.I)
_SAFE_SCHEMES = ("mailto:", "tel:", "cid:", "#")
_FORBIDDEN_TAGS = {"form", "input", "textarea", "select"}


# ---------- Email safety scan ----------

def _host_ok(host: str) -> bool:
    if not host or "xn--" in host:
        return False
    try:
        ipaddress.ip_address(host)
        return False
    except ValueError:
        pass
    return not any(host == s or host.endswith("." + s) for s in _SHORTENERS)


def _same_site(shown: str, real: str) -> bool:
    return shown == real or real.endswith("." + shown) or shown.endswith("." + real)


class _EmailScan(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.tags: set[str] = set()
        self.urls: list[str] = []
        self.anchors: list[tuple[str, str]] = []
        self._href: Optional[str] = None
        self._text: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, Optional[str]]]) -> None:
        self.tags.add(tag.lower())
        self.urls += [v for k, v in attrs if k.lower() in ("href", "src") and v]
        if tag.lower() == "a":
            self._href = dict((k.lower(), v) for k, v in attrs).get("href")
            self._text = []

    def handle_data(self, data: str) -> None:
        if self._href is not None:
            self._text.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() == "a" and self._href is not None:
            self.anchors.append((self._href, "".join(self._text)))
            self._href, self._text = None, []


def _check_no_forms(scan: _EmailScan) -> None:
    if scan.tags & _FORBIDDEN_TAGS:
        raise ValueError("No forms or input fields in email")


def _check_no_credential_ask(subject: str, html: str) -> None:
    body = f"{subject}\n{html}".lower()
    for phrase in _CRED_ASK:
        if phrase in body:
            raise ValueError(f"Email asks the recipient for credentials: {phrase!r}")


def _check_url(url: str) -> None:
    low = url.strip().lower()
    if low.startswith(_SAFE_SCHEMES):
        return
    if not low.startswith("https://"):
        raise ValueError(f"Email links/assets must be absolute https: {url!r}")
    parsed = urlparse(low)
    if not _host_ok(parsed.hostname or "") or parsed.username is not None:
        raise ValueError(f"Shortened, numeric-host or credential-bearing URL: {url!r}")


def _check_anchor(href: str, text: str) -> None:
    real = urlparse(href.strip().lower()).hostname or ""
    if not real:
        return
    for m in _HOSTISH.finditer(text):
        if not _same_site(m.group(1).lower(), real):
            raise ValueError(f"Anchor text {m.group(1)!r} != real link host {real!r}")


def _assert_safe_email(subject: str, html: str) -> None:
    scan = _EmailScan()
    scan.feed(html)
    _check_no_forms(scan)
    _check_no_credential_ask(subject, html)
    for url in scan.urls:
        _check_url(url)
    for href, text in scan.anchors:
        _check_anchor(href, text)


# ---------- Email sending ----------

async def send_email(*, to: str, subject: str, html: str, reply_to: Optional[str] = None) -> Optional[str]:
    if not EMAIL_KEY or not to:
        logger.warning("Email notification skipped because email configuration is incomplete")
        return None
    _assert_safe_email(subject, html)
    payload: dict[str, Any] = {"to": [to], "subject": subject, "html": html, "from_name": EMAIL_FROM_NAME}
    if reply_to or EMAIL_REPLY_TO:
        payload["contact_email"] = reply_to or EMAIL_REPLY_TO
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                f"{EMAIL_BASE_URL}/api/v1/email/send",
                headers={"X-Email-Key": EMAIL_KEY},
                json=payload,
            )
        resp.raise_for_status()
        return resp.json().get("id")
    except Exception as e:
        logger.error(f"Email send error: {e}")
        return None


def _admission_email_html(d: dict[str, Any]) -> str:
    def row(label: str, value: Any) -> str:
        return (
            f'<tr><td style="padding:8px 12px;font-weight:bold;color:#0369A1;border-bottom:1px solid #eee">{escape(label)}</td>'
            f'<td style="padding:8px 12px;border-bottom:1px solid #eee">{escape(str(value or "—"))}</td></tr>'
        )

    fields = (
        ("Child's Name", "child_name"), ("Date of Birth", "dob"), ("Gender", "gender"),
        ("Class Applying", "class_applying"), ("Parent's Name", "parent_name"), ("Relation", "relation"),
        ("Phone", "phone"), ("WhatsApp", "whatsapp"), ("Email", "email"), ("Address", "address"), ("Message", "message"),
    )
    rows = "".join(row(label, d.get(key)) for label, key in fields)
    return (
        '<table role="presentation" width="100%" style="background:#F4F9FF;padding:24px">'
        '<tr><td><table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:24px;font-family:Arial,sans-serif;color:#0f172a">'
        '<tr><td><h2 style="margin:0 0 4px;color:#0369A1">New Admission Application</h2>'
        '<p style="margin:0 0 16px;color:#64748b;font-size:13px">Submitted on the Mini Millennials website</p>'
        f'<table role="presentation" width="100%" style="border-collapse:collapse;font-size:14px">{rows}</table>'
        '<p style="font-size:12px;color:#94a3b8;margin-top:16px">Sent by Mini Millennials Preschool website. Please call the parent between 9:00 AM – 12:00 PM, Mon–Fri.</p>'
        '</td></tr></table></td></tr></table>'
    )


async def notify_owner_admission(doc: dict[str, Any]) -> None:
    try:
        if not OWNER_EMAIL:
            logger.warning("Admission email notification skipped because OWNER_EMAIL is not configured")
            return
        subject = f"New Admission Application — {doc.get('child_name', 'A child')} ({doc.get('class_applying', '')})"
        email_id = await send_email(to=OWNER_EMAIL, subject=subject, html=_admission_email_html(doc))
        if email_id:
            logger.info(f"Admission alert emailed to owner: {email_id}")
    except Exception as e:
        logger.error(f"Admission email notification failed: {e}")


# ---------- WhatsApp via Twilio ----------

def _admission_whatsapp_text(doc: dict[str, Any]) -> str:
    return (
        "New Admission Application — MINI MILLENNIALS\n"
        f"Child: {doc.get('child_name')} ({doc.get('gender') or '-'}, DOB: {doc.get('dob') or '-'})\n"
        f"Class: {doc.get('class_applying')}\n"
        f"Parent: {doc.get('parent_name')} ({doc.get('relation') or '-'})\n"
        f"Phone: {doc.get('phone')}\n"
        f"WhatsApp: {doc.get('whatsapp') or '-'}\n"
        f"Email: {doc.get('email')}\n"
        "Please call the parent between 9:00 AM - 12:00 PM, Mon-Fri."
    )


def _enquiry_whatsapp_text(doc: dict[str, Any]) -> str:
    return (
        "New Enquiry — MINI MILLENNIALS\n"
        f"Parent: {doc.get('parent_name') or '-'}\n"
        f"Child: {doc.get('child_name') or '-'}\n"
        f"Age: {doc.get('child_age') or '-'}\n"
        f"Phone: {doc.get('phone') or '-'}\n"
        f"Email: {doc.get('email') or '-'}\n"
        f"Program: {doc.get('program') or '-'}\n"
        f"Preferred Timing: {doc.get('preferred_timing') or '-'}\n"
        f"Visit Date: {doc.get('visit_date') or '-'}\n"
        f"Message: {doc.get('message') or '-'}\n"
        "Please contact the parent."
    )


def _twilio_client(sid: str, token: str) -> Any:
    from twilio.rest import Client

    main_sid = os.environ.get("TWILIO_MAIN_ACCOUNT_SID") or (sid if sid.startswith("AC") else None)
    if sid.startswith("SK") and main_sid:
        return Client(sid, token, account_sid=main_sid)
    return Client(sid, token)


async def notify_owner_admission_whatsapp(doc: dict[str, Any]) -> None:
    sid = os.environ.get("TWILIO_ACCOUNT_SID")
    token = os.environ.get("TWILIO_AUTH_TOKEN")
    from_no = os.environ.get("TWILIO_WHATSAPP_FROM")
    recipients = _whatsapp_recipients()
    if not (sid and token and from_no and recipients):
        return
    try:
        client = _twilio_client(sid, token)
        sender = from_no if from_no.startswith("whatsapp:") else f"whatsapp:{from_no}"
        body = _admission_whatsapp_text(doc)
        for num in recipients:
            await asyncio.to_thread(client.messages.create, from_=sender, to=f"whatsapp:+{num}", body=body)
        logger.info("WhatsApp admission alerts sent to owner numbers")
    except Exception as e:
        logger.error(f"WhatsApp alert failed: {e}")


async def notify_owner_enquiry_whatsapp(doc: dict[str, Any]) -> None:
    sid = os.environ.get("TWILIO_ACCOUNT_SID")
    token = os.environ.get("TWILIO_AUTH_TOKEN")
    from_no = os.environ.get("TWILIO_WHATSAPP_FROM")
    recipients = _whatsapp_recipients()
    if not (sid and token and from_no and recipients):
        return
    try:
        client = _twilio_client(sid, token)
        sender = from_no if from_no.startswith("whatsapp:") else f"whatsapp:{from_no}"
        body = _enquiry_whatsapp_text(doc)
        for num in recipients:
            await asyncio.to_thread(client.messages.create, from_=sender, to=f"whatsapp:+{num}", body=body)
        logger.info("WhatsApp enquiry alerts sent")
    except Exception as e:
        logger.error(f"WhatsApp enquiry alert failed: {e}")


# ---------- WhatsApp via Meta Cloud API ----------

def _meta_template_payload(to: str, template_name: str, params: list[str]) -> dict[str, Any]:
    return {
        "messaging_product": "whatsapp",
        "recipient_type": "individual",
        "to": to,
        "type": "template",
        "template": {
            "name": template_name,
            "language": {"code": "en"},
            "components": [{"type": "body", "parameters": [{"type": "text", "text": value} for value in params]}],
        },
    }


async def _meta_send(url: str, token: str, payload: dict[str, Any]) -> None:
    to = payload["to"]
    try:
        async with httpx.AsyncClient(timeout=20) as client:
            resp = await client.post(url, headers={"Authorization": f"Bearer {token}"}, json=payload)
        if resp.is_error:
            logger.error(f"Meta WhatsApp alert failed for {to}: {resp.status_code} {resp.text}")
        else:
            logger.info(f"Meta WhatsApp alert sent to {to}")
    except Exception as e:
        logger.error(f"Meta WhatsApp alert error for {to}: {e}")


async def notify_owner_admission_meta(doc: dict[str, Any]) -> None:
    token = os.environ.get("WHATSAPP_ACCESS_TOKEN")
    phone_id = os.environ.get("WHATSAPP_PHONE_NUMBER_ID")
    if not (token and phone_id):
        return
    template_name = os.environ.get("WHATSAPP_TEMPLATE_NAME", "new_admission_alert")
    version = os.environ.get("WHATSAPP_API_VERSION", "v23.0")
    url = f"https://graph.facebook.com/{version}/{phone_id}/messages"
    params = [
        f"{doc.get('child_name')} ({doc.get('gender') or '-'}, DOB: {doc.get('dob') or '-'})",
        doc.get("class_applying") or "-",
        f"{doc.get('parent_name')} ({doc.get('relation') or '-'})",
        f"{doc.get('phone')} | WA: {doc.get('whatsapp') or '-'} | {doc.get('email')}",
    ]
    for num in _whatsapp_recipients():
        await _meta_send(url, token, _meta_template_payload(num, template_name, params))


async def notify_owner_enquiry_meta(doc: dict[str, Any]) -> None:
    token = os.environ.get("WHATSAPP_ACCESS_TOKEN")
    phone_id = os.environ.get("WHATSAPP_PHONE_NUMBER_ID")
    recipients = _whatsapp_recipients()
    if not (token and phone_id and recipients):
        return
    template_name = os.environ.get("WHATSAPP_ENQUIRY_TEMPLATE_NAME", "new_enquiry_alert")
    version = os.environ.get("WHATSAPP_API_VERSION", "v23.0")
    url = f"https://graph.facebook.com/{version}/{phone_id}/messages"
    params = [
        doc.get("parent_name") or "-",
        doc.get("child_name") or "-",
        f"{doc.get('phone') or '-'} | {doc.get('email') or '-'}",
        doc.get("message") or "-",
    ]
    for num in recipients:
        await _meta_send(url, token, _meta_template_payload(num, template_name, params))


def _enquiry_email_html(d: dict[str, Any]) -> str:
    def row(label: str, value: Any) -> str:
        return (
            f'<tr><td style="padding:8px 12px;font-weight:bold;color:#0369A1;border-bottom:1px solid #eee">{escape(label)}</td>'
            f'<td style="padding:8px 12px;border-bottom:1px solid #eee">{escape(str(value or "—"))}</td></tr>'
        )

    fields = (
        ("Parent's Name", "parent_name"), ("Child's Name", "child_name"), ("Child's Age", "child_age"),
        ("Phone", "phone"), ("Email", "email"), ("Program", "program"),
        ("Preferred Timing", "preferred_timing"), ("Visit Date", "visit_date"), ("Message", "message"),
    )
    rows = "".join(row(label, d.get(key)) for label, key in fields)
    return (
        '<table role="presentation" width="100%" style="background:#F4F9FF;padding:24px">'
        '<tr><td><table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:24px;font-family:Arial,sans-serif;color:#0f172a">'
        '<tr><td><h2 style="margin:0 0 4px;color:#0369A1">New Enquiry — Mini Millennials</h2>'
        '<p style="margin:0 0 16px;color:#64748b;font-size:13px">Submitted on the Mini Millennials website</p>'
        f'<table role="presentation" width="100%" style="border-collapse:collapse;font-size:14px">{rows}</table>'
        '</td></tr></table></td></tr></table>'
    )


async def notify_owner_enquiry(doc: dict[str, Any]) -> None:
    if not OWNER_EMAIL:
        logger.warning("Enquiry email notification skipped because OWNER_EMAIL is not configured")
        return
    try:
        subject = f"New Enquiry — {doc.get('child_name', 'A child')}"
        email_id = await send_email(to=OWNER_EMAIL, subject=subject, html=_enquiry_email_html(doc))
        if email_id:
            logger.info("Enquiry alert emailed to owner")
    except Exception as e:
        logger.error(f"Enquiry email notification failed: {e}")
