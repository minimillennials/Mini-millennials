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

RESEND_API_URL = "https://api.resend.com/emails"
RESEND_API_KEY = os.environ.get("RESEND_API_KEY")
EMAIL_FROM_NAME = os.environ.get("EMAIL_FROM_NAME", "Mini Millennials")
EMAIL_FROM_ADDRESS = os.environ.get("EMAIL_FROM_ADDRESS")
EMAIL_REPLY_TO = os.environ.get("EMAIL_REPLY_TO")
OWNER_EMAIL = os.environ.get("OWNER_EMAIL")


def _result(status: str, provider: str, reason: Optional[str] = None, provider_id: Optional[str] = None) -> dict[str, Any]:
    result: dict[str, Any] = {"status": status, "provider": provider}
    if reason:
        result["reason"] = reason
    if provider_id:
        result["provider_id"] = provider_id
    return result


def _brief(value: Any, limit: int) -> str:
    """Collapse whitespace/newlines and truncate, for notification text."""
    text = re.sub(r"\s+", " ", str(value or "")).strip()
    if len(text) > limit:
        text = text[: limit - 1].rstrip() + "…"
    return text


def _wa_param(value: Any, limit: int = 200) -> str:
    """WhatsApp template parameters must be non-empty, single-line text."""
    return _brief(value, limit) or "-"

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

async def send_email(*, to: str, subject: str, html: str, reply_to: Optional[str] = None) -> dict[str, Any]:
    if not RESEND_API_KEY or not EMAIL_FROM_ADDRESS or not to:
        logger.warning("Email notification skipped because email configuration is incomplete")
        return _result("skipped", "resend", "incomplete_configuration")
    try:
        _assert_safe_email(subject, html)
        payload: dict[str, Any] = {
            "from": f"{EMAIL_FROM_NAME} <{EMAIL_FROM_ADDRESS}>",
            "to": [to],
            "subject": subject,
            "html": html,
        }
        if reply_to or EMAIL_REPLY_TO:
            payload["reply_to"] = reply_to or EMAIL_REPLY_TO
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                RESEND_API_URL,
                headers={"Authorization": f"Bearer {RESEND_API_KEY}"},
                json=payload,
            )
        resp.raise_for_status()
        provider_id = resp.json().get("id")
        if not isinstance(provider_id, str) or not provider_id:
            logger.error("Resend returned a malformed response")
            return _result("failed", "resend", "malformed_response")
        return _result("success", "resend", provider_id=provider_id)
    except Exception as e:
        logger.error("Resend email notification failed: %s", type(e).__name__)
        return _result("failed", "resend", type(e).__name__)


def _admission_email_html(d: dict[str, Any]) -> str:
    def row(label: str, value: Any) -> str:
        return (
            f'<tr><td style="padding:8px 12px;font-weight:bold;color:#0369A1;border-bottom:1px solid #eee">{escape(label)}</td>'
            f'<td style="padding:8px 12px;border-bottom:1px solid #eee">{escape(str(value or "—"))}</td></tr>'
        )

    # Notifications intentionally exclude DOB, gender and address; the full record stays in MongoDB.
    fields = (
        ("Child's Name", "child_name"), ("Class Applying", "class_applying"),
        ("Parent's Name", "parent_name"), ("Relation", "relation"),
        ("Phone", "phone"), ("WhatsApp", "whatsapp"), ("Email", "email"),
    )
    rows = "".join(row(label, d.get(key)) for label, key in fields)
    rows += row("Message", _brief(d.get("message"), 300))
    return (
        '<table role="presentation" width="100%" style="background:#F4F9FF;padding:24px">'
        '<tr><td><table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:24px;font-family:Arial,sans-serif;color:#0f172a">'
        '<tr><td><h2 style="margin:0 0 4px;color:#0369A1">New Admission Application</h2>'
        '<p style="margin:0 0 16px;color:#64748b;font-size:13px">Submitted on the Mini Millennials website</p>'
        f'<table role="presentation" width="100%" style="border-collapse:collapse;font-size:14px">{rows}</table>'
        '<p style="font-size:12px;color:#94a3b8;margin-top:16px">Full details are in the admin panel. Sent by Mini Millennials Preschool website. Please call the parent between 9:00 AM – 12:00 PM, Mon–Fri.</p>'
        '</td></tr></table></td></tr></table>'
    )


async def _notify_owner_admission_email(doc: dict[str, Any]) -> dict[str, Any]:
    try:
        if not OWNER_EMAIL:
            logger.warning("Admission email notification skipped because OWNER_EMAIL is not configured")
            return _result("skipped", "resend", "missing_owner_email")
        subject = f"New Admission Application — {doc.get('child_name', 'A child')} ({doc.get('class_applying', '')})"
        return await send_email(
            to=OWNER_EMAIL, subject=subject, html=_admission_email_html(doc), reply_to=doc.get("email")
        )
    except Exception as e:
        logger.error("Admission email notification failed: %s", type(e).__name__)
        return _result("failed", "resend", type(e).__name__)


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


async def _meta_send(url: str, token: str, payload: dict[str, Any]) -> dict[str, Any]:
    to = payload["to"]
    try:
        async with httpx.AsyncClient(timeout=20) as client:
            resp = await client.post(url, headers={"Authorization": f"Bearer {token}"}, json=payload)
        if resp.is_error:
            logger.error("Meta WhatsApp alert failed: HTTP %s", resp.status_code)
            return _result("failed", "meta", f"http_{resp.status_code}")
        else:
            logger.info("Meta WhatsApp alert sent")
            return _result("success", "meta")
    except Exception as e:
        logger.error("Meta WhatsApp alert error: %s", type(e).__name__)
        return _result("failed", "meta", type(e).__name__)


async def notify_owner_admission_meta(doc: dict[str, Any]) -> dict[str, Any]:
    token = os.environ.get("WHATSAPP_ACCESS_TOKEN")
    phone_id = os.environ.get("WHATSAPP_PHONE_NUMBER_ID")
    template_name = os.environ.get("WHATSAPP_TEMPLATE_NAME")
    recipients = _whatsapp_recipients()
    if not token or not phone_id or not recipients:
        logger.warning("Admission Meta notification skipped because configuration is incomplete")
        return _result("skipped", "meta", "incomplete_configuration")
    if not template_name:
        logger.warning("Admission Meta notification skipped because WHATSAPP_TEMPLATE_NAME is not configured")
        return _result("skipped", "meta", "missing_template")
    version = os.environ.get("WHATSAPP_API_VERSION", "v23.0")
    url = f"https://graph.facebook.com/{version}/{phone_id}/messages"
    # Template body order: {{1}} child, {{2}} class, {{3}} parent (relation), {{4}} contact.
    # No DOB, gender or address.
    params = [
        _wa_param(doc.get("child_name")),
        _wa_param(doc.get("class_applying")),
        _wa_param(f"{doc.get('parent_name') or '-'} ({doc.get('relation') or '-'})"),
        _wa_param(f"{doc.get('phone') or '-'} | WA: {doc.get('whatsapp') or '-'} | {doc.get('email') or '-'}"),
    ]
    results = [
        await _meta_send(url, token, _meta_template_payload(num, template_name, params))
        for num in recipients
    ]
    return _result("success" if all(item["status"] == "success" for item in results) else "failed", "meta")


async def notify_owner_enquiry_meta(doc: dict[str, Any]) -> dict[str, Any]:
    token = os.environ.get("WHATSAPP_ACCESS_TOKEN")
    phone_id = os.environ.get("WHATSAPP_PHONE_NUMBER_ID")
    recipients = _whatsapp_recipients()
    template_name = os.environ.get("WHATSAPP_ENQUIRY_TEMPLATE_NAME")
    if not token or not phone_id or not recipients:
        logger.warning("Enquiry Meta notification skipped because configuration is incomplete")
        return _result("skipped", "meta", "incomplete_configuration")
    if not template_name:
        logger.warning("Enquiry Meta notification skipped because WHATSAPP_ENQUIRY_TEMPLATE_NAME is not configured")
        return _result("skipped", "meta", "missing_template")
    version = os.environ.get("WHATSAPP_API_VERSION", "v23.0")
    url = f"https://graph.facebook.com/{version}/{phone_id}/messages"
    # Template body order: {{1}} parent, {{2}} child, {{3}} contact, {{4}} message.
    params = [
        _wa_param(doc.get("parent_name")),
        _wa_param(doc.get("child_name")),
        _wa_param(f"{doc.get('phone') or '-'} | {doc.get('email') or '-'}"),
        _wa_param(doc.get("message"), 300),
    ]
    results = [
        await _meta_send(url, token, _meta_template_payload(num, template_name, params))
        for num in recipients
    ]
    return _result("success" if all(item["status"] == "success" for item in results) else "failed", "meta")


def _enquiry_email_html(d: dict[str, Any]) -> str:
    def row(label: str, value: Any) -> str:
        return (
            f'<tr><td style="padding:8px 12px;font-weight:bold;color:#0369A1;border-bottom:1px solid #eee">{escape(label)}</td>'
            f'<td style="padding:8px 12px;border-bottom:1px solid #eee">{escape(str(value or "—"))}</td></tr>'
        )

    fields = (
        ("Parent's Name", "parent_name"), ("Child's Name", "child_name"), ("Child's Age", "child_age"),
        ("Phone", "phone"), ("Email", "email"), ("Program", "program"),
        ("Preferred Timing", "preferred_timing"), ("Visit Date", "visit_date"),
    )
    rows = "".join(row(label, d.get(key)) for label, key in fields)
    rows += row("Message", _brief(d.get("message"), 300))
    return (
        '<table role="presentation" width="100%" style="background:#F4F9FF;padding:24px">'
        '<tr><td><table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:24px;font-family:Arial,sans-serif;color:#0f172a">'
        '<tr><td><h2 style="margin:0 0 4px;color:#0369A1">New Enquiry — Mini Millennials</h2>'
        '<p style="margin:0 0 16px;color:#64748b;font-size:13px">Submitted on the Mini Millennials website</p>'
        f'<table role="presentation" width="100%" style="border-collapse:collapse;font-size:14px">{rows}</table>'
        '</td></tr></table></td></tr></table>'
    )


async def _notify_owner_enquiry_email(doc: dict[str, Any]) -> dict[str, Any]:
    if not OWNER_EMAIL:
        logger.warning("Enquiry email notification skipped because OWNER_EMAIL is not configured")
        return _result("skipped", "resend", "missing_owner_email")
    try:
        subject = f"New Enquiry — {doc.get('child_name', 'A child')}"
        return await send_email(
            to=OWNER_EMAIL, subject=subject, html=_enquiry_email_html(doc), reply_to=doc.get("email")
        )
    except Exception as e:
        logger.error("Enquiry email notification failed: %s", type(e).__name__)
        return _result("failed", "resend", type(e).__name__)


async def notify_owner_admission(doc: dict[str, Any]) -> dict[str, Any]:
    try:
        email_result, whatsapp_result = await asyncio.gather(
            _notify_owner_admission_email(doc),
            notify_owner_admission_meta(doc),
        )
        return {"email": email_result, "whatsapp": whatsapp_result}
    except Exception as e:
        logger.error("Admission notification dispatch failed: %s", type(e).__name__)
        return {"status": "failed", "reason": type(e).__name__}


async def notify_owner_enquiry(doc: dict[str, Any]) -> dict[str, Any]:
    try:
        email_result, whatsapp_result = await asyncio.gather(
            _notify_owner_enquiry_email(doc),
            notify_owner_enquiry_meta(doc),
        )
        return {"email": email_result, "whatsapp": whatsapp_result}
    except Exception as e:
        logger.error("Enquiry notification dispatch failed: %s", type(e).__name__)
        return {"status": "failed", "reason": type(e).__name__}
