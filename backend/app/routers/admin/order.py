
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.auth import get_current_admin
from app.database.connection import get_db
from app.models.restaurant import Restaurant
from app.schemas.order import OrderResponse, OrderStatusUpdate
from app.services.order import (
    OrderNotFoundError,
    list_orders,
    update_order_status,
)


router = APIRouter(
    prefix="/admin/orders",
    tags=["Admin - Orders"],
    dependencies=[Depends(get_current_admin)],
)


def get_restaurant_id(db: Session) -> UUID:
    restaurant_ids = db.scalars(
        select(Restaurant.id).limit(2)
    ).all()

    if len(restaurant_ids) != 1:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Restaurant setup is incomplete or invalid.",
        )

    return restaurant_ids[0]


@router.get(
    "",
    response_model=list[OrderResponse],
)
def get_orders(
    db: Session = Depends(get_db),
):
    restaurant_id = get_restaurant_id(db)
    return list_orders(db, restaurant_id)


@router.patch(
    "/{order_id}/status",
    response_model=OrderResponse,
)
def change_order_status(
    order_id: UUID,
    data: OrderStatusUpdate,
    db: Session = Depends(get_db),
):
    restaurant_id = get_restaurant_id(db)

    try:
        update_order_status(
            db,
            restaurant_id,
            order_id,
            data.status,
        )

        db.commit()

        updated_orders = list_orders(db, restaurant_id)

        for order in updated_orders:
            if order["id"] == order_id:
                return order

        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found.",
        )

    except OrderNotFoundError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found.",
        )

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Could not update order status.",
        )
