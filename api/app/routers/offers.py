from __future__ import annotations

import sqlite3

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from ..database import get_db
from ..models import Offer, OfferCreate, OfferStatus, OfferUpdate
from ..repository import (
    create_offer,
    delete_offer,
    get_offer,
    list_offers,
    update_offer,
)

router = APIRouter(prefix="/offers", tags=["offers"])

APPLICATION_REQUIRED = "Choose an application before recording an offer."
OFFER_EXISTS = "That application already has an offer."


@router.get("", response_model=list[Offer])
def get_offers(
    application_id: str | None = Query(default=None, alias="applicationId"),
    offer_status: OfferStatus | None = Query(default=None, alias="status"),
    db: sqlite3.Connection = Depends(get_db),
) -> list[Offer]:
    return list_offers(
        db,
        application_id,
        offer_status.value if offer_status else None,
    )


@router.get("/{offer_id}", response_model=Offer)
def get_offer_by_id(
    offer_id: str, db: sqlite3.Connection = Depends(get_db)
) -> Offer:
    offer = get_offer(db, offer_id)
    if offer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="That offer no longer exists.",
        )
    return offer


@router.post("", response_model=Offer, status_code=status.HTTP_201_CREATED)
def post_offer(
    payload: OfferCreate, db: sqlite3.Connection = Depends(get_db)
) -> Offer:
    try:
        offer = create_offer(db, payload)
    except sqlite3.IntegrityError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=OFFER_EXISTS,
        ) from exc

    if offer is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=APPLICATION_REQUIRED,
        )
    return offer


@router.patch("/{offer_id}", response_model=Offer)
def patch_offer(
    offer_id: str,
    payload: OfferUpdate,
    db: sqlite3.Connection = Depends(get_db),
) -> Offer:
    try:
        offer = update_offer(db, offer_id, payload)
    except LookupError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=APPLICATION_REQUIRED,
        ) from exc
    except sqlite3.IntegrityError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=OFFER_EXISTS,
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)
        ) from exc

    if offer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="That offer no longer exists.",
        )
    return offer


@router.delete("/{offer_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_offer(
    offer_id: str, db: sqlite3.Connection = Depends(get_db)
) -> Response:
    if not delete_offer(db, offer_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="That offer no longer exists.",
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
