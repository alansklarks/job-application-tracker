"""SQLite persistence helpers.

The repositories speak Pydantic models so the routers stay thin and the JSON
shape always matches the UI contract.
"""

from __future__ import annotations

import sqlite3
from datetime import datetime, timezone
from enum import Enum
from typing import Any
from uuid import uuid4

from .models import (
    Application,
    ApplicationCreate,
    ApplicationUpdate,
    Attachment,
    Contact,
    ContactCreate,
    ContactUpdate,
    Interview,
    InterviewCreate,
    InterviewUpdate,
    Offer,
    OfferCreate,
    OfferUpdate,
    Snapshot,
)

APPLICATION_WRITE_FIELDS = (
    "company",
    "role",
    "status",
    "applied_date",
    "location",
    "work_mode",
    "salary",
    "url",
    "source",
    "contact_name",
    "contact_email",
    "notes",
)

INTERVIEW_WRITE_FIELDS = (
    "application_id",
    "date",
    "time",
    "type",
    "status",
    "notes",
)

OFFER_WRITE_FIELDS = (
    "application_id",
    "status",
    "base_salary",
    "bonus",
    "equity",
    "received_date",
    "deadline",
    "notes",
)

CONTACT_WRITE_FIELDS = (
    "application_id",
    "name",
    "role",
    "email",
    "phone",
    "company",
    "notes",
)


def now_iso() -> str:
    return (
        datetime.now(timezone.utc)
        .isoformat(timespec="milliseconds")
        .replace("+00:00", "Z")
    )


def new_id(prefix: str) -> str:
    return f"{prefix}-{uuid4()}"


def _enum_value(value: Any) -> Any:
    return value.value if isinstance(value, Enum) else value


def _attachment_from_row(row: sqlite3.Row) -> Attachment:
    return Attachment(
        id=row["id"],
        kind=row["kind"],
        name=row["name"],
        size=row["size"],
        content=row["content"],
        subject=row["subject"],
        from_=row["from"],
        added_at=row["added_at"],
    )


def _application_from_row(
    conn: sqlite3.Connection, row: sqlite3.Row
) -> Application:
    attachment_rows = conn.execute(
        """
        SELECT id, kind, name, size, content, subject, "from", added_at
        FROM attachments
        WHERE application_id = ?
        ORDER BY added_at ASC, id ASC
        """,
        (row["id"],),
    ).fetchall()
    return Application(
        id=row["id"],
        company=row["company"],
        role=row["role"],
        status=row["status"],
        applied_date=row["applied_date"],
        location=row["location"],
        work_mode=row["work_mode"],
        salary=row["salary"],
        url=row["url"],
        source=row["source"],
        contact_name=row["contact_name"],
        contact_email=row["contact_email"],
        notes=row["notes"],
        attachments=[_attachment_from_row(item) for item in attachment_rows],
        created_at=row["created_at"],
        updated_at=row["updated_at"],
    )


def _interview_from_row(row: sqlite3.Row) -> Interview:
    return Interview(
        id=row["id"],
        application_id=row["application_id"],
        date=row["date"],
        time=row["time"],
        type=row["type"],
        status=row["status"],
        notes=row["notes"],
        created_at=row["created_at"],
    )


def _offer_from_row(row: sqlite3.Row) -> Offer:
    return Offer(
        id=row["id"],
        application_id=row["application_id"],
        status=row["status"],
        base_salary=row["base_salary"],
        bonus=row["bonus"],
        equity=row["equity"],
        received_date=row["received_date"],
        deadline=row["deadline"],
        notes=row["notes"],
        created_at=row["created_at"],
        updated_at=row["updated_at"],
    )


def _application_exists(conn: sqlite3.Connection, application_id: str) -> bool:
    return (
        conn.execute(
            "SELECT 1 FROM applications WHERE id = ?", (application_id,)
        ).fetchone()
        is not None
    )


def _replace_attachments(
    conn: sqlite3.Connection, application_id: str, attachments: list[Attachment]
) -> None:
    conn.execute("DELETE FROM attachments WHERE application_id = ?", (application_id,))
    for attachment in attachments:
        conn.execute(
            """
            INSERT INTO attachments
                (id, application_id, kind, name, size, content, subject, "from", added_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                attachment.id,
                application_id,
                attachment.kind.value,
                attachment.name,
                attachment.size,
                attachment.content,
                attachment.subject,
                attachment.from_,
                attachment.added_at,
            ),
        )


def list_applications(conn: sqlite3.Connection) -> list[Application]:
    rows = conn.execute(
        "SELECT * FROM applications ORDER BY created_at DESC, id ASC"
    ).fetchall()
    return [_application_from_row(conn, row) for row in rows]


def get_application(
    conn: sqlite3.Connection, application_id: str
) -> Application | None:
    row = conn.execute(
        "SELECT * FROM applications WHERE id = ?", (application_id,)
    ).fetchone()
    return _application_from_row(conn, row) if row else None


def create_application(
    conn: sqlite3.Connection, payload: ApplicationCreate
) -> Application:
    application_id = new_id("app")
    timestamp = now_iso()
    conn.execute(
        """
        INSERT INTO applications
            (id, company, role, status, applied_date, location, work_mode,
             salary, url, source, contact_name, contact_email, notes,
             created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            application_id,
            payload.company,
            payload.role,
            payload.status.value,
            payload.applied_date,
            payload.location,
            payload.work_mode.value,
            payload.salary,
            payload.url,
            payload.source,
            payload.contact_name,
            payload.contact_email,
            payload.notes,
            timestamp,
            timestamp,
        ),
    )
    _replace_attachments(conn, application_id, payload.attachments)
    application = get_application(conn, application_id)
    assert application is not None
    return application


def update_application(
    conn: sqlite3.Connection,
    application_id: str,
    payload: ApplicationUpdate,
) -> Application | None:
    if not _application_exists(conn, application_id):
        return None

    fields_set = payload.model_fields_set
    updates: dict[str, Any] = {}

    for field in APPLICATION_WRITE_FIELDS:
        if field not in fields_set:
            continue
        value = getattr(payload, field)
        if value is None:
            raise ValueError(f"{field} cannot be null.")
        updates[field] = _enum_value(value)

    updates["updated_at"] = now_iso()

    assignments = ", ".join(f'"{column}" = ?' for column in updates)
    conn.execute(
        f"UPDATE applications SET {assignments} WHERE id = ?",
        (*updates.values(), application_id),
    )

    if "attachments" in fields_set:
        _replace_attachments(conn, application_id, payload.attachments or [])

    return get_application(conn, application_id)


def delete_application(conn: sqlite3.Connection, application_id: str) -> bool:
    cursor = conn.execute("DELETE FROM applications WHERE id = ?", (application_id,))
    return cursor.rowcount > 0


def list_interviews(
    conn: sqlite3.Connection, application_id: str | None = None
) -> list[Interview]:
    if application_id:
        rows = conn.execute(
            """
            SELECT * FROM interviews
            WHERE application_id = ?
            ORDER BY date ASC, time ASC, created_at ASC
            """,
            (application_id,),
        ).fetchall()
    else:
        rows = conn.execute(
            "SELECT * FROM interviews ORDER BY date ASC, time ASC, created_at ASC"
        ).fetchall()
    return [_interview_from_row(row) for row in rows]


def get_interview(conn: sqlite3.Connection, interview_id: str) -> Interview | None:
    row = conn.execute(
        "SELECT * FROM interviews WHERE id = ?", (interview_id,)
    ).fetchone()
    return _interview_from_row(row) if row else None


def create_interview(
    conn: sqlite3.Connection, payload: InterviewCreate
) -> Interview | None:
    if not _application_exists(conn, payload.application_id):
        return None

    interview_id = new_id("int")
    conn.execute(
        """
        INSERT INTO interviews
            (id, application_id, date, time, type, status, notes, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            interview_id,
            payload.application_id,
            payload.date,
            payload.time,
            payload.type.value,
            payload.status.value,
            payload.notes,
            now_iso(),
        ),
    )
    return get_interview(conn, interview_id)


def update_interview(
    conn: sqlite3.Connection,
    interview_id: str,
    payload: InterviewUpdate,
) -> Interview | None:
    if get_interview(conn, interview_id) is None:
        return None

    fields_set = payload.model_fields_set
    updates: dict[str, Any] = {}

    for field in INTERVIEW_WRITE_FIELDS:
        if field not in fields_set:
            continue
        value = getattr(payload, field)
        if value is None:
            raise ValueError(f"{field} cannot be null.")
        if (
            field == "application_id"
            and not _application_exists(conn, str(value))
        ):
            raise LookupError("application")
        updates[field] = _enum_value(value)

    if updates:
        assignments = ", ".join(f'"{column}" = ?' for column in updates)
        conn.execute(
            f"UPDATE interviews SET {assignments} WHERE id = ?",
            (*updates.values(), interview_id),
        )

    return get_interview(conn, interview_id)


def delete_interview(conn: sqlite3.Connection, interview_id: str) -> bool:
    cursor = conn.execute("DELETE FROM interviews WHERE id = ?", (interview_id,))
    return cursor.rowcount > 0


def add_attachment(
    conn: sqlite3.Connection, application_id: str, attachment: Attachment
) -> Attachment | None:
    if not _application_exists(conn, application_id):
        return None

    conn.execute(
        """
        INSERT INTO attachments
            (id, application_id, kind, name, size, content, subject, "from", added_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            attachment.id,
            application_id,
            attachment.kind.value,
            attachment.name,
            attachment.size,
            attachment.content,
            attachment.subject,
            attachment.from_,
            attachment.added_at,
        ),
    )
    return attachment


def delete_attachment(conn: sqlite3.Connection, attachment_id: str) -> bool:
    cursor = conn.execute("DELETE FROM attachments WHERE id = ?", (attachment_id,))
    return cursor.rowcount > 0


def list_offers(
    conn: sqlite3.Connection,
    application_id: str | None = None,
    status: str | None = None,
) -> list[Offer]:
    clauses: list[str] = []
    params: list[str] = []

    if application_id:
        clauses.append("application_id = ?")
        params.append(application_id)
    if status:
        clauses.append("status = ?")
        params.append(status)

    where = f" WHERE {' AND '.join(clauses)}" if clauses else ""
    rows = conn.execute(
        f"SELECT * FROM offers{where} ORDER BY created_at DESC, id ASC",
        params,
    ).fetchall()
    return [_offer_from_row(row) for row in rows]


def get_offer(conn: sqlite3.Connection, offer_id: str) -> Offer | None:
    row = conn.execute(
        "SELECT * FROM offers WHERE id = ?", (offer_id,)
    ).fetchone()
    return _offer_from_row(row) if row else None


def create_offer(
    conn: sqlite3.Connection, payload: OfferCreate
) -> Offer | None:
    if not _application_exists(conn, payload.application_id):
        return None

    offer_id = new_id("off")
    timestamp = now_iso()
    conn.execute(
        """
        INSERT INTO offers
            (id, application_id, status, base_salary, bonus, equity,
             received_date, deadline, notes, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            offer_id,
            payload.application_id,
            payload.status.value,
            payload.base_salary,
            payload.bonus,
            payload.equity,
            payload.received_date,
            payload.deadline,
            payload.notes,
            timestamp,
            timestamp,
        ),
    )
    return get_offer(conn, offer_id)


def update_offer(
    conn: sqlite3.Connection,
    offer_id: str,
    payload: OfferUpdate,
) -> Offer | None:
    if get_offer(conn, offer_id) is None:
        return None

    fields_set = payload.model_fields_set
    updates: dict[str, Any] = {}

    for field in OFFER_WRITE_FIELDS:
        if field not in fields_set:
            continue
        value = getattr(payload, field)
        if value is None and field != "deadline":
            raise ValueError(f"{field} cannot be null.")
        if (
            field == "application_id"
            and not _application_exists(conn, str(value))
        ):
            raise LookupError("application")
        updates[field] = _enum_value(value)

    updates["updated_at"] = now_iso()

    assignments = ", ".join(f'"{column}" = ?' for column in updates)
    conn.execute(
        f"UPDATE offers SET {assignments} WHERE id = ?",
        (*updates.values(), offer_id),
    )
    return get_offer(conn, offer_id)


def _contact_from_row(row: sqlite3.Row) -> Contact:
    return Contact(
        id=row["id"],
        application_id=row["application_id"],
        name=row["name"],
        role=row["role"],
        email=row["email"],
        phone=row["phone"],
        company=row["company"],
        notes=row["notes"],
        created_at=row["created_at"],
        updated_at=row["updated_at"],
    )


def list_contacts(
    conn: sqlite3.Connection, application_id: str | None = None
) -> list[Contact]:
    if application_id:
        rows = conn.execute(
            """
            SELECT * FROM contacts
            WHERE application_id = ?
            ORDER BY created_at DESC, id ASC
            """,
            (application_id,),
        ).fetchall()
    else:
        rows = conn.execute(
            "SELECT * FROM contacts ORDER BY created_at DESC, id ASC"
        ).fetchall()
    return [_contact_from_row(row) for row in rows]


def get_contact(conn: sqlite3.Connection, contact_id: str) -> Contact | None:
    row = conn.execute(
        "SELECT * FROM contacts WHERE id = ?", (contact_id,)
    ).fetchone()
    return _contact_from_row(row) if row else None


def create_contact(
    conn: sqlite3.Connection, payload: ContactCreate
) -> Contact | None:
    if not _application_exists(conn, payload.application_id):
        return None

    contact_id = new_id("ctc")
    timestamp = now_iso()
    conn.execute(
        """
        INSERT INTO contacts
            (id, application_id, name, role, email, phone, company, notes,
             created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            contact_id,
            payload.application_id,
            payload.name,
            payload.role,
            payload.email,
            payload.phone,
            payload.company,
            payload.notes,
            timestamp,
            timestamp,
        ),
    )
    return get_contact(conn, contact_id)


def update_contact(
    conn: sqlite3.Connection,
    contact_id: str,
    payload: ContactUpdate,
) -> Contact | None:
    if get_contact(conn, contact_id) is None:
        return None

    fields_set = payload.model_fields_set
    updates: dict[str, Any] = {}

    for field in CONTACT_WRITE_FIELDS:
        if field not in fields_set:
            continue
        value = getattr(payload, field)
        if value is None:
            raise ValueError(f"{field} cannot be null.")
        if field == "application_id" and not _application_exists(
            conn, str(value)
        ):
            raise LookupError("application")
        updates[field] = value

    if updates:
        updates["updated_at"] = now_iso()
        assignments = ", ".join(f'"{column}" = ?' for column in updates)
        conn.execute(
            f"UPDATE contacts SET {assignments} WHERE id = ?",
            (*updates.values(), contact_id),
        )

    return get_contact(conn, contact_id)


def delete_contact(conn: sqlite3.Connection, contact_id: str) -> bool:
    cursor = conn.execute("DELETE FROM contacts WHERE id = ?", (contact_id,))
    return cursor.rowcount > 0


def delete_offer(conn: sqlite3.Connection, offer_id: str) -> bool:
    cursor = conn.execute("DELETE FROM offers WHERE id = ?", (offer_id,))
    return cursor.rowcount > 0


def snapshot(conn: sqlite3.Connection) -> Snapshot:
    return Snapshot(
        applications=list_applications(conn),
        interviews=list_interviews(conn),
        offers=list_offers(conn),
    )


def reset_demo_data(conn: sqlite3.Connection) -> Snapshot:
    from .seed import seed_snapshot

    seed_snapshot(conn)
    return snapshot(conn)


def clear_demo_data(conn: sqlite3.Connection) -> Snapshot:
    """Remove every application, interview, attachment, contact, and offer."""
    conn.execute("DELETE FROM contacts")
    conn.execute("DELETE FROM offers")
    conn.execute("DELETE FROM interviews")
    conn.execute("DELETE FROM attachments")
    conn.execute("DELETE FROM applications")
    return snapshot(conn)
