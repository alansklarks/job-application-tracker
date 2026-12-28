from __future__ import annotations

import sqlite3

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from ..database import get_db
from ..models import Contact, ContactCreate, ContactUpdate
from ..repository import (
    create_contact,
    delete_contact,
    get_contact,
    list_contacts,
    update_contact,
)

router = APIRouter(prefix="/contacts", tags=["contacts"])

APPLICATION_REQUIRED = "Choose an application before adding a contact."


@router.get("", response_model=list[Contact])
def get_contacts(
    application_id: str | None = Query(default=None, alias="applicationId"),
    db: sqlite3.Connection = Depends(get_db),
) -> list[Contact]:
    return list_contacts(db, application_id)


@router.get("/{contact_id}", response_model=Contact)
def get_contact_by_id(
    contact_id: str, db: sqlite3.Connection = Depends(get_db)
) -> Contact:
    contact = get_contact(db, contact_id)
    if contact is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="That contact no longer exists.",
        )
    return contact


@router.post("", response_model=Contact, status_code=status.HTTP_201_CREATED)
def post_contact(
    payload: ContactCreate, db: sqlite3.Connection = Depends(get_db)
) -> Contact:
    contact = create_contact(db, payload)
    if contact is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=APPLICATION_REQUIRED,
        )
    return contact


@router.patch("/{contact_id}", response_model=Contact)
def patch_contact(
    contact_id: str,
    payload: ContactUpdate,
    db: sqlite3.Connection = Depends(get_db),
) -> Contact:
    try:
        contact = update_contact(db, contact_id, payload)
    except LookupError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="That application no longer exists.",
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)
        ) from exc

    if contact is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="That contact no longer exists.",
        )
    return contact


@router.delete("/{contact_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_contact(
    contact_id: str, db: sqlite3.Connection = Depends(get_db)
) -> Response:
    if not delete_contact(db, contact_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="That contact no longer exists.",
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)