"""SQLite connection handling and schema setup."""

from __future__ import annotations

import os
import sqlite3
from pathlib import Path
from typing import Generator

API_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DB_PATH = API_DIR / "data" / "jobtrack.db"

SCHEMA = """
CREATE TABLE IF NOT EXISTS app_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS applications (
    id TEXT PRIMARY KEY,
    company TEXT NOT NULL,
    role TEXT NOT NULL,
    status TEXT NOT NULL,
    applied_date TEXT NOT NULL,
    location TEXT NOT NULL DEFAULT '',
    work_mode TEXT NOT NULL DEFAULT 'remote',
    salary TEXT NOT NULL DEFAULT '',
    url TEXT NOT NULL DEFAULT '',
    source TEXT NOT NULL DEFAULT '',
    contact_name TEXT NOT NULL DEFAULT '',
    contact_email TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS attachments (
    id TEXT PRIMARY KEY,
    application_id TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    name TEXT NOT NULL,
    size INTEGER NOT NULL DEFAULT 0,
    content TEXT NOT NULL DEFAULT '',
    subject TEXT,
    "from" TEXT,
    added_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_attachments_application
    ON attachments(application_id);

CREATE TABLE IF NOT EXISTS interviews (
    id TEXT PRIMARY KEY,
    application_id TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    time TEXT NOT NULL DEFAULT '',
    type TEXT NOT NULL DEFAULT 'video',
    status TEXT NOT NULL DEFAULT 'scheduled',
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_interviews_application
    ON interviews(application_id);

CREATE TABLE IF NOT EXISTS contacts (
    id TEXT PRIMARY KEY,
    application_id TEXT NOT NULL
        REFERENCES applications(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    company TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_contacts_application
    ON contacts(application_id);

CREATE TABLE IF NOT EXISTS offers (
    id TEXT PRIMARY KEY,
    application_id TEXT NOT NULL UNIQUE
        REFERENCES applications(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending',
    base_salary TEXT NOT NULL DEFAULT '',
    bonus TEXT NOT NULL DEFAULT '',
    equity TEXT NOT NULL DEFAULT '',
    received_date TEXT NOT NULL,
    deadline TEXT,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
"""


def db_path() -> Path:
    """Resolve the database path at call time so tests can override it."""
    configured = os.environ.get("JOBTRACK_DB_PATH")
    if configured:
        return Path(configured).expanduser().resolve()
    return DEFAULT_DB_PATH


def connect() -> sqlite3.Connection:
    path = db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(path, timeout=10, check_same_thread=False)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    connection.execute("PRAGMA busy_timeout = 5000")
    connection.execute("PRAGMA journal_mode = WAL")
    return connection


def get_db() -> Generator[sqlite3.Connection, None, None]:
    """FastAPI dependency yielding a connection with commit/rollback handling."""
    connection = connect()
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def _backfill_offers(connection: sqlite3.Connection) -> None:
    """Create offer records for applications already sitting at the offer stage."""
    from .repository import new_id, now_iso

    rows = connection.execute(
        """
        SELECT applications.*
        FROM applications
        LEFT JOIN offers ON offers.application_id = applications.id
        WHERE applications.status = 'offer' AND offers.id IS NULL
        """
    ).fetchall()

    for row in rows:
        received_date = (row["updated_at"] or row["created_at"] or "")[:10]
        if not received_date:
            continue
        timestamp = now_iso()
        connection.execute(
            """
            INSERT INTO offers
                (id, application_id, status, base_salary, bonus, equity,
                 received_date, deadline, notes, created_at, updated_at)
            VALUES (?, ?, 'pending', ?, '', '', ?, NULL, ?, ?, ?)
            """,
            (
                new_id("off"),
                row["id"],
                row["salary"],
                received_date,
                row["notes"],
                timestamp,
                timestamp,
            ),
        )


def _backfill_contacts(connection: sqlite3.Connection) -> None:
    """Create contact records from application contact fields, once."""
    from .repository import new_id, now_iso

    rows = connection.execute(
        """
        SELECT *
        FROM applications
        WHERE (contact_name != '' OR contact_email != '')
          AND id NOT IN (SELECT application_id FROM contacts)
        ORDER BY created_at ASC, id ASC
        """
    ).fetchall()

    for row in rows:
        timestamp = now_iso()
        name = (
            row["contact_name"].strip()
            or row["contact_email"].strip().split("@")[0].strip()
            or "Unknown contact"
        )
        connection.execute(
            """
            INSERT INTO contacts
                (id, application_id, name, role, email, phone, company, notes,
                 created_at, updated_at)
            VALUES (?, ?, ?, 'Recruiter', ?, '', ?, '', ?, ?)
            """,
            (
                new_id("ctc"),
                row["id"],
                name,
                row["contact_email"],
                row["company"],
                timestamp,
                timestamp,
            ),
        )


def init_db() -> None:
    """Create the schema and seed demo data exactly once."""
    connection = connect()
    try:
        connection.executescript(SCHEMA)

        seeded = connection.execute(
            "SELECT value FROM app_meta WHERE key = 'seed_version'"
        ).fetchone()
        if seeded is None:
            from .seed import seed_snapshot

            seed_snapshot(connection)
            connection.execute(
                "INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)",
                ("seed_version", "1"),
            )

        migrated = connection.execute(
            "SELECT value FROM app_meta WHERE key = 'offers_backfill_version'"
        ).fetchone()
        if migrated is None:
            _backfill_offers(connection)
            connection.execute(
                "INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)",
                ("offers_backfill_version", "1"),
            )

        migrated = connection.execute(
            "SELECT value FROM app_meta WHERE key = 'contacts_backfill_version'"
        ).fetchone()
        if migrated is None:
            _backfill_contacts(connection)
            connection.execute(
                "INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)",
                ("contacts_backfill_version", "1"),
            )

        connection.commit()
    finally:
        connection.close()


def transaction() -> sqlite3.Connection:
    """Convenience helper for scripts and tests outside a request."""
    return connect()
