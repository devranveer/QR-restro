from contextvars import ContextVar
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.restaurant import Restaurant


selected_outlet_id: ContextVar[UUID | None] = ContextVar(
    "selected_outlet_id",
    default=None,
)


def parse_outlet_id(value: str | None) -> UUID | None:
    if not value:
        return None

    try:
        return UUID(value)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid outlet id.",
        )


def resolve_restaurant_id(db: Session) -> UUID:
    """Return the outlet selected for the current admin request."""

    outlet_id = selected_outlet_id.get()

    if outlet_id is not None:
        exists = db.scalar(
            select(Restaurant.id).where(Restaurant.id == outlet_id)
        )

        if exists is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Outlet not found.",
            )

        return outlet_id

    restaurant_ids = db.scalars(
        select(Restaurant.id).limit(2)
    ).all()

    if not restaurant_ids:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Restaurant setup is incomplete or invalid.",
        )

    if len(restaurant_ids) > 1:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Multiple outlets exist. Select an outlet to continue.",
        )

    return restaurant_ids[0]
