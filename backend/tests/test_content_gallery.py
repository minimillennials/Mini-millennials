import copy

import server as S


def test_get_content_seeds_defaults_when_missing(client, db):
    response = client.get("/api/content")
    assert response.status_code == 200
    body = response.json()
    assert body["school_name"] == S.DEFAULT_CONTENT["school_name"]
    assert "_id" not in body
    assert len(db.site_content.docs) == 1


def test_get_content_is_public_and_cacheable(client, seeded_content):
    response = client.get("/api/content")
    assert response.status_code == 200
    assert response.headers.get("cache-control") != "no-store"


def test_put_content_updates_known_fields(client, admin_headers, seeded_content):
    response = client.put("/api/content", headers=admin_headers, json={"school_name": "NEW NAME", "contact": {"phone": "123"}})
    assert response.status_code == 200
    assert response.json()["school_name"] == "NEW NAME"
    assert response.json()["contact"] == {"phone": "123"}
    # untouched fields survive (merge, not replace)
    assert response.json()["tagline"] == S.DEFAULT_CONTENT["tagline"]


def test_put_content_ignores_unknown_fields_and_key(client, admin_headers, seeded_content):
    response = client.put(
        "/api/content", headers=admin_headers, json={"school_name": "X", "injected": {"a": 1}, "key": "other", "_id": "zzz"}
    )
    assert response.status_code == 200
    stored = seeded_content.docs[0]
    assert "injected" not in stored
    assert stored["key"] == "main"
    assert stored["_id"] != "zzz"


def test_put_content_empty_payload_is_a_noop(client, admin_headers, seeded_content):
    before = copy.deepcopy(seeded_content.docs[0])
    assert client.put("/api/content", headers=admin_headers, json={}).status_code == 200
    assert seeded_content.docs[0] == before


def test_put_content_wrong_type_rejected(client, admin_headers, seeded_content):
    for bad in ({"stats": "not a list"}, {"contact": ["x"]}, {"school_name": 5}, {"faqs": {"q": "a"}}):
        response = client.put("/api/content", headers=admin_headers, json=bad)
        assert response.status_code == 422, bad


def test_put_content_rejects_mongo_operator_keys(client, admin_headers, seeded_content):
    for bad in ({"contact": {"$where": "1"}}, {"seo": {"a.b": "x"}}, {"stats": [{"$set": 1}]}):
        assert client.put("/api/content", headers=admin_headers, json=bad).status_code == 422, bad


def test_put_content_size_limits(client, admin_headers, seeded_content):
    assert client.put("/api/content", headers=admin_headers, json={"about_intro": "x" * 5001}).status_code == 422
    assert client.put("/api/content", headers=admin_headers, json={"stats": [{"v": 1}] * 101}).status_code == 422
    huge = {"faqs": [{"q": "q", "a": "a" * 4000} for _ in range(60)]}
    assert client.put("/api/content", headers=admin_headers, json=huge).status_code == 413


def test_put_content_depth_limit(client, admin_headers, seeded_content):
    deep = {"seo": {"a": {"b": {"c": {"d": {"e": {"f": 1}}}}}}}
    assert client.put("/api/content", headers=admin_headers, json=deep).status_code == 422


def test_put_content_accepts_a_full_editor_payload(client, admin_headers, seeded_content):
    payload = copy.deepcopy(S.DEFAULT_CONTENT)
    payload.pop("key")
    assert client.put("/api/content", headers=admin_headers, json=payload).status_code == 200


# ---------- gallery ----------

def test_gallery_is_public(client, db):
    assert client.get("/api/gallery").json() == []


def test_gallery_add_list_delete_roundtrip(client, admin_headers):
    created = client.post(
        "/api/gallery", headers=admin_headers, json={"url": "https://images.example.com/a.jpg", "caption": "Art", "category": "Play"}
    )
    assert created.status_code == 200
    item = created.json()
    assert item["url"] == "https://images.example.com/a.jpg" and "_id" not in item
    assert [g["id"] for g in client.get("/api/gallery").json()] == [item["id"]]
    assert client.delete(f"/api/gallery/{item['id']}", headers=admin_headers).status_code == 200
    assert client.get("/api/gallery").json() == []


def test_gallery_accepts_site_relative_paths(client, admin_headers):
    assert client.post("/api/gallery", headers=admin_headers, json={"url": "/classroom-1.jpg"}).status_code == 200


def test_gallery_rejects_dangerous_or_malformed_urls(client, admin_headers):
    for url in (
        "javascript:alert(1)",
        "data:text/html;base64,AAAA",
        "http://insecure.example.com/a.jpg",
        "//evil.example.com/a.jpg",
        "https://",
        "https://exa mple.com/a.jpg",
        "",
        "   ",
        "ftp://x.example.com/a.jpg",
        "https://x.example.com/" + "a" * 2000,
    ):
        response = client.post("/api/gallery", headers=admin_headers, json={"url": url})
        assert response.status_code == 422, url


def test_gallery_field_length_limits(client, admin_headers):
    base = {"url": "https://images.example.com/a.jpg"}
    assert client.post("/api/gallery", headers=admin_headers, json={**base, "caption": "c" * 201}).status_code == 422
    assert client.post("/api/gallery", headers=admin_headers, json={**base, "category": "c" * 51}).status_code == 422
    assert client.post("/api/gallery", headers=admin_headers, json={**base, "category": " "}).status_code == 422


def test_gallery_delete_missing_is_404(client, admin_headers):
    assert client.delete("/api/gallery/nope", headers=admin_headers).status_code == 404
