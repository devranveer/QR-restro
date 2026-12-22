
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.table import RestaurantTable


class OrderNotFoundError(Exception):
    pass


def list_orders(
    db: Session,
    restaurant_id: UUID,
) -> list[dict]:
    results = db.execute(
        select(Order, RestaurantTable.table_name)
        .join(
            RestaurantTable,
            Order.table_id == RestaurantTable.id,
        )
        .where(Order.restaurant_id == restaurant_id)
        .order_by(Order.created_at.desc())
    ).all()

    if not results:
        return []

    order_ids = [order.id for order, _ in results]

    items = db.scalars(
        select(OrderItem)
        .where(OrderItem.order_id.in_(order_ids))
        .order_by(OrderItem.id)
    ).all()

    items_by_order = {}

    for item in items:
        items_by_order.setdefault(item.order_id, []).append(item)

    return [
        {
            "id": order.id,
            "table_id": order.table_id,
            "table_name": table_name,
            "order_no": order.order_no,
            "order_date": order.order_date,
            "customer_name": order.customer_name,
            "customer_phone": order.customer_phone,
            "status": order.status,
            "payment_status": order.payment_status,
            "payment_method": order.payment_method,
            "subtotal": order.subtotal,
            "gst_amount": order.gst_amount,
            "total_amount": order.total_amount,
            "created_at": order.created_at,
            "updated_at": order.updated_at,
            "items": items_by_order.get(order.id, []),
        }
        for order, table_name in results
    ]


def update_order_status(
    db: Session,
    restaurant_id: UUID,
    order_id: UUID,
    new_status: str,
) -> dict:
    order = db.scalar(
        select(Order).where(
            Order.id == order_id,
            Order.restaurant_id == restaurant_id,
        )
    )

    if order is None:
        raise OrderNotFoundError("Order not found.")

    order.status = new_status
    db.flush()

    return order
