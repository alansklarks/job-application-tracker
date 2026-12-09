from __future__ import annotations

import sqlite3

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from ..database import get_db
from ..models import Interview, InterviewCreate, InterviewUpdate
from ..repository import (
    create_interview,
    delete_interview,
    get_interview,
    list_interviews,
    update_interview,
)

router = APIRouter(prefix="/interviews", tags=["interviews"])


@router.get("", response_model=list[Interview])
def get_interviews(
    application_id: str | None = Query(default=None, alias="applicationId"),
    db: sqlite3.Connection = Depends(get_db),
) -> list[Interview]:
    return list_interviews(db, application_id)


@router.get("/{interview_id}", response_model=Interview)
def get_interview_by_id(
    interview_id: str, db: sqlite3.Connection = Depends(get_db)
) -> Interview:
    interview = get_interview(db, interview_id)
    if interview is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="That interview no longer exists.",
        )
    return interview


@router.post("", response_model=Interview, status_code=status.HTTP_201_CREATED)
def post_interview(
    payload: InterviewCreate, db: sqlite3.Connection = Depends(get_db)
) -> Interview:
    interview = create_interview(db, payload)
    if interview is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Choose an application before scheduling an interview.",
        )
    return interview


@router.patch("/{interview_id}", response_model=Interview)
def patch_interview(
    interview_id: str,
    payload: InterviewUpdate,
    db: sqlite3.Connection = Depends(get_db),
) -> Interview:
    try:
        interview = update_interview(db, interview_id, payload)
    except LookupError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Choose an application before scheduling an interview.",
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)
        ) from exc

    if interview is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="That interview no longer exists.",
        )
    return interview


@router.delete("/{interview_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_interview(
    interview_id: str, db: sqlite3.Connection = Depends(get_db)
) -> Response:
    if not delete_interview(db, interview_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="That interview no longer exists.",
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
