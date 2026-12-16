from datetime import datetime, timedelta, timezone

import jwt

import server as S
from conftest import TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD, TEST_JWT_SECRET

ADMIN_ROUTES = [
    ("get", "/api/auth/me"),
    ("get", "/api/enquiries"),
    ("get", "/api/admissions"),
    ("put", "/api/content"),
    ("post", "/api/gallery"),
    ("post", "/api/gallery/upload"),
    ("delete", "/api/gallery/some-id"),
    ("patch", "/api/enquiries/some-id"),
    ("delete", "/api/enquiries/some-id"),
    ("patch", "/api/admissions/some-id"),
    ("delete", "/api/admissions/some-id"),
]


def login(client, email=TEST_ADMIN_EMAIL, password=TEST_ADMIN_PASSWORD):
    return client.post("/api/auth/login", json={"email": email, "password": password})


def test_login_success_returns_token_and_user(client, admin_user):
    response = login(client)
    assert response.status_code == 200
    body = response.json()
    assert body["user"] == {"email": TEST_ADMIN_EMAIL, "name": "Test Admin", "role": "admin"}
    claims = jwt.decode(body["token"], TEST_JWT_SECRET, algorithms=["HS256"])
    assert claims["sub"] == TEST_ADMIN_EMAIL and claims["role"] == "admin"


def test_login_email_is_case_and_space_insensitive(client, admin_user):
    assert login(client, email=f"  {TEST_ADMIN_EMAIL.upper()} ").status_code == 200


def test_login_wrong_password_rejected(client, admin_user):
    response = login(client, password="not-the-password")
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


def test_login_unknown_email_same_error_as_wrong_password(client, admin_user):
    unknown = login(client, email="nobody@test.example")
    wrong = login(client, password="bad")
    assert unknown.status_code == wrong.status_code == 401
    assert unknown.json() == wrong.json()


def test_login_non_admin_role_rejected(client, db):
    import asyncio

    asyncio.run(
        db.users.insert_one({"email": "staff@test.example", "password_hash": S.hash_password("Staff-Passw0rd!"), "role": "staff"})
    )
    assert login(client, "staff@test.example", "Staff-Passw0rd!").status_code == 401


def test_login_user_with_corrupt_hash_is_a_clean_401(client, db):
    import asyncio

    asyncio.run(db.users.insert_one({"email": "broken@test.example", "password_hash": "not-bcrypt", "role": "admin"}))
    assert login(client, "broken@test.example", "whatever").status_code == 401


def test_login_missing_fields_is_422(client):
    assert client.post("/api/auth/login", json={"email": "a@b.co"}).status_code == 422


def test_login_is_rate_limited_after_10_attempts(client, admin_user):
    codes = [login(client, password="wrong").status_code for _ in range(10)]
    assert set(codes) == {401}
    blocked = login(client, password="wrong")
    assert blocked.status_code == 429
    assert int(blocked.headers["retry-after"]) > 0
    # Even the correct password is blocked while the window is full.
    assert login(client).status_code == 429


def test_rate_limit_is_per_client_ip_when_proxy_trusted(client, admin_user, monkeypatch):
    monkeypatch.setattr(S, "_TRUST_PROXY", True)
    for _ in range(10):
        client.post(
            "/api/auth/login",
            json={"email": TEST_ADMIN_EMAIL, "password": "wrong"},
            headers={"X-Forwarded-For": "203.0.113.5"},
        )
    other = client.post(
        "/api/auth/login",
        json={"email": TEST_ADMIN_EMAIL, "password": TEST_ADMIN_PASSWORD},
        headers={"X-Forwarded-For": "203.0.113.6"},
    )
    assert other.status_code == 200


def test_x_forwarded_for_ignored_when_proxy_not_trusted(client, admin_user):
    for index in range(10):
        client.post(
            "/api/auth/login",
            json={"email": TEST_ADMIN_EMAIL, "password": "wrong"},
            headers={"X-Forwarded-For": f"198.51.100.{index}"},
        )
    spoofed = client.post(
        "/api/auth/login",
        json={"email": TEST_ADMIN_EMAIL, "password": "wrong"},
        headers={"X-Forwarded-For": "198.51.100.200"},
    )
    assert spoofed.status_code == 429  # spoofing a new IP does not reset the limit


def test_me_returns_admin_without_password_hash(client, admin_headers):
    response = client.get("/api/auth/me", headers=admin_headers)
    assert response.status_code == 200
    assert response.json()["email"] == TEST_ADMIN_EMAIL
    assert "password_hash" not in response.json()


def test_every_admin_route_requires_a_token(client):
    for method, path in ADMIN_ROUTES:
        kwargs = {"json": {}} if method in ("put", "post", "patch") else {}
        assert getattr(client, method)(path, **kwargs).status_code == 401, f"{method.upper()} {path} is unprotected"


def test_garbage_token_rejected(client):
    response = client.get("/api/auth/me", headers={"Authorization": "Bearer not.a.jwt"})
    assert response.status_code == 401


def test_token_signed_with_wrong_secret_rejected(client, admin_user):
    forged = jwt.encode(
        {"sub": admin_user, "role": "admin", "exp": datetime.now(timezone.utc) + timedelta(hours=1)}, "x" * 48, algorithm="HS256"
    )
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {forged}"}).status_code == 401


def test_expired_token_rejected(client, admin_user):
    expired = jwt.encode(
        {"sub": admin_user, "role": "admin", "exp": datetime.now(timezone.utc) - timedelta(seconds=5)},
        TEST_JWT_SECRET,
        algorithm="HS256",
    )
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {expired}"}).status_code == 401


def test_alg_none_token_rejected(client, admin_user):
    unsigned = jwt.encode({"sub": admin_user, "role": "admin"}, key=None, algorithm="none")
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {unsigned}"}).status_code == 401


def test_token_without_admin_role_claim_rejected(client, admin_user):
    token = jwt.encode(
        {"sub": admin_user, "role": "user", "exp": datetime.now(timezone.utc) + timedelta(hours=1)},
        TEST_JWT_SECRET,
        algorithm="HS256",
    )
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 401


def test_valid_token_for_deleted_user_rejected(client, db):
    token = S.create_token("ghost@test.example")
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 401


def test_token_lifetime_is_12_hours(admin_user):
    claims = jwt.decode(S.create_token(admin_user), TEST_JWT_SECRET, algorithms=["HS256"])
    remaining = datetime.fromtimestamp(claims["exp"], timezone.utc) - datetime.now(timezone.utc)
    assert timedelta(hours=11, minutes=55) < remaining <= timedelta(hours=12)
