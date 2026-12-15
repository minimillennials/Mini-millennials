import pytest

import server as S


def test_api_docs_are_disabled_by_default(client):
    for path in ("/docs", "/redoc", "/openapi.json"):
        assert client.get(path).status_code == 404, path


def test_health_endpoint(client):
    response = client.get("/api/")
    assert response.status_code == 200 and response.json()["status"] == "ok"


def test_security_headers_on_every_response(client):
    for response in (client.get("/api/"), client.get("/api/nope"), client.post("/api/auth/login", json={})):
        assert response.headers["x-content-type-options"] == "nosniff"
        assert response.headers["x-frame-options"] == "DENY"
        assert response.headers["referrer-policy"] == "no-referrer"


def test_private_responses_are_not_cacheable_public_ones_are(client, seeded_content, admin_headers):
    assert client.get("/api/auth/me", headers=admin_headers).headers["cache-control"] == "no-store"
    assert client.get("/api/enquiries", headers=admin_headers).headers["cache-control"] == "no-store"
    assert client.post("/api/auth/login", json={"email": "a@b.co", "password": "x"}).headers["cache-control"] == "no-store"
    assert client.get("/api/content").headers.get("cache-control") != "no-store"
    assert client.get("/api/gallery").headers.get("cache-control") != "no-store"


def test_cors_allows_only_the_configured_origin(client):
    ok = client.options(
        "/api/content", headers={"Origin": "https://minimillennials.in", "Access-Control-Request-Method": "GET"}
    )
    assert ok.headers["access-control-allow-origin"] == "https://minimillennials.in"
    assert "access-control-allow-credentials" not in ok.headers
    for origin in ("https://evil.example", "http://minimillennials.in", "https://minimillennials.in.evil.example"):
        denied = client.options("/api/content", headers={"Origin": origin, "Access-Control-Request-Method": "GET"})
        assert "access-control-allow-origin" not in denied.headers, origin


def test_cors_limits_methods_and_headers(client):
    response = client.options(
        "/api/content",
        headers={
            "Origin": "https://minimillennials.in",
            "Access-Control-Request-Method": "PUT",
            "Access-Control-Request-Headers": "authorization,content-type",
        },
    )
    assert response.status_code == 200
    assert "TRACE" not in response.headers["access-control-allow-methods"]
    assert "*" not in response.headers["access-control-allow-headers"]


def test_unknown_routes_404_without_leaking_internals(client):
    response = client.get("/api/does-not-exist")
    assert response.status_code == 404
    assert "Traceback" not in response.text


def test_validation_errors_do_not_echo_the_password(client):
    response = client.post("/api/auth/login", json={"email": 5, "password": "super-secret-pw"})
    assert response.status_code == 422
    assert "super-secret-pw" not in response.text


@pytest.mark.parametrize(
    "jwt_secret,password,problem",
    [
        ("short", "Str0ng-Passw0rd!", "JWT_SECRET"),
        ("x" * 40, "abcdefgh1", "ADMIN_PASSWORD"),
        ("x" * 40, "alllowercaseletters", "ADMIN_PASSWORD"),
        ("x" * 40, "1234567890123", "ADMIN_PASSWORD"),
        ("x" * 40, "Short1!", "ADMIN_PASSWORD"),
    ],
)
def test_production_refuses_weak_secrets(monkeypatch, jwt_secret, password, problem):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setattr(S, "JWT_SECRET", jwt_secret)
    monkeypatch.setattr(S, "ADMIN_PASSWORD", password)
    with pytest.raises(RuntimeError, match=problem):
        S._check_secret_strength()


def test_production_accepts_strong_secrets(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setattr(S, "JWT_SECRET", "x" * 40)
    monkeypatch.setattr(S, "ADMIN_PASSWORD", "Str0ng-Passw0rd!")
    S._check_secret_strength()


def test_development_only_warns_about_weak_secrets(monkeypatch, caplog):
    monkeypatch.setattr(S, "JWT_SECRET", "short")
    monkeypatch.setattr(S, "ADMIN_PASSWORD", "weak")
    S._check_secret_strength()
    assert "Weak configuration" in caplog.text


def test_password_hashing_roundtrip():
    hashed = S.hash_password("Correct-Horse-9")
    assert hashed != "Correct-Horse-9" and hashed.startswith("$2")
    assert S.verify_password("Correct-Horse-9", hashed)
    assert not S.verify_password("correct-horse-9", hashed)


def test_rate_limiter_window_expires(monkeypatch):
    import asyncio
    from types import SimpleNamespace

    clock = {"t": 1000.0}
    monkeypatch.setattr(S.time, "monotonic", lambda: clock["t"])
    limiter = S.rate_limit("unit", 2, 60)
    request = SimpleNamespace(client=SimpleNamespace(host="9.9.9.9"), headers={})

    asyncio.run(limiter(request))
    asyncio.run(limiter(request))
    with pytest.raises(Exception) as blocked:
        asyncio.run(limiter(request))
    assert blocked.value.status_code == 429
    clock["t"] += 61
    asyncio.run(limiter(request))  # window passed: allowed again
