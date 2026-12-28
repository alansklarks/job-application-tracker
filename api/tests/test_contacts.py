from __future__ import annotations


def test_seed_contains_recruiter_and_hiring_manager_contacts(client):
    contacts = client.get("/api/contacts").json()

    assert len(contacts) == 4
    by_name = {contact["name"]: contact for contact in contacts}
    assert by_name["Dana Whitfield"]["role"] == "Technical Recruiter"
    assert by_name["Priya Raman"]["role"] == "Hiring Manager"
    assert all(contact["applicationId"] for contact in contacts)


def test_contact_crud(client, application_payload):
    application = client.post("/api/applications", json=application_payload).json()

    created = client.post(
        "/api/contacts",
        json={
            "applicationId": application["id"],
            "name": "Sam Rivera",
            "role": "Hiring Manager",
            "email": "sam.rivera@acme.com",
            "phone": "+1 555 0100",
            "company": "Acme",
            "notes": "Met on the careers site.",
        },
    )
    assert created.status_code == 201
    contact = created.json()
    assert contact["id"].startswith("ctc-")
    assert contact["applicationId"] == application["id"]
    assert contact["name"] == "Sam Rivera"
    assert contact["role"] == "Hiring Manager"
    assert contact["email"] == "sam.rivera@acme.com"
    assert contact["createdAt"] == contact["updatedAt"]

    listed = client.get(
        "/api/contacts", params={"applicationId": application["id"]}
    )
    assert listed.status_code == 200
    assert [item["id"] for item in listed.json()] == [contact["id"]]

    fetched = client.get(f"/api/contacts/{contact['id']}")
    assert fetched.status_code == 200
    assert fetched.json()["name"] == "Sam Rivera"

    patched = client.patch(
        f"/api/contacts/{contact['id']}",
        json={
            "role": "Technical Recruiter",
            "email": "sam.new@example.com",
            "phone": "",
            "company": "Acme Labs",
            "notes": "Follow up after the screen.",
        },
    )
    assert patched.status_code == 200
    assert patched.json()["role"] == "Technical Recruiter"
    assert patched.json()["email"] == "sam.new@example.com"
    assert patched.json()["phone"] == ""
    assert patched.json()["company"] == "Acme Labs"
    assert patched.json()["notes"] == "Follow up after the screen."

    deleted = client.delete(f"/api/contacts/{contact['id']}")
    assert deleted.status_code == 204
    assert client.get(f"/api/contacts/{contact['id']}").status_code == 404


def test_contact_accepts_alias_fields(client, application_payload):
    application = client.post("/api/applications", json=application_payload).json()

    created = client.post(
        "/api/contacts",
        json={
            "application_id": application["id"],
            "contactName": "Alias Person",
            "contactEmail": "alias@example.com",
            "title": "Talent Partner",
        },
    )

    assert created.status_code == 201
    assert created.json()["name"] == "Alias Person"
    assert created.json()["email"] == "alias@example.com"
    assert created.json()["role"] == "Talent Partner"


def test_contact_requires_application_and_name(client):
    missing = client.post(
        "/api/contacts",
        json={"applicationId": "missing-app", "name": "Sam Rivera"},
    )
    assert missing.status_code == 400
    assert "Choose an application" in missing.json()["detail"]

    invalid = client.post(
        "/api/contacts",
        json={"applicationId": "app-northwind", "name": ""},
    )
    assert invalid.status_code == 422

    missing_patch = client.patch(
        "/api/contacts/does-not-exist", json={"role": "Recruiter"}
    )
    assert missing_patch.status_code == 404


def test_contacts_cascade_delete_with_application(client, application_payload):
    application = client.post("/api/applications", json=application_payload).json()
    contact = client.post(
        "/api/contacts",
        json={
            "applicationId": application["id"],
            "name": "Sam Rivera",
            "role": "Recruiter",
        },
    ).json()

    assert client.delete(f"/api/applications/{application['id']}").status_code == 204
    assert client.get(f"/api/contacts/{contact['id']}").status_code == 404
    assert contact["id"] not in {
        item["id"] for item in client.get("/api/contacts").json()
    }


def test_reset_restores_demo_contacts(client):
    contact = client.post(
        "/api/contacts",
        json={
            "applicationId": "app-northwind",
            "name": "Temporary Contact",
            "role": "Recruiter",
        },
    ).json()
    assert contact["id"]

    reset = client.post("/api/demo/reset")
    assert reset.status_code == 200

    contacts = client.get("/api/contacts").json()
    assert len(contacts) == 4
    assert all(item["name"] != "Temporary Contact" for item in contacts)


def test_delete_demo_data_clears_contacts(client):
    deleted = client.delete("/api/demo/data")
    assert deleted.status_code == 200
    assert client.get("/api/contacts").json() == []


def test_init_backfills_contacts_for_existing_databases(tmp_path, monkeypatch):
    monkeypatch.setenv("JOBTRACK_DB_PATH", str(tmp_path / "jobtrack.db"))

    from app.database import SCHEMA, connect, init_db
    from app.seed import seed_snapshot

    connection = connect()
    connection.executescript(SCHEMA)
    seed_snapshot(connection)
    connection.execute("DELETE FROM contacts")
    connection.execute(
        "INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)",
        ("seed_version", "1"),
    )
    connection.execute(
        "INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)",
        ("offers_backfill_version", "1"),
    )
    connection.commit()
    connection.close()

    init_db()

    connection = connect()
    contacts = connection.execute("SELECT * FROM contacts").fetchall()
    connection.close()

    assert len(contacts) == 4
    assert all(contact["role"] == "Recruiter" for contact in contacts)
    assert all(contact["email"] for contact in contacts)