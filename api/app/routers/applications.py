from __future__ import annotations

import base64
import sqlite3

from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status

from ..database import get_db
from ..models import (
    MAX_PDF_BYTES,
    Application,
    ApplicationCreate,
    ApplicationUpdate,
    Attachment,
    AttachmentKind,
)
from ..repository import (
    add_attachment,
    create_application,
    delete_application,
    get_application,
    list_applications,
    new_id,
    now_iso,
    update_application,
)

router = APIRouter(prefix="/applications", tags=["applications"])


@router.get("", response_model=list[Application])
def get_applications(db: sqlite3.Connection = Depends(get_db)) -> list[Application]:
    return list_applications(db)


@router.get("/{application_id}", response_model=Application)
def get_application_by_id(
    application_id: str, db: sqlite3.Connection = Depends(get_db)
) -> Application:
    application = get_application(db, application_id)
    if application is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="That application no longer exists.",
        )
    return application


@router.post("", response_model=Application, status_code=status.HTTP_201_CREATED)
def post_application(
    payload: ApplicationCreate, db: sqlite3.Connection = Depends(get_db)
) -> Application:
    return create_application(db, payload)


@router.patch("/{application_id}", response_model=Application)
def patch_application(
    application_id: str,
    payload: ApplicationUpdate,
    db: sqlite3.Connection = Depends(get_db),
) -> Application:
    try:
        application = update_application(db, application_id, payload)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)
        ) from exc

    if application is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="That application no longer exists.",
        )
    return application


@router.delete("/{application_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_application(
    application_id: str, db: sqlite3.Connection = Depends(get_db)
) -> Response:
    if not delete_application(db, application_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="That application no longer exists.",
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/{application_id}/attachments",
    response_model=Attachment,
    status_code=status.HTTP_201_CREATED,
)
async def upload_attachment(
    application_id: str,
    file: UploadFile = File(...),
    db: sqlite3.Connection = Depends(get_db),
) -> Attachment:
    """Multipart PDF upload kept for the documented API contract.

    Local SQLite stores the PDF as a base64 data URL, so the UI can display it
    with the same code path it used in demo mode.
    """
    filename = file.filename or "job-description.pdf"
    is_pdf = file.content_type == "application/pdf" or filename.lower().endswith(
        ".pdf"
    )
    if not is_pdf:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF files can be attached.",
        )

    data = await file.read(MAX_PDF_BYTES + 1)
    if len(data) > MAX_PDF_BYTES:
        raise HTTPException(
            status_code=413,
            detail="PDFs must be 1.5 MB or smaller.",
        )

    encoded = base64.b64encode(data).decode("ascii")
    attachment = Attachment(
        id=new_id("att"),
        kind=AttachmentKind.pdf,
        name=filename,
        size=len(data),
        content=f"data:application/pdf;base64,{encoded}",
        added_at=now_iso(),
    )

    created = add_attachment(db, application_id, attachment)
    if created is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="That application no longer exists.",
        )
    return created
