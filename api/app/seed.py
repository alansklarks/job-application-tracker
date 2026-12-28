"""Demo data mirroring ``ui/src/lib/seed.ts``.

The API seeds a brand-new database (and the reset endpoint) with the same
example applications, interviews, and offers the UI used in local demo mode.
"""

from __future__ import annotations

import sqlite3
from datetime import datetime, timedelta, timezone
from typing import Any

APPLICATION_COLUMNS = (
    "id",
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
    "created_at",
    "updated_at",
)

INTERVIEW_COLUMNS = (
    "id",
    "application_id",
    "date",
    "time",
    "type",
    "status",
    "notes",
    "created_at",
)

CONTACT_COLUMNS = (
    "id",
    "application_id",
    "name",
    "role",
    "email",
    "phone",
    "company",
    "notes",
    "created_at",
    "updated_at",
)

OFFER_COLUMNS = (
    "id",
    "application_id",
    "status",
    "base_salary",
    "bonus",
    "equity",
    "received_date",
    "deadline",
    "notes",
    "created_at",
    "updated_at",
)

ATTACHMENT_COLUMNS = (
    "id",
    "application_id",
    "kind",
    "name",
    "size",
    "content",
    "subject",
    "from",
    "added_at",
)


def _iso_z(value: datetime) -> str:
    return (
        value.astimezone(timezone.utc)
        .isoformat(timespec="milliseconds")
        .replace("+00:00", "Z")
    )


def shift_iso_date(days: int) -> str:
    return (datetime.now().astimezone() + timedelta(days=days)).date().isoformat()


def shift_iso_stamp(days: int, hour: int = 10) -> str:
    value = (datetime.now().astimezone() + timedelta(days=days)).replace(
        hour=hour, minute=0, second=0, microsecond=0
    )
    return _iso_z(value)


def now_iso() -> str:
    return _iso_z(datetime.now(timezone.utc))


def _email_attachment(
    attachment_id: str,
    subject: str,
    sender: str,
    body: str,
    days_ago: int,
) -> dict[str, Any]:
    return {
        "id": attachment_id,
        "kind": "email",
        "name": subject,
        "size": len(body.encode("utf-8")),
        "content": body,
        "subject": subject,
        "from": sender,
        "added_at": shift_iso_stamp(days_ago, 9),
    }


def demo_applications() -> list[dict[str, Any]]:
    return [
        {
            "id": "app-northwind",
            "company": "Northwind Labs",
            "role": "Senior Frontend Engineer",
            "status": "interviewing",
            "applied_date": shift_iso_date(-12),
            "location": "Remote — United States",
            "work_mode": "remote",
            "salary": "$150k – $180k",
            "url": "https://jobs.example.com/northwind/senior-frontend",
            "source": "LinkedIn",
            "contact_name": "Dana Whitfield",
            "contact_email": "dana.whitfield@example.com",
            "notes": (
                "Design-system heavy role. Recruiter mentioned a take-home "
                "instead of a live coding exercise for the final round."
            ),
            "attachments": [
                _email_attachment(
                    "att-northwind-email",
                    "Interview availability — Senior Frontend Engineer",
                    "dana.whitfield@example.com",
                    "Hi Alex,\n\nThanks for applying to Northwind Labs. The team "
                    "enjoyed your portfolio and would like to move forward with a "
                    "technical conversation and a panel interview.\n\nCould you "
                    "share a few windows that work for you next week? We can be "
                    "flexible around your current role.\n\nBest,\nDana Whitfield\n"
                    "Technical Recruiter, Northwind Labs",
                    6,
                )
            ],
            "created_at": shift_iso_stamp(-14, 9),
            "updated_at": shift_iso_stamp(-1, 16),
        },
        {
            "id": "app-lumina",
            "company": "Lumina Health",
            "role": "Product Designer",
            "status": "applied",
            "applied_date": shift_iso_date(-20),
            "location": "Austin, TX",
            "work_mode": "hybrid",
            "salary": "$130k – $155k",
            "url": "https://jobs.example.com/lumina/product-designer",
            "source": "Referral",
            "contact_name": "Priya Raman",
            "contact_email": "priya.raman@example.com",
            "notes": (
                "Referred by Priya from the design community meetup. Follow up "
                "if there is no response by Friday."
            ),
            "attachments": [],
            "created_at": shift_iso_stamp(-20, 11),
            "updated_at": shift_iso_stamp(-20, 11),
        },
        {
            "id": "app-vertex",
            "company": "Vertex Robotics",
            "role": "Full Stack Developer",
            "status": "rejected",
            "applied_date": shift_iso_date(-31),
            "location": "Boston, MA",
            "work_mode": "onsite",
            "salary": "$145k – $165k",
            "url": "https://jobs.example.com/vertex/full-stack",
            "source": "Company site",
            "contact_name": "",
            "contact_email": "",
            "notes": (
                "Rejection after the technical round. Feedback: strong React "
                "skills, want more depth in distributed systems. Worth "
                "re-applying in six months."
            ),
            "attachments": [],
            "created_at": shift_iso_stamp(-31, 8),
            "updated_at": shift_iso_stamp(-7, 14),
        },
        {
            "id": "app-cobalt",
            "company": "Cobalt Studio",
            "role": "UI Engineer",
            "status": "offer",
            "applied_date": shift_iso_date(-26),
            "location": "Remote — Europe",
            "work_mode": "remote",
            "salary": "€95k – €115k",
            "url": "https://jobs.example.com/cobalt/ui-engineer",
            "source": "Recruiter",
            "contact_name": "Marco Bell",
            "contact_email": "marco.bell@example.com",
            "notes": (
                "Offer received — base plus a small equity package. Reviewing "
                "the details and planning to negotiate the start date."
            ),
            "attachments": [
                _email_attachment(
                    "att-cobalt-email",
                    "Your offer from Cobalt Studio",
                    "marco.bell@example.com",
                    "Hi Alex,\n\nWe are delighted to extend an offer for the UI "
                    "Engineer role at Cobalt Studio.\n\nAttached you will find the "
                    "formal offer letter. We would love to hear back by the end of "
                    "next week. Happy to jump on a call if anything needs "
                    "clarification.\n\nWarmly,\nMarco Bell",
                    3,
                )
            ],
            "created_at": shift_iso_stamp(-26, 13),
            "updated_at": shift_iso_stamp(-3, 10),
        },
        {
            "id": "app-meridian",
            "company": "Meridian Bank",
            "role": "Software Engineer II",
            "status": "withdrawn",
            "applied_date": shift_iso_date(-45),
            "location": "New York, NY",
            "work_mode": "hybrid",
            "salary": "$160k – $185k",
            "url": "https://jobs.example.com/meridian/swe-ii",
            "source": "Indeed",
            "contact_name": "",
            "contact_email": "",
            "notes": (
                "Withdrew after learning the role would be primarily "
                "maintenance work on an internal platform."
            ),
            "attachments": [],
            "created_at": shift_iso_stamp(-45, 12),
            "updated_at": shift_iso_stamp(-18, 15),
        },
        {
            "id": "app-alba",
            "company": "Alba Analytics",
            "role": "Data Engineer",
            "status": "wishlist",
            "applied_date": shift_iso_date(-1),
            "location": "Remote — Global",
            "work_mode": "remote",
            "salary": "$135k – $160k",
            "url": "https://jobs.example.com/alba/data-engineer",
            "source": "LinkedIn",
            "contact_name": "",
            "contact_email": "",
            "notes": (
                "Interesting dbt + ClickHouse stack. Need to tailor the resume "
                "before applying."
            ),
            "attachments": [],
            "created_at": shift_iso_stamp(-1, 18),
            "updated_at": shift_iso_stamp(-1, 18),
        },
        {
            "id": "app-pinecrest",
            "company": "Pinecrest AI",
            "role": "Frontend Engineer",
            "status": "interviewing",
            "applied_date": shift_iso_date(-3),
            "location": "Remote — United States",
            "work_mode": "remote",
            "salary": "$140k – $170k",
            "url": "https://jobs.example.com/pinecrest/frontend",
            "source": "Referral",
            "contact_name": "Jonah Lee",
            "contact_email": "jonah.lee@example.com",
            "notes": (
                "Fast process so far. Recruiter screen went well; next step is "
                "a 90-minute technical interview."
            ),
            "attachments": [],
            "created_at": shift_iso_stamp(-3, 9),
            "updated_at": shift_iso_stamp(-1, 11),
        },
        {
            "id": "app-juniper",
            "company": "Juniper Games",
            "role": "React Developer",
            "status": "applied",
            "applied_date": shift_iso_date(-6),
            "location": "Los Angeles, CA",
            "work_mode": "onsite",
            "salary": "$125k – $145k",
            "url": "https://jobs.example.com/juniper/react-developer",
            "source": "Company site",
            "contact_name": "",
            "contact_email": "",
            "notes": (
                "Applied through the careers page. Phone screen is on the "
                "calendar."
            ),
            "attachments": [],
            "created_at": shift_iso_stamp(-6, 10),
            "updated_at": shift_iso_stamp(-2, 17),
        },
        {
            "id": "app-halcyon",
            "company": "Halcyon Space",
            "role": "Design Systems Engineer",
            "status": "rejected",
            "applied_date": shift_iso_date(-17),
            "location": "Seattle, WA",
            "work_mode": "hybrid",
            "salary": "$155k – $175k",
            "url": "https://jobs.example.com/halcyon/design-systems",
            "source": "LinkedIn",
            "contact_name": "",
            "contact_email": "",
            "notes": (
                "Role was paused after the first interview. The recruiter said "
                "they would keep the profile on file."
            ),
            "attachments": [],
            "created_at": shift_iso_stamp(-17, 9),
            "updated_at": shift_iso_stamp(-9, 13),
        },
        {
            "id": "app-kestrel",
            "company": "Kestrel Cloud",
            "role": "Backend Engineer",
            "status": "applied",
            "applied_date": shift_iso_date(-4),
            "location": "Remote — Canada",
            "work_mode": "remote",
            "salary": "CA$130k – CA$155k",
            "url": "https://jobs.example.com/kestrel/backend",
            "source": "Job board",
            "contact_name": "",
            "contact_email": "",
            "notes": (
                "Go + Kubernetes platform team. Good fit for the infrastructure "
                "work I want to do next."
            ),
            "attachments": [],
            "created_at": shift_iso_stamp(-4, 14),
            "updated_at": shift_iso_stamp(-4, 14),
        },
    ]


def demo_interviews() -> list[dict[str, Any]]:
    return [
        {
            "id": "int-northwind-tech",
            "application_id": "app-northwind",
            "date": shift_iso_date(-5),
            "time": "11:00",
            "type": "technical",
            "status": "completed",
            "notes": "Live coding exercise and a frontend architecture discussion.",
            "created_at": shift_iso_stamp(-8, 9),
        },
        {
            "id": "int-northwind-onsite",
            "application_id": "app-northwind",
            "date": shift_iso_date(3),
            "time": "10:00",
            "type": "onsite",
            "status": "scheduled",
            "notes": (
                "Half-day onsite: product sense, design system deep dive, and "
                "team lunch."
            ),
            "created_at": shift_iso_stamp(-1, 16),
        },
        {
            "id": "int-northwind-panel",
            "application_id": "app-northwind",
            "date": shift_iso_date(8),
            "time": "14:30",
            "type": "panel",
            "status": "scheduled",
            "notes": "Final panel with the engineering director and design lead.",
            "created_at": shift_iso_stamp(-1, 16),
        },
        {
            "id": "int-cobalt-final",
            "application_id": "app-cobalt",
            "date": shift_iso_date(2),
            "time": "16:00",
            "type": "video",
            "status": "scheduled",
            "notes": "Offer discussion with the studio founder.",
            "created_at": shift_iso_stamp(-3, 10),
        },
        {
            "id": "int-pinecrest-screen",
            "application_id": "app-pinecrest",
            "date": shift_iso_date(-1),
            "time": "09:30",
            "type": "phone",
            "status": "completed",
            "notes": "Recruiter screen — team size, remote setup, and compensation range.",
            "created_at": shift_iso_stamp(-2, 9),
        },
        {
            "id": "int-pinecrest-tech",
            "application_id": "app-pinecrest",
            "date": shift_iso_date(4),
            "time": "13:00",
            "type": "technical",
            "status": "scheduled",
            "notes": "90-minute pairing exercise in React + TypeScript.",
            "created_at": shift_iso_stamp(-1, 11),
        },
        {
            "id": "int-juniper-phone",
            "application_id": "app-juniper",
            "date": shift_iso_date(6),
            "time": "15:30",
            "type": "phone",
            "status": "scheduled",
            "notes": "Intro call with the hiring manager.",
            "created_at": shift_iso_stamp(-2, 17),
        },
        {
            "id": "int-vertex-tech",
            "application_id": "app-vertex",
            "date": shift_iso_date(-10),
            "time": "11:30",
            "type": "technical",
            "status": "completed",
            "notes": "System design round. Rejected the following week.",
            "created_at": shift_iso_stamp(-14, 9),
        },
    ]


def demo_offers() -> list[dict[str, Any]]:
    return [
        {
            "id": "off-cobalt",
            "application_id": "app-cobalt",
            "status": "pending",
            "base_salary": "€105,000",
            "bonus": "8% annual target",
            "equity": "0.10% options",
            "received_date": shift_iso_date(-3),
            "deadline": shift_iso_date(4),
            "notes": (
                "Verbal offer received. Reviewing the written letter and "
                "planning to negotiate the start date."
            ),
            "created_at": shift_iso_stamp(-3, 10),
            "updated_at": shift_iso_stamp(-3, 10),
        },
    ]


def demo_contacts() -> list[dict[str, Any]]:
    return [
        {
            "id": "ctc-northwind-dana",
            "application_id": "app-northwind",
            "name": "Dana Whitfield",
            "role": "Technical Recruiter",
            "email": "dana.whitfield@example.com",
            "phone": "",
            "company": "Northwind Labs",
            "notes": "Initial recruiter contact for the Senior Frontend Engineer role.",
            "created_at": shift_iso_stamp(-14, 10),
            "updated_at": shift_iso_stamp(-1, 16),
        },
        {
            "id": "ctc-lumina-priya",
            "application_id": "app-lumina",
            "name": "Priya Raman",
            "role": "Hiring Manager",
            "email": "priya.raman@example.com",
            "phone": "",
            "company": "Lumina Health",
            "notes": "Referral contact who introduced the Product Designer role.",
            "created_at": shift_iso_stamp(-20, 12),
            "updated_at": shift_iso_stamp(-20, 11),
        },
        {
            "id": "ctc-cobalt-marco",
            "application_id": "app-cobalt",
            "name": "Marco Bell",
            "role": "Recruiter",
            "email": "marco.bell@example.com",
            "phone": "",
            "company": "Cobalt Studio",
            "notes": "Recruiter who sent the offer and is coordinating next steps.",
            "created_at": shift_iso_stamp(-26, 14),
            "updated_at": shift_iso_stamp(-3, 10),
        },
        {
            "id": "ctc-pinecrest-jonah",
            "application_id": "app-pinecrest",
            "name": "Jonah Lee",
            "role": "Recruiter",
            "email": "jonah.lee@example.com",
            "phone": "",
            "company": "Pinecrest AI",
            "notes": "Recruiter for the frontend role; coordinate interview scheduling.",
            "created_at": shift_iso_stamp(-3, 10),
            "updated_at": shift_iso_stamp(-1, 11),
        },
    ]


def _placeholders(columns: tuple[str, ...]) -> str:
    return ", ".join("?" for _ in columns)


def _insert_application(conn: sqlite3.Connection, application: dict[str, Any]) -> None:
    columns = ", ".join(f'"{column}"' for column in APPLICATION_COLUMNS)
    values = tuple(application[column] for column in APPLICATION_COLUMNS)
    conn.execute(
        f"INSERT INTO applications ({columns}) VALUES ({_placeholders(APPLICATION_COLUMNS)})",
        values,
    )

    for attachment in application.get("attachments", []):
        attachment_columns = ", ".join(
            f'"{column}"' for column in ATTACHMENT_COLUMNS
        )
        conn.execute(
            f"INSERT INTO attachments ({attachment_columns}) "
            f"VALUES ({_placeholders(ATTACHMENT_COLUMNS)})",
            (attachment["id"], application["id"], *(
                attachment[column] for column in ATTACHMENT_COLUMNS[2:]
            )),
        )


def seed_snapshot(conn: sqlite3.Connection) -> None:
    """Replace all current data with the demo snapshot."""
    conn.execute("DELETE FROM contacts")
    conn.execute("DELETE FROM offers")
    conn.execute("DELETE FROM interviews")
    conn.execute("DELETE FROM attachments")
    conn.execute("DELETE FROM applications")

    for application in demo_applications():
        _insert_application(conn, application)

    contact_columns = ", ".join(f'"{column}"' for column in CONTACT_COLUMNS)
    conn.executemany(
        f"INSERT INTO contacts ({contact_columns}) "
        f"VALUES ({_placeholders(CONTACT_COLUMNS)})",
        [
            tuple(contact[column] for column in CONTACT_COLUMNS)
            for contact in demo_contacts()
        ],
    )

    interview_columns = ", ".join(f'"{column}"' for column in INTERVIEW_COLUMNS)
    conn.executemany(
        f"INSERT INTO interviews ({interview_columns}) "
        f"VALUES ({_placeholders(INTERVIEW_COLUMNS)})",
        [
            tuple(interview[column] for column in INTERVIEW_COLUMNS)
            for interview in demo_interviews()
        ],
    )

    offer_columns = ", ".join(f'"{column}"' for column in OFFER_COLUMNS)
    conn.executemany(
        f"INSERT INTO offers ({offer_columns}) "
        f"VALUES ({_placeholders(OFFER_COLUMNS)})",
        [
            tuple(offer[column] for column in OFFER_COLUMNS)
            for offer in demo_offers()
        ],
    )
