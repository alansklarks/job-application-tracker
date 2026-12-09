from __future__ import annotations


def test_health_and_seeded_snapshot(client):
    assert client.get("/api/health").json() == {"status": "ok"}

    snapshot = client.get("/api/snapshot")
    assert snapshot.status_code == 200
    body = snapshot.json()
    assert len(body["applications"]) == 10
    assert len(body["interviews"]) == 8
    assert body["applications"][0]["appliedDate"]
    assert "workMode" in body["applications"][0]
    assert "applicationId" in body["interviews"][0]


def test_application_crud(client, application_payload):
    created = client.post("/api/applications", json=application_payload)
    assert created.status_code == 201
    application = created.json()
    assert application["id"].startswith("app-")
    assert application["company"] == "Acme"
    assert application["createdAt"] == application["updatedAt"]

    application_id = application["id"]

    patched = client.patch(
        f"/api/applications/{application_id}", json={"status": "offer"}
    )
    assert patched.status_code == 200
    assert patched.json()["status"] == "offer"
    assert "attachments" in patched.json()

    fetched = client.get(f"/api/applications/{application_id}")
    assert fetched.status_code == 200
    assert fetched.json()["status"] == "offer"

    deleted = client.delete(f"/api/applications/{application_id}")
    assert deleted.status_code == 204
    assert client.get(f"/api/applications/{application_id}").status_code == 404


def test_validation_and_missing_records(client):
    bad = client.post(
        "/api/applications",
        json={
            "company": "Acme",
            "role": "Engineer",
            "appliedDate": "not-a-date",
        },
    )
    assert bad.status_code == 422

    missing = client.patch("/api/applications/does-not-exist", json={"status": "offer"})
    assert missing.status_code == 404
    assert missing.json()["detail"] == "That application no longer exists."


def test_interviews_and_cascade_delete(client, application_payload):
    application = client.post("/api/applications", json=application_payload).json()
    application_id = application["id"]

    created = client.post(
        "/api/interviews",
        json={
            "applicationId": application_id,
            "date": "2026-02-01",
            "time": "10:30",
            "type": "technical",
            "status": "scheduled",
            "notes": "Pairing exercise",
        },
    )
    assert created.status_code == 201
    interview = created.json()
    assert interview["applicationId"] == application_id

    listed = client.get(
        "/api/interviews", params={"applicationId": application_id}
    )
    assert listed.status_code == 200
    assert len(listed.json()) == 1

    completed = client.patch(
        f"/api/interviews/{interview['id']}", json={"status": "completed"}
    )
    assert completed.status_code == 200
    assert completed.json()["status"] == "completed"

    assert client.delete(f"/api/applications/{application_id}").status_code == 204
    assert client.get(f"/api/interviews/{interview['id']}").status_code == 404


def test_interview_requires_existing_application(client):
    response = client.post(
        "/api/interviews",
        json={
            "applicationId": "missing-app",
            "date": "2026-02-01",
            "time": "",
            "type": "phone",
            "status": "scheduled",
            "notes": "",
        },
    )
    assert response.status_code == 400
    assert "Choose an application" in response.json()["detail"]


def test_attachment_upload_and_delete(client):
    application = client.get("/api/applications").json()[0]
    application_id = application["id"]

    uploaded = client.post(
        f"/api/applications/{application_id}/attachments",
        files={"file": ("jd.pdf", b"%PDF-1.4 test", "application/pdf")},
    )
    assert uploaded.status_code == 201
    attachment = uploaded.json()
    assert attachment["kind"] == "pdf"
    assert attachment["content"].startswith("data:application/pdf;base64,")

    fetched = client.get(f"/api/applications/{application_id}").json()
    assert any(item["id"] == attachment["id"] for item in fetched["attachments"])

    deleted = client.delete(f"/api/attachments/{attachment['id']}")
    assert deleted.status_code == 204

    fetched = client.get(f"/api/applications/{application_id}").json()
    assert all(item["id"] != attachment["id"] for item in fetched["attachments"])


def test_attachment_rejects_non_pdf_and_oversized_files(client):
    application_id = client.get("/api/applications").json()[0]["id"]

    not_pdf = client.post(
        f"/api/applications/{application_id}/attachments",
        files={"file": ("notes.txt", b"hello", "text/plain")},
    )
    assert not_pdf.status_code == 400

    oversized = client.post(
        f"/api/applications/{application_id}/attachments",
        files={
            "file": (
                "big.pdf",
                b"x" * (int(1.5 * 1024 * 1024) + 1),
                "application/pdf",
            )
        },
    )
    assert oversized.status_code == 413


def test_reset_restores_demo_data(client, application_payload):
    client.post("/api/applications", json=application_payload)
    assert len(client.get("/api/applications").json()) == 11

    reset = client.post("/api/demo/reset")
    assert reset.status_code == 200
    body = reset.json()
    assert len(body["applications"]) == 10
    assert len(body["interviews"]) == 8
