import asyncio

import pytest

import notifications as N
import server as S


def post_enquiry(client, payload):
    return client.post("/api/enquiries", json=payload)


def post_admission(client, payload):
    return client.post("/api/admissions", json=payload)


# ---------- enquiries ----------

def test_enquiry_is_saved_and_owner_notification_queued(client, db, spawned, valid_enquiry):
    response = post_enquiry(client, valid_enquiry)
    assert response.status_code == 200
    saved = db.enquiries.docs[0]
    assert response.json() == {"id": saved["id"], "message": "Enquiry received"}
    assert saved["status"] == "New" and saved["created_at"]
    assert saved["parent_name"] == "Priya Sen"
    assert len(spawned) == 1
    collection, doc, notifier = spawned[0]
    assert collection is db.enquiries and doc["id"] == saved["id"] and notifier is S.notify_owner_enquiry


def test_enquiry_cannot_set_server_controlled_fields(client, db, spawned, valid_enquiry):
    response = post_enquiry(client, {**valid_enquiry, "status": "Tour Scheduled", "id": "attacker-id", "created_at": "1999-01-01"})
    assert response.status_code == 200
    saved = db.enquiries.docs[0]
    assert saved["status"] == "New"
    assert saved["id"] != "attacker-id" and saved["created_at"] != "1999-01-01"


def test_enquiry_text_is_trimmed(client, db, spawned, valid_enquiry):
    post_enquiry(client, {**valid_enquiry, "parent_name": "  Priya Sen  ", "message": "  hi  "})
    assert db.enquiries.docs[0]["parent_name"] == "Priya Sen"
    assert db.enquiries.docs[0]["message"] == "hi"


def test_enquiry_optional_fields_can_be_omitted(client, spawned):
    minimal = {"parent_name": "A", "child_name": "B", "child_age": "2", "phone": "9876543210", "email": "a@b.co"}
    assert post_enquiry(client, minimal).status_code == 200


@pytest.mark.parametrize(
    "field,value",
    [
        ("parent_name", ""),
        ("parent_name", "   "),
        ("parent_name", "x" * 101),
        ("child_name", ""),
        ("child_age", ""),
        ("phone", ""),
        ("phone", "abc"),
        ("phone", "12345"),
        ("phone", "1" * 16),
        ("phone", "<script>alert(1)</script>"),
        ("email", ""),
        ("email", "not-an-email"),
        ("email", "a@b"),
        ("email", "a b@example.com"),
        ("email", "a@example.com\r\nBcc: evil@example.com"),
        ("email", "a" * 65 + "@example.com"),
        ("message", "m" * 2001),
        ("visit_date", "15-03-2026"),
        ("visit_date", "2026-02-30"),
        ("visit_date", "tomorrow"),
    ],
)
def test_enquiry_validation_rejects(client, db, spawned, valid_enquiry, field, value):
    response = post_enquiry(client, {**valid_enquiry, field: value})
    assert response.status_code == 422
    assert db.enquiries.docs == [] and spawned == []


def test_enquiry_missing_required_fields(client, valid_enquiry):
    for field in ("parent_name", "child_name", "child_age", "phone", "email"):
        payload = dict(valid_enquiry)
        payload.pop(field)
        assert post_enquiry(client, payload).status_code == 422, field


def test_enquiry_non_json_and_wrong_types(client):
    assert client.post("/api/enquiries", content="nope", headers={"Content-Type": "application/json"}).status_code == 422
    assert post_enquiry(client, {"parent_name": 5, "child_name": [], "child_age": {}, "phone": 1, "email": None}).status_code == 422


def test_enquiry_special_characters_are_stored_verbatim_not_executed(client, db, spawned, valid_enquiry):
    payload = {**valid_enquiry, "message": '<img src=x onerror=alert(1)> {"$gt": ""} $where'}
    assert post_enquiry(client, payload).status_code == 200
    assert db.enquiries.docs[0]["message"] == payload["message"]


def test_enquiry_list_requires_admin_and_is_newest_first(client, db, admin_headers):
    for index, ts in enumerate(("2026-01-01T00:00:00", "2026-03-01T00:00:00", "2026-02-01T00:00:00")):
        asyncio.run(db.enquiries.insert_one({"id": f"e{index}", "created_at": ts, "status": "New"}))
    assert client.get("/api/enquiries").status_code == 401
    listed = client.get("/api/enquiries", headers=admin_headers).json()
    assert [e["id"] for e in listed] == ["e1", "e2", "e0"]
    assert all("_id" not in e for e in listed)


def test_enquiry_status_update_and_validation(client, db, admin_headers):
    asyncio.run(db.enquiries.insert_one({"id": "e1", "status": "New"}))
    for status in ("Contacted", "Tour Scheduled", "New"):
        assert client.patch("/api/enquiries/e1", headers=admin_headers, json={"status": status}).status_code == 200
        assert db.enquiries.docs[0]["status"] == status
    for bad in ("Admitted", "", "contacted", "<b>x</b>", None, 5):
        assert client.patch("/api/enquiries/e1", headers=admin_headers, json={"status": bad}).status_code == 422, bad
    assert db.enquiries.docs[0]["status"] == "New"


def test_enquiry_status_update_and_delete_404(client, admin_headers):
    assert client.patch("/api/enquiries/missing", headers=admin_headers, json={"status": "Contacted"}).status_code == 404
    assert client.delete("/api/enquiries/missing", headers=admin_headers).status_code == 404


def test_enquiry_delete(client, db, admin_headers):
    asyncio.run(db.enquiries.insert_one({"id": "e1"}))
    assert client.delete("/api/enquiries/e1", headers=admin_headers).json() == {"deleted": True}
    assert db.enquiries.docs == []


# ---------- admissions ----------

def test_admission_is_saved_and_owner_notification_queued(client, db, spawned, valid_admission):
    response = post_admission(client, valid_admission)
    assert response.status_code == 200
    saved = db.admissions.docs[0]
    assert saved["status"] == "New" and saved["dob"] == "2022-03-15" and saved["address"] == "12 Park Street, Kolkata"
    assert spawned[0][0] is db.admissions and spawned[0][2] is S.notify_owner_admission


def test_admission_cannot_set_status(client, db, spawned, valid_admission):
    post_admission(client, {**valid_admission, "status": "Admitted"})
    assert db.admissions.docs[0]["status"] == "New"


def test_admission_optional_fields_can_be_omitted(client, spawned, valid_admission):
    for field in ("whatsapp", "address", "message"):
        valid_admission.pop(field)
    assert post_admission(client, valid_admission).status_code == 200


@pytest.mark.parametrize(
    "field,value",
    [
        ("dob", "2999-01-01"),
        ("dob", "15-03-2022"),
        ("dob", "2022-13-01"),
        ("dob", "2022-02-30"),
        ("dob", ""),
        ("dob", "2022-3-5"),
        ("gender", ""),
        ("gender", "x" * 31),
        ("class_applying", ""),
        ("relation", ""),
        ("relation", "x" * 41),
        ("child_name", ""),
        ("parent_name", "x" * 101),
        ("phone", "abc"),
        ("whatsapp", "not a number"),
        ("email", "bad"),
        ("address", "a" * 1001),
        ("message", "m" * 2001),
    ],
)
def test_admission_validation_rejects(client, db, spawned, valid_admission, field, value):
    response = post_admission(client, {**valid_admission, field: value})
    assert response.status_code == 422, f"{field}={value!r} was accepted"
    assert db.admissions.docs == [] and spawned == []


def test_admission_dob_today_is_accepted(client, spawned, valid_admission):
    from datetime import datetime, timezone

    today = datetime.now(timezone.utc).date().isoformat()
    assert post_admission(client, {**valid_admission, "dob": today}).status_code == 200


def test_admission_status_values_are_admission_specific(client, db, admin_headers):
    asyncio.run(db.admissions.insert_one({"id": "a1", "status": "New"}))
    for status in ("Contacted", "Visit Scheduled", "Admitted"):
        assert client.patch("/api/admissions/a1", headers=admin_headers, json={"status": status}).status_code == 200
    assert client.patch("/api/admissions/a1", headers=admin_headers, json={"status": "Tour Scheduled"}).status_code == 422
    assert client.patch("/api/admissions/missing", headers=admin_headers, json={"status": "New"}).status_code == 404


def test_admission_list_and_delete(client, db, admin_headers):
    asyncio.run(db.admissions.insert_one({"id": "a1", "created_at": "2026-01-01"}))
    assert client.get("/api/admissions").status_code == 401
    assert [a["id"] for a in client.get("/api/admissions", headers=admin_headers).json()] == ["a1"]
    assert client.delete("/api/admissions/a1", headers=admin_headers).status_code == 200
    assert client.delete("/api/admissions/a1", headers=admin_headers).status_code == 404


# ---------- abuse protection ----------

def test_form_submissions_are_rate_limited_across_both_forms(client, spawned, valid_enquiry, valid_admission):
    for _ in range(3):
        assert post_enquiry(client, valid_enquiry).status_code == 200
    for _ in range(2):
        assert post_admission(client, valid_admission).status_code == 200
    blocked = post_enquiry(client, valid_enquiry)
    assert blocked.status_code == 429 and "retry-after" in blocked.headers
    assert post_admission(client, valid_admission).status_code == 429
    assert len(spawned) == 5  # blocked requests never queue notifications


def test_rate_limit_does_not_affect_admin_or_public_reads(client, spawned, valid_enquiry, seeded_content):
    for _ in range(6):
        post_enquiry(client, valid_enquiry)
    assert client.get("/api/content").status_code == 200
    assert client.get("/api/gallery").status_code == 200


# ---------- background notification bookkeeping ----------

def test_notify_and_record_stores_result_without_personal_data(db):
    asyncio.run(db.enquiries.insert_one({"id": "e1", "parent_name": "Priya"}))

    async def notifier(doc):
        return {"email": {"status": "success", "provider": "resend", "provider_id": "abc"}, "whatsapp": {"status": "skipped"}}

    asyncio.run(S._notify_and_record(db.enquiries, {"id": "e1"}, notifier))
    stored = db.enquiries.docs[0]
    assert stored["notifications"]["email"]["status"] == "success"
    assert stored["notified_at"]
    assert "Priya" not in str(stored["notifications"])


def test_notify_and_record_survives_a_crashing_notifier(db):
    asyncio.run(db.enquiries.insert_one({"id": "e1"}))

    async def boom(doc):
        raise RuntimeError("provider exploded with secret=abc123")

    asyncio.run(S._notify_and_record(db.enquiries, {"id": "e1"}, boom))
    stored = db.enquiries.docs[0]
    assert stored["notifications"] == {"status": "failed", "reason": "RuntimeError"}
    assert "abc123" not in str(stored["notifications"])  # only the exception type is recorded


def test_notify_and_record_survives_a_failing_database_write(db):
    class BrokenCollection:
        async def update_one(self, *args, **kwargs):
            raise ConnectionError("db down")

    async def notifier(doc):
        return {"status": "success"}

    asyncio.run(S._notify_and_record(BrokenCollection(), {"id": "e1"}, notifier))  # must not raise


def test_spawn_notification_keeps_a_reference_until_done(db):
    async def scenario():
        ran = asyncio.Event()

        async def notifier(doc):
            ran.set()
            return {"status": "success"}

        await db.enquiries.insert_one({"id": "e1"})
        S._spawn_notification(db.enquiries, {"id": "e1"}, notifier)
        assert len(S._background_tasks) == 1
        await asyncio.wait_for(ran.wait(), 2)
        await asyncio.sleep(0.05)
        assert len(S._background_tasks) == 0

    asyncio.run(scenario())
    assert db.enquiries.docs[0]["notifications"]["status"] == "success"


def test_real_notifier_with_no_configuration_skips_everything(db):
    result = asyncio.run(N.notify_owner_enquiry({"id": "e1", "parent_name": "P", "child_name": "C", "email": "p@x.co"}))
    assert result["email"]["status"] == "skipped"
    assert result["whatsapp"]["status"] == "skipped"
