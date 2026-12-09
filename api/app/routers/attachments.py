from __future__ import annotations

import sqlite3

from fastapi import APIRouter, Depends, HTTPException, Response, status

from ..database import get_db
from ..repository import delete_attachment

router = APIRouter(prefix="/attachments", tags=["attachments"])


@router.delete("/{attachment_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_attachment(
    attachment_id: str, db: sqlite3.Connection = Depends(get_db)
) -> Response:
    if not delete_attachment(db, attachment_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="That attachment no longer exists.",
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
