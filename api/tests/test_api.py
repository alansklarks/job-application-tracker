from __future__ import annotations


def test_health_and_seeded_snapshot(client):
    assert client.get("/api/health").json() == {"status": "ok"}

    snapshot = client.get("/api/snapshot")
    assert snapshot.status_code == 200
    body = snapshot.json()
    assert len(body["applications"]) == 10
    assert len(body["interviews"]) == 8
    assert len(body["offers"]) == 1
    assert body["applications"][0]["appliedDate"]
    assert "workMode" in body["applications"][0]
    assert "applicationId" in body["interviews"][0]
    assert body["offers"][0]["applicationId"] == "app-cobalt"
    assert body["offers"][0]["status"] == "pending"
    assert body["offers"][0]["deadline"]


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


def test_offer_crud(client, application_payload):
    application = client.post("/api/applications", json=application_payload).json()
    application_id = application["id"]

    created = client.post(
        "/api/offers",
        json={
            "applicationId": application_id,
            "status": "pending",
            "baseSalary": "$180,000",
            "bonus": "10% annual target",
            "equity": "0.05% options",
            "receivedDate": "2026-01-20",
            "deadline": "2026-02-15",
            "notes": "Reviewing the written offer.",
        },
    )
    assert created.status_code == 201
    offer = created.json()
    assert offer["id"].startswith("off-")
    assert offer["applicationId"] == application_id
    assert offer["status"] == "pending"
    assert offer["baseSalary"] == "$180,000"
    assert offer["createdAt"] == offer["updatedAt"]

    listed = client.get(
        "/api/offers", params={"applicationId": application_id}
    )
    assert listed.status_code == 200
    assert len(listed.json()) == 1

    patched = client.patch(
        f"/api/offers/{offer['id']}",
        json={"status": "accepted", "deadline": None},
    )
    assert patched.status_code == 200
    assert patched.json()["status"] == "accepted"
    assert patched.json()["deadline"] is None

    accepted = client.get("/api/offers", params={"status": "accepted"})
    assert accepted.status_code == 200
    assert any(item["id"] == offer["id"] for item in accepted.json())

    snapshot = client.get("/api/snapshot").json()
    assert any(item["id"] == offer["id"] for item in snapshot["offers"])

    deleted = client.delete(f"/api/offers/{offer['id']}")
    assert deleted.status_code == 204
    assert client.get(f"/api/offers/{offer['id']}").status_code == 404
    assert client.get(f"/api/applications/{application_id}").status_code == 200


def test_offer_requires_application_and_is_unique(client, application_payload):
    missing = client.post(
        "/api/offers",
        json={
            "applicationId": "missing-app",
            "receivedDate": "2026-01-20",
        },
    )
    assert missing.status_code == 400
    assert "Choose an application" in missing.json()["detail"]

    application = client.post("/api/applications", json=application_payload).json()
    payload = {
        "applicationId": application["id"],
        "receivedDate": "2026-01-20",
    }
    assert client.post("/api/offers", json=payload).status_code == 201

    duplicate = client.post("/api/offers", json=payload)
    assert duplicate.status_code == 409
    assert "already has an offer" in duplicate.json()["detail"]


def test_offer_validation_and_cascade_delete(client, application_payload):
    application = client.post("/api/applications", json=application_payload).json()
    application_id = application["id"]

    bad_date = client.post(
        "/api/offers",
        json={
            "applicationId": application_id,
            "receivedDate": "not-a-date",
        },
    )
    assert bad_date.status_code == 422

    created = client.post(
        "/api/offers",
        json={
            "applicationId": application_id,
            "receivedDate": "2026-01-20",
        },
    ).json()

    null_field = client.patch(
        f"/api/offers/{created['id']}", json={"baseSalary": None}
    )
    assert null_field.status_code == 422

    missing = client.patch(
        "/api/offers/does-not-exist", json={"status": "accepted"}
    )
    assert missing.status_code == 404

    assert client.delete(f"/api/applications/{application_id}").status_code == 204
    assert client.get(f"/api/offers/{created['id']}").status_code == 404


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
    assert len(body["offers"]) == 1


def test_delete_demo_data_clears_everything(client):
    deleted = client.delete("/api/demo/data")
    assert deleted.status_code == 200
    empty = {"applications": [], "interviews": [], "offers": []}
    assert deleted.json() == empty
    assert client.get("/api/snapshot").json() == empty


def test_init_backfills_offers_for_existing_databases(tmp_path, monkeypatch):
    monkeypatch.setenv("JOBTRACK_DB_PATH", str(tmp_path / "jobtrack.db"))

    from app.database import SCHEMA, connect, init_db
    from app.seed import seed_snapshot

    connection = connect()
    connection.executescript(SCHEMA)
    seed_snapshot(connection)
    connection.execute("DELETE FROM offers")
    connection.execute(
        "INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)",
        ("seed_version", "1"),
    )
    connection.commit()
    connection.close()

    init_db()

    connection = connect()
    offers = connection.execute(
        "SELECT application_id, status FROM offers"
    ).fetchall()
    connection.close()

    assert len(offers) == 1
    assert offers[0]["application_id"] == "app-cobalt"
    assert offers[0]["status"] == "pending"
