"""Pydantic models shared by the JobTrack API.

The JSON field names mirror ``ui/src/types.ts`` (camelCase) while Python keeps
snake_case attribute names.
"""

from __future__ import annotations

from datetime import date
from enum import Enum
from typing import Annotated

from pydantic import (
    AliasChoices,
    AfterValidator,
    BaseModel,
    ConfigDict,
    Field,
    model_validator,
)


def to_camel(value: str) -> str:
    first, *rest = value.split("_")
    return first + "".join(word.capitalize() for word in rest)


class CamelModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        extra="ignore",
    )


class ApplicationStatus(str, Enum):
    wishlist = "wishlist"
    applied = "applied"
    interviewing = "interviewing"
    offer = "offer"
    rejected = "rejected"
    withdrawn = "withdrawn"


class WorkMode(str, Enum):
    remote = "remote"
    hybrid = "hybrid"
    onsite = "onsite"


class InterviewType(str, Enum):
    phone = "phone"
    video = "video"
    technical = "technical"
    panel = "panel"
    onsite = "onsite"


class InterviewStatus(str, Enum):
    scheduled = "scheduled"
    completed = "completed"
    cancelled = "cancelled"


class AttachmentKind(str, Enum):
    pdf = "pdf"
    email = "email"


class OfferStatus(str, Enum):
    pending = "pending"
    negotiating = "negotiating"
    accepted = "accepted"
    declined = "declined"
    expired = "expired"


MAX_PDF_BYTES = int(1.5 * 1024 * 1024)
_DATE_PATTERN = r"^\d{4}-\d{2}-\d{2}$"
_TIME_PATTERN = r"^$|^([01]\d|2[0-3]):[0-5]\d$"


def _validate_iso_date(value: str) -> str:
    try:
        date.fromisoformat(value)
    except ValueError as exc:
        raise ValueError("Use a valid date in YYYY-MM-DD format.") from exc
    return value


DateString = Annotated[str, Field(pattern=_DATE_PATTERN), AfterValidator(_validate_iso_date)]
TimeString = Annotated[str, Field(pattern=_TIME_PATTERN)]


class Attachment(CamelModel):
    id: str = Field(min_length=1)
    kind: AttachmentKind
    name: str = Field(min_length=1)
    size: int = Field(ge=0)
    content: str
    subject: str | None = None
    from_: str | None = Field(default=None, alias="from")
    added_at: str = Field(min_length=1)

    @model_validator(mode="after")
    def validate_pdf(self) -> "Attachment":
        if self.kind is AttachmentKind.pdf:
            if self.size > MAX_PDF_BYTES:
                raise ValueError("PDFs must be 1.5 MB or smaller.")
            if not self.content.startswith("data:"):
                raise ValueError("PDF attachments must be data URLs.")
        return self


class ApplicationBase(CamelModel):
    company: str = Field(min_length=1, max_length=200)
    role: str = Field(min_length=1, max_length=200)
    status: ApplicationStatus = ApplicationStatus.applied
    applied_date: DateString
    location: str = ""
    work_mode: WorkMode = WorkMode.remote
    salary: str = ""
    url: str = ""
    source: str = ""
    contact_name: str = ""
    contact_email: str = ""
    notes: str = ""
    attachments: list[Attachment] = Field(default_factory=list)


class ApplicationCreate(ApplicationBase):
    pass


class ApplicationUpdate(CamelModel):
    company: str | None = Field(default=None, min_length=1, max_length=200)
    role: str | None = Field(default=None, min_length=1, max_length=200)
    status: ApplicationStatus | None = None
    applied_date: DateString | None = None
    location: str | None = None
    work_mode: WorkMode | None = None
    salary: str | None = None
    url: str | None = None
    source: str | None = None
    contact_name: str | None = None
    contact_email: str | None = None
    notes: str | None = None
    attachments: list[Attachment] | None = None


class Application(ApplicationBase):
    id: str
    created_at: str
    updated_at: str


class InterviewBase(CamelModel):
    application_id: str = Field(min_length=1)
    date: DateString
    time: TimeString = ""
    type: InterviewType = InterviewType.video
    status: InterviewStatus = InterviewStatus.scheduled
    notes: str = ""


class InterviewCreate(InterviewBase):
    pass


class InterviewUpdate(CamelModel):
    application_id: str | None = Field(default=None, min_length=1)
    date: DateString | None = None
    time: TimeString | None = None
    type: InterviewType | None = None
    status: InterviewStatus | None = None
    notes: str | None = None


class Interview(InterviewBase):
    id: str
    created_at: str


class ContactBase(CamelModel):
    application_id: str = Field(min_length=1)
    name: str = Field(
        min_length=1,
        max_length=120,
        validation_alias=AliasChoices("name", "contactName", "contact_name"),
        serialization_alias="name",
    )
    role: str = Field(
        default="",
        max_length=120,
        validation_alias=AliasChoices("role", "title", "position", "type"),
        serialization_alias="role",
    )
    email: str = Field(
        default="",
        max_length=254,
        validation_alias=AliasChoices("email", "contactEmail", "contact_email"),
        serialization_alias="email",
    )
    phone: str = Field(default="", max_length=60)
    company: str = Field(default="", max_length=200)
    notes: str = Field(default="", max_length=4000)
    phone: str = Field(default="", max_length=60)
    company: str = Field(default="", max_length=200)
    notes: str = Field(default="", max_length=4000)


class ContactCreate(ContactBase):
    pass


class ContactUpdate(CamelModel):
    application_id: str | None = Field(default=None, min_length=1)
    name: str | None = Field(
        default=None,
        min_length=1,
        max_length=120,
        validation_alias=AliasChoices("name", "contactName", "contact_name"),
        serialization_alias="name",
    )
    role: str | None = Field(
        default=None,
        max_length=120,
        validation_alias=AliasChoices("role", "title", "position", "type"),
        serialization_alias="role",
    )
    email: str | None = Field(
        default=None,
        max_length=254,
        validation_alias=AliasChoices("email", "contactEmail", "contact_email"),
        serialization_alias="email",
    )
    phone: str | None = Field(default=None, max_length=60)
    company: str | None = Field(default=None, max_length=200)
    notes: str | None = Field(default=None, max_length=4000)


class Contact(ContactBase):
    id: str
    created_at: str
    updated_at: str


class OfferBase(CamelModel):
    application_id: str = Field(min_length=1)
    status: OfferStatus = OfferStatus.pending
    base_salary: str = ""
    bonus: str = ""
    equity: str = ""
    received_date: DateString
    deadline: DateString | None = None
    notes: str = ""


class OfferCreate(OfferBase):
    pass


class OfferUpdate(CamelModel):
    application_id: str | None = Field(default=None, min_length=1)
    status: OfferStatus | None = None
    base_salary: str | None = None
    bonus: str | None = None
    equity: str | None = None
    received_date: DateString | None = None
    deadline: DateString | None = None
    notes: str | None = None


class Offer(OfferBase):
    id: str
    created_at: str
    updated_at: str


class Snapshot(CamelModel):
    applications: list[Application]
    interviews: list[Interview]
    offers: list[Offer] = Field(default_factory=list)
