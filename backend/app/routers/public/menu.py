
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.schemas.public_menu import PublicMenuResponse
from app.services.public_menu import (
    PublicTableNotFoundError,
    get_public_menu,
)


router = APIRouter(
    prefix="/public",
    tags=["Public Menu"],
)


@router.get(
    "/t/{public_code}",
    response_model=PublicMenuResponse,
)
def read_public_menu(
    public_code: str,
    db: Session = Depends(get_db),
):
    try:
        return get_public_menu(db, public_code)

    except PublicTableNotFoundError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc),
        )
