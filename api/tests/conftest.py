from __future__ import annotations

import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("JOBTRACK_DB_PATH", str(tmp_path / "jobtrack-test.db"))

    from app.main import app

    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture()
def application_payload() -> dict:
    return {
        "company": "Acme",
        "role": "Platform Engineer",
        "status": "applied",
        "appliedDate": "2026-01-15",
        "location": "Remote",
        "workMode": "remote",
        "salary": "$150k",
        "url": "https://example.com/jobs/1",
        "source": "Referral",
        "contactName": "Sam",
        "contactEmail": "sam@example.com",
        "notes": "Test application",
        "attachments": [],
    }
