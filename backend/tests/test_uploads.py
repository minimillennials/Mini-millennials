"""Gallery file uploads."""
import server as S

PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 32


def upload(client, headers, body=PNG, **params):
    return client.post("/api/gallery/upload", headers=headers, params=params, content=body)


def test_upload_is_stored_served_and_listed(client, db, admin_headers):
    item = upload(client, admin_headers, caption="Art", category="Events").json()
    assert item["url"].startswith("/api/media/")
    assert (item["caption"], item["category"]) == ("Art", "Events")
    assert client.get("/api/gallery").json() == [item]

    served = client.get(item["url"])
    assert served.content == PNG
    assert served.headers["content-type"] == "image/png"
    assert served.headers["cross-origin-resource-policy"] == "cross-origin"
    assert "immutable" in served.headers["cache-control"]


def test_upload_rejects_non_images_oversize_and_bad_fields(client, db, admin_headers):
    assert upload(client, admin_headers, body=b"<svg onload=alert(1)>").status_code == 415
    assert upload(client, admin_headers, body=b"").status_code == 415
    assert upload(client, admin_headers, body=PNG + b"0" * S.MAX_UPLOAD_BYTES).status_code == 413
    assert upload(client, admin_headers, caption="c" * 201).status_code == 422
    assert db.gallery.docs == [] and db.gallery_files.docs == []


def test_upload_requires_admin(client, db):
    assert upload(client, {}).status_code == 401
    assert db.gallery_files.docs == []


def test_delete_removes_the_file_only_when_unreferenced(client, db, admin_headers):
    first = upload(client, admin_headers).json()
    second = client.post("/api/gallery", headers=admin_headers, json={"url": first["url"]}).json()

    client.delete(f"/api/gallery/{first['id']}", headers=admin_headers)
    assert client.get(first["url"]).status_code == 200
    client.delete(f"/api/gallery/{second['id']}", headers=admin_headers)
    missing = client.get(first["url"])
    assert missing.status_code == 404
    assert missing.headers["cache-control"] == "no-store"
    assert db.gallery_files.docs == []
