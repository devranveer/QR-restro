from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.auth import get_current_admin
from app.core.outlet import resolve_restaurant_id
from app.database.connection import get_db
from app.models.restaurant import Restaurant
from app.schemas.restaurant import RestaurantResponse, RestaurantUpdate
from app.services.restaurant import (
    RestaurantNotFoundError,
    get_restaurant,
    update_restaurant,
)


router = APIRouter(
    prefix="/admin/restaurant",
    tags=["Admin - Restaurant Settings"],
    dependencies=[Depends(get_current_admin)],
)


def get_restaurant_id(db: Session) -> UUID:
    return resolve_restaurant_id(db)


@router.get(
    "",
    response_model=RestaurantResponse,
)
def read_restaurant_settings(
    db: Session = Depends(get_db),
):
    restaurant_id = get_restaurant_id(db)

    try:
        return get_restaurant(db, restaurant_id)

    except RestaurantNotFoundError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error),
        )


@router.patch(
    "",
    response_model=RestaurantResponse,
)
def edit_restaurant_settings(
    data: RestaurantUpdate,
    db: Session = Depends(get_db),
):
    restaurant_id = get_restaurant_id(db)

    try:
        restaurant = update_restaurant(db, restaurant_id, data)
        db.commit()
        db.refresh(restaurant)
        return restaurant

    except RestaurantNotFoundError as error:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error),
        )

    except Exception:
        db.rollback()
        raise
