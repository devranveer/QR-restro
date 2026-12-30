from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.restaurant import Restaurant
from app.schemas.restaurant import RestaurantUpdate


class RestaurantNotFoundError(Exception):
    """Raised when no restaurant exists for the given id."""


def get_restaurant(
    db: Session,
    restaurant_id: UUID,
) -> Restaurant:
    restaurant = db.scalar(
        select(Restaurant).where(Restaurant.id == restaurant_id)
    )

    if restaurant is None:
        raise RestaurantNotFoundError("Restaurant not found.")

    return restaurant


def update_restaurant(
    db: Session,
    restaurant_id: UUID,
    data: RestaurantUpdate,
) -> Restaurant:
    restaurant = get_restaurant(db, restaurant_id)

    updates = data.model_dump(exclude_unset=True)

    for field, value in updates.items():
        setattr(restaurant, field, value)

    db.flush()

    return restaurant
