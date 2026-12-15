import asyncio
import json
import logging

import httpx
import pytest

import notifications as N

ADMISSION = {
    "id": "a1",
    "child_name": "Aarav Sen",
    "dob": "2022-03-15",
    "gender": "Male",
    "class_applying": "Nursery",
    "parent_name": "Priya Sen",
    "relation": "Mother",
    "phone": "9876543210",
    "whatsapp": "9876543211",
    "email": "priya@example.com",
    "address": "12 Park Street, Kolkata",
    "message": "Looking forward.",
}
ENQUIRY = {
    "id": "e1",
    "parent_name": "Priya Sen",
    "child_name": "Aarav",
    "child_age": "3 years",
    "phone": "9876543210",
    "email": "priya@example.com",
    "program": "Nursery",
    "preferred_timing": "Morning",
    "visit_date": "2026-05-01",
    "message": "Interested.",
}
SENSITIVE = ("2022-03-15", "Male", "12 Park Street")


def run(coro):
    return asyncio.run(coro)


def ok_response(request):
    return httpx.Response(200, json={"id": "email-123"})


# ---------- content: what is allowed to leave the database ----------

def test_admission_email_excludes_dob_gender_address():
    html = N._admission_email_html(ADMISSION)
    for secret in SENSITIVE:
        assert secret not in html
    for label in ("Date of Birth", "Gender", "Address"):
        assert label not in html
    for expected in ("Aarav Sen", "Nursery", "Priya Sen", "Mother", "9876543210", "priya@example.com"):
        assert expected in html


def test_enquiry_email_contains_expected_summary():
    html = N._enquiry_email_html(ENQUIRY)
    for expected in ("Priya Sen", "Aarav", "3 years", "Nursery", "Morning", "Interested."):
        assert expected in html


def test_email_html_escapes_user_input():
    html = N._enquiry_email_html({**ENQUIRY, "parent_name": "<script>alert(1)</script>", "message": '<a href="https://evil.example">x</a>'})
    assert "<script>" not in html and "&lt;script&gt;" in html
    assert 'href="https://evil' not in html


def test_long_messages_are_truncated_in_email_and_flattened():
    html = N._admission_email_html({**ADMISSION, "message": "word " * 500})
    assert html.count("word") <= 61  # 300 chars of "word " plus nothing more
    assert "…" in html
    assert N._brief("a\n\n  b\tc", 100) == "a b c"


def test_whatsapp_params_are_single_line_nonempty_and_bounded():
    assert N._wa_param("") == "-" and N._wa_param(None) == "-" and N._wa_param("  \n ") == "-"
    assert "\n" not in N._wa_param("line1\nline2\n\n\nline3")
    assert len(N._wa_param("x" * 1000)) <= 200
    assert len(N._wa_param("x" * 1000, 300)) <= 300


# ---------- Resend ----------

def test_send_email_success_builds_the_expected_request(email_config, mock_http):
    seen = mock_http(ok_response)
    result = run(N.send_email(to="owner@example.com", subject="Hello", html="<p>Hi</p>", reply_to="parent@example.com"))
    assert result == {"status": "success", "provider": "resend", "provider_id": "email-123"}
    request = seen[0]
    assert str(request.url) == "https://api.resend.com/emails"
    assert request.headers["authorization"] == "Bearer re_test_key"
    body = json.loads(request.content)
    assert body["from"] == "Mini Millennials <notifications@minimillennials.in>"
    assert body["to"] == ["owner@example.com"]
    assert body["reply_to"] == "parent@example.com"
    assert body["subject"] == "Hello"


def test_reply_to_falls_back_to_configured_address(email_config, mock_http):
    seen = mock_http(ok_response)
    run(N.send_email(to="owner@example.com", subject="s", html="<p>x</p>"))
    assert json.loads(seen[0].content)["reply_to"] == "owner@example.com"


def test_no_reply_to_header_when_nothing_configured(email_config, monkeypatch, mock_http):
    monkeypatch.setattr(N, "EMAIL_REPLY_TO", "")
    seen = mock_http(ok_response)
    run(N.send_email(to="owner@example.com", subject="s", html="<p>x</p>"))
    assert "reply_to" not in json.loads(seen[0].content)


@pytest.mark.parametrize("missing", ["RESEND_API_KEY", "EMAIL_FROM_ADDRESS"])
def test_send_email_skipped_when_not_configured(email_config, monkeypatch, mock_http, missing):
    monkeypatch.setattr(N, missing, "")
    seen = mock_http(ok_response)
    result = run(N.send_email(to="owner@example.com", subject="s", html="<p>x</p>"))
    assert result["status"] == "skipped" and seen == []


def test_send_email_skipped_without_recipient(email_config, mock_http):
    seen = mock_http(ok_response)
    assert run(N.send_email(to="", subject="s", html="<p>x</p>"))["status"] == "skipped" and seen == []


@pytest.mark.parametrize("status", [400, 401, 403, 422, 429, 500, 503])
def test_resend_http_errors_become_a_failed_result_not_an_exception(email_config, mock_http, status):
    mock_http(lambda request: httpx.Response(status, json={"message": "nope"}))
    result = run(N.send_email(to="owner@example.com", subject="s", html="<p>x</p>"))
    assert result == {"status": "failed", "provider": "resend", "reason": "HTTPStatusError"}


@pytest.mark.parametrize("error", [httpx.ConnectTimeout("t"), httpx.ConnectError("c"), httpx.ReadTimeout("r")])
def test_resend_network_failures_become_a_failed_result(email_config, mock_http, error):
    def handler(request):
        raise error

    mock_http(handler)
    result = run(N.send_email(to="owner@example.com", subject="s", html="<p>x</p>"))
    assert result["status"] == "failed" and result["reason"] == type(error).__name__


@pytest.mark.parametrize("body", [{}, {"id": ""}, {"id": 5}, []])
def test_resend_malformed_success_response_is_a_failure(email_config, mock_http, body):
    mock_http(lambda request: httpx.Response(200, json=body))
    result = run(N.send_email(to="owner@example.com", subject="s", html="<p>x</p>"))
    assert result["status"] == "failed"


def test_resend_non_json_response_is_a_failure(email_config, mock_http):
    mock_http(lambda request: httpx.Response(200, text="<html>gateway</html>"))
    assert run(N.send_email(to="owner@example.com", subject="s", html="<p>x</p>"))["status"] == "failed"


def test_api_key_never_appears_in_results_or_logs(email_config, mock_http, caplog):
    mock_http(lambda request: httpx.Response(500, text="server says re_test_key"))
    with caplog.at_level(logging.DEBUG):
        result = run(N.send_email(to="owner@example.com", subject="s", html="<p>x</p>"))
    assert "re_test_key" not in json.dumps(result)
    assert "re_test_key" not in caplog.text


# ---------- email safety scan ----------

@pytest.mark.parametrize(
    "html",
    [
        '<form action="https://x.example"><input name="a"></form>',
        '<p><a href="https://bit.ly/abc">click</a></p>',
        '<a href="https://evil.example">https://bank.example.com</a>',
        '<a href="http://insecure.example.com">x</a>',
        '<img src="https://192.168.0.1/x.png">',
        '<a href="https://user:pw@example.com">x</a>',
        "<p>Please reply with your password</p>",
    ],
)
def test_unsafe_email_is_blocked_and_never_sent(email_config, mock_http, html):
    seen = mock_http(ok_response)
    result = run(N.send_email(to="owner@example.com", subject="s", html=html))
    assert result["status"] == "failed" and result["reason"] == "ValueError"
    assert seen == []


def test_generated_notification_emails_pass_the_safety_scan():
    N._assert_safe_email("New Enquiry — Aarav", N._enquiry_email_html(ENQUIRY))
    N._assert_safe_email("New Admission — Aarav", N._admission_email_html(ADMISSION))


def test_user_supplied_link_text_cannot_smuggle_a_phishing_link():
    html = N._enquiry_email_html({**ENQUIRY, "message": '<a href="https://evil.example">https://bank.com</a>'})
    N._assert_safe_email("s", html)  # escaped to plain text, so no live link remains
    assert "<a " not in html


def test_message_containing_a_credential_phrase_blocks_the_email_but_is_reported(email_config, mock_http):
    """The scan covers user text too. The submission is still saved; the owner email is not sent."""
    seen = mock_http(ok_response)
    result = run(N.notify_owner_enquiry({**ENQUIRY, "message": "Please reply with your password"}))
    assert result["email"] == {"status": "failed", "provider": "resend", "reason": "ValueError"}
    assert seen == []


# ---------- owner notification flow ----------

def test_enquiry_notification_sends_to_owner_with_parent_as_reply_to(email_config, mock_http):
    seen = mock_http(ok_response)
    result = run(N.notify_owner_enquiry(ENQUIRY))
    assert result["email"]["status"] == "success"
    assert result["whatsapp"]["status"] == "skipped"
    body = json.loads(seen[0].content)
    assert body["to"] == ["owner@example.com"] and body["reply_to"] == "priya@example.com"
    assert body["subject"].startswith("New Enquiry")


def test_admission_notification_body_has_no_sensitive_fields(email_config, mock_http):
    seen = mock_http(ok_response)
    result = run(N.notify_owner_admission(ADMISSION))
    assert result["email"]["status"] == "success"
    body = json.loads(seen[0].content)
    for secret in SENSITIVE:
        assert secret not in body["html"] and secret not in body["subject"]
    assert "Nursery" in body["subject"]
    assert body["to"] == ["owner@example.com"] and body["reply_to"] == "priya@example.com"


def test_resend_outage_does_not_raise_and_is_reported(email_config, mock_http):
    mock_http(lambda request: httpx.Response(503))
    result = run(N.notify_owner_admission(ADMISSION))
    assert result["email"]["status"] == "failed"
    assert result["whatsapp"]["status"] == "skipped"


def test_missing_owner_email_is_skipped(email_config, monkeypatch, mock_http):
    monkeypatch.setattr(N, "OWNER_EMAIL", "")
    seen = mock_http(ok_response)
    assert run(N.notify_owner_enquiry(ENQUIRY))["email"] == {"status": "skipped", "provider": "resend", "reason": "missing_owner_email"}
    assert seen == []


def test_email_failure_does_not_block_whatsapp(email_config, whatsapp_config, mock_http):
    def handler(request):
        if "resend" in str(request.url):
            return httpx.Response(500)
        return httpx.Response(200, json={"messages": [{"id": "wamid"}]})

    mock_http(handler)
    result = run(N.notify_owner_enquiry(ENQUIRY))
    assert result["email"]["status"] == "failed" and result["whatsapp"]["status"] == "success"


# ---------- WhatsApp (Meta) ----------

def test_whatsapp_recipient_parsing(monkeypatch):
    monkeypatch.setenv("OWNER_WHATSAPP_NUMBERS", " +91 98765-43210 , 919000000001, 919000000001, abc, 123, ,+1 (415) 555-0100")
    assert N._whatsapp_recipients() == ("919876543210", "919000000001", "14155550100")
    monkeypatch.setenv("OWNER_WHATSAPP_NUMBERS", "")
    assert N._whatsapp_recipients() == ()


def test_template_payload_shape():
    payload = N._meta_template_payload("919876543210", "new_enquiry", ["a", "b"])
    assert payload["messaging_product"] == "whatsapp" and payload["to"] == "919876543210" and payload["type"] == "template"
    assert payload["template"]["name"] == "new_enquiry" and payload["template"]["language"] == {"code": "en"}
    assert payload["template"]["components"] == [
        {"type": "body", "parameters": [{"type": "text", "text": "a"}, {"type": "text", "text": "b"}]}
    ]


def test_whatsapp_skipped_without_configuration(mock_http):
    seen = mock_http(ok_response)
    assert run(N.notify_owner_admission_meta(ADMISSION))["reason"] == "incomplete_configuration"
    assert run(N.notify_owner_enquiry_meta(ENQUIRY))["reason"] == "incomplete_configuration"
    assert seen == []


def test_whatsapp_skipped_when_template_missing(whatsapp_config, monkeypatch, mock_http):
    monkeypatch.setenv("WHATSAPP_TEMPLATE_NAME", "")
    monkeypatch.setenv("WHATSAPP_ENQUIRY_TEMPLATE_NAME", "")
    seen = mock_http(ok_response)
    assert run(N.notify_owner_admission_meta(ADMISSION))["reason"] == "missing_template"
    assert run(N.notify_owner_enquiry_meta(ENQUIRY))["reason"] == "missing_template"
    assert seen == []


def test_admission_whatsapp_request_and_parameter_order(whatsapp_config, mock_http):
    seen = mock_http(lambda request: httpx.Response(200, json={"messages": [{"id": "wamid"}]}))
    assert run(N.notify_owner_admission_meta(ADMISSION)) == {"status": "success", "provider": "meta"}
    assert len(seen) == 2  # one message per owner number
    first = seen[0]
    assert str(first.url) == "https://graph.facebook.com/v23.0/123456/messages"
    assert first.headers["authorization"] == "Bearer wa_test_token"
    body = json.loads(first.content)
    assert body["to"] == "919876543210" and body["template"]["name"] == "new_admission"
    params = [p["text"] for p in body["template"]["components"][0]["parameters"]]
    assert params == [
        "Aarav Sen",
        "Nursery",
        "Priya Sen (Mother)",
        "9876543210 | WA: 9876543211 | priya@example.com",
    ]
    for secret in SENSITIVE:
        assert secret not in json.dumps(body)


def test_enquiry_whatsapp_parameter_order(whatsapp_config, mock_http):
    seen = mock_http(lambda request: httpx.Response(200, json={}))
    run(N.notify_owner_enquiry_meta(ENQUIRY))
    body = json.loads(seen[0].content)
    assert body["template"]["name"] == "new_enquiry"
    params = [p["text"] for p in body["template"]["components"][0]["parameters"]]
    assert params == ["Priya Sen", "Aarav", "9876543210 | priya@example.com", "Interested."]


def test_whatsapp_params_never_empty_even_with_missing_data(whatsapp_config, mock_http):
    seen = mock_http(lambda request: httpx.Response(200, json={}))
    run(N.notify_owner_enquiry_meta({"id": "e", "parent_name": "P", "child_name": "C"}))
    params = [p["text"] for p in json.loads(seen[0].content)["template"]["components"][0]["parameters"]]
    assert all(params) and params[2] == "- | -" and params[3] == "-"


def test_whatsapp_api_version_override(whatsapp_config, monkeypatch, mock_http):
    monkeypatch.setenv("WHATSAPP_API_VERSION", "v99.0")
    seen = mock_http(lambda request: httpx.Response(200, json={}))
    run(N.notify_owner_enquiry_meta(ENQUIRY))
    assert "/v99.0/123456/messages" in str(seen[0].url)


@pytest.mark.parametrize("status", [400, 401, 403, 131030, 500])
def test_whatsapp_api_errors_are_a_failed_result(whatsapp_config, mock_http, status):
    mock_http(lambda request: httpx.Response(status if status < 600 else 400, json={"error": {"message": "bad"}}))
    assert run(N.notify_owner_enquiry_meta(ENQUIRY))["status"] == "failed"


def test_whatsapp_partial_failure_is_a_failure(whatsapp_config, mock_http):
    calls = {"n": 0}

    def handler(request):
        calls["n"] += 1
        return httpx.Response(200 if calls["n"] == 1 else 400, json={})

    mock_http(handler)
    assert run(N.notify_owner_enquiry_meta(ENQUIRY))["status"] == "failed"
    assert calls["n"] == 2  # the second number is still attempted


def test_whatsapp_network_failure_does_not_raise_or_leak_token(whatsapp_config, mock_http, caplog):
    def handler(request):
        raise httpx.ConnectTimeout("timed out")

    mock_http(handler)
    with caplog.at_level(logging.DEBUG):
        result = run(N.notify_owner_admission_meta(ADMISSION))
    assert result["status"] == "failed"
    assert "wa_test_token" not in caplog.text
