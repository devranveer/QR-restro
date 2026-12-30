from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.order import Order
from app.models.restaurant import Restaurant
from app.models.table import RestaurantTable
from app.schemas.outlet import OutletCreate
from app.schemas.restaurant import RestaurantUpdate


class OutletNotFoundError(Exception):
    """Raised when an outlet cannot be found."""


def _serialize(outlet: Restaurant) -> dict:
    return {
        "id": outlet.id,
        "name": outlet.name,
        "address": outlet.address,
        "gstin": outlet.gstin,
        "gst_percentage": outlet.gst_percentage,
        "is_active": outlet.is_active,
        "created_at": outlet.created_at,
        "updated_at": outlet.updated_at,
    }


def list_outlets(db: Session) -> list[dict]:
    outlets = db.scalars(
        select(Restaurant).order_by(Restaurant.created_at, Restaurant.name)
    ).all()

    table_counts = dict(
        db.execute(
            select(
                RestaurantTable.restaurant_id,
                func.count(RestaurantTable.id),
            ).group_by(RestaurantTable.restaurant_id)
        ).all()
    )

    order_counts = dict(
        db.execute(
            select(
                Order.restaurant_id,
                func.count(Order.id),
            ).group_by(Order.restaurant_id)
        ).all()
    )

    return [
        {
            **_serialize(outlet),
            "table_count": table_counts.get(outlet.id, 0),
            "order_count": order_counts.get(outlet.id, 0),
        }
        for outlet in outlets
    ]


def create_outlet(db: Session, data: OutletCreate) -> Restaurant:
    outlet = Restaurant(
        name=data.name,
        address=data.address,
        gstin=data.gstin,
        gst_percentage=data.gst_percentage,
        is_active=data.is_active,
    )

    db.add(outlet)
    db.flush()

    return outlet


def get_outlet(db: Session, outlet_id: UUID) -> Restaurant:
    outlet = db.scalar(
        select(Restaurant).where(Restaurant.id == outlet_id)
    )

    if outlet is None:
        raise OutletNotFoundError("Outlet not found.")

    return outlet


def update_outlet(
    db: Session,
    outlet_id: UUID,
    data: RestaurantUpdate,
) -> Restaurant:
    outlet = get_outlet(db, outlet_id)

    updates = data.model_dump(exclude_unset=True)

    for field, value in updates.items():
        setattr(outlet, field, value)

    db.flush()

    return outlet


def outlet_summary(db: Session, outlet: Restaurant) -> dict:
    table_count = db.scalar(
        select(func.count(RestaurantTable.id)).where(
            RestaurantTable.restaurant_id == outlet.id
        )
    )
    order_count = db.scalar(
        select(func.count(Order.id)).where(
            Order.restaurant_id == outlet.id
        )
    )

    return {
        **_serialize(outlet),
        "table_count": int(table_count or 0),
        "order_count": int(order_count or 0),
    }
