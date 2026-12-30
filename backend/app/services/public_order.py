import secrets
from datetime import datetime
from decimal import Decimal, ROUND_HALF_UP
from zoneinfo import ZoneInfo

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.order_counter import OrderCounter
from app.models.menu_item import MenuItem
from app.models.table import RestaurantTable
from app.models.restaurant import Restaurant


class PublicOrderError(Exception):
    pass


class TableNotFoundError(PublicOrderError):
    pass


class InvalidOrderItemsError(PublicOrderError):
    pass


def money(value: Decimal) -> Decimal:
    return value.quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP,
    )


def create_public_order(
    db: Session,
    data,
) -> dict:

    # 1. Find the table and its restaurant.
    result = db.execute(
        select(RestaurantTable, Restaurant)
        .join(
            Restaurant,
            Restaurant.id == RestaurantTable.restaurant_id,
        )
        .where(
            RestaurantTable.public_code == data.table_code,
            RestaurantTable.is_active.is_(True),
            Restaurant.is_active.is_(True),
        )
    ).first()

    if result is None:
        raise TableNotFoundError(
            "This table QR code is invalid or inactive."
        )

    table, restaurant = result

    # 2. Check whether this request was already processed.
    existing_order = db.scalar(
        select(Order).where(
            Order.restaurant_id == restaurant.id,
            Order.idempotency_key == data.idempotency_key,
        )
    )

    if existing_order:
        return build_order_response(db, existing_order)

    # 3. Validate menu items and fetch trusted prices.
    requested_ids = {
        item.menu_item_id for item in data.items
    }

    if len(requested_ids) != len(data.items):
        raise InvalidOrderItemsError(
            "Duplicate menu items are not allowed."
        )

    menu_items = db.scalars(
        select(MenuItem).where(
            MenuItem.id.in_(requested_ids),
            MenuItem.restaurant_id == restaurant.id,
            MenuItem.is_available.is_(True),
        )
    ).all()

    menu_by_id = {
        item.id: item for item in menu_items
    }

    if len(menu_by_id) != len(requested_ids):
        raise InvalidOrderItemsError(
            "One or more menu items are unavailable."
        )

    # 4. Calculate subtotal using database prices.
    subtotal = Decimal("0.00")
    order_items = []

    for requested_item in data.items:
        menu_item = menu_by_id[requested_item.menu_item_id]

        unit_price = money(menu_item.price)

        total_price = money(
            unit_price * requested_item.quantity
        )

        subtotal += total_price

        order_items.append({
            "menu_item_id": menu_item.id,
            "item_name": menu_item.name,
            "unit_price": unit_price,
            "quantity": requested_item.quantity,
            "total_price": total_price,
            "notes": (
                requested_item.notes.strip()
                if requested_item.notes
                else None
            ),
        })

    subtotal = money(subtotal)

    # 5. Calculate GST using the restaurant's configured rate.
    gst_percentage = Decimal(restaurant.gst_percentage)

    gst_amount = money(
        subtotal * gst_percentage / Decimal("100")
    )

    total_amount = money(subtotal + gst_amount)

    # 6. Generate the daily order number atomically.
    order_date = datetime.now(
        ZoneInfo("Asia/Kolkata")
    ).date()

    counter_statement = (
        insert(OrderCounter)
        .values(
            restaurant_id=restaurant.id,
            order_date=order_date,
            last_number=1,
        )
        .on_conflict_do_update(
            index_elements=[
                OrderCounter.restaurant_id,
                OrderCounter.order_date,
            ],
            set_={
                "last_number": OrderCounter.last_number + 1
            },
        )
        .returning(OrderCounter.last_number)
    )

    order_number = db.scalar(counter_statement)

    # 7. Create the order.
    order = Order(
        restaurant_id=restaurant.id,
        table_id=table.id,
        order_no=order_number,
        order_date=order_date,
        public_token=secrets.token_urlsafe(32),
        idempotency_key=data.idempotency_key,
        customer_name=data.customer_name.strip(),
        customer_phone=f"+91{data.customer_phone}",
        status="NEW",
        payment_status="PENDING",
        payment_method=data.payment_method,
        subtotal=subtotal,
        gst_amount=gst_amount,
        total_amount=total_amount,
    )

    db.add(order)
    db.flush()

    # 8. Save order item price snapshots.
    for item_data in order_items:
        db.add(
            OrderItem(
                order_id=order.id,
                **item_data,
            )
        )

    db.flush()

    return build_order_response(db, order)


def build_order_response(
    db: Session,
    order: Order,
) -> dict:

    # Fetch the actual table linked to this order.
    table = db.get(
        RestaurantTable,
        order.table_id,
    )

    items = db.scalars(
        select(OrderItem).where(
            OrderItem.order_id == order.id
        )
    ).all()

    return {
        "id": order.id,
        "order_no": order.order_no,
        "order_date": order.order_date,
        "public_token": order.public_token,
        "table_name": table.table_name if table else None,
        "customer_name": order.customer_name,
        "status": order.status,
        "payment_status": order.payment_status,
        "payment_method": order.payment_method,
        "subtotal": order.subtotal,
        "gst_amount": order.gst_amount,
        "total_amount": order.total_amount,
        "created_at": order.created_at,
        "items": items,
    }


def build_order_tracking_response(
    db: Session,
    order: Order,
) -> dict:
    """Return only the customer-safe details needed for order tracking."""

    table = db.get(
        RestaurantTable,
        order.table_id,
    )

    items = db.scalars(
        select(OrderItem)
        .where(OrderItem.order_id == order.id)
        .order_by(OrderItem.id)
    ).all()

    return {
        "order_no": order.order_no,
        "order_date": order.order_date,
        "table_name": table.table_name if table else "Unknown",
        "table_code": table.public_code if table else None,
        "status": order.status,
        "payment_status": order.payment_status,
        "total_amount": order.total_amount,
        "created_at": order.created_at,
        "items": [
            {
                "item_name": item.item_name,
                "quantity": item.quantity,
            }
            for item in items
        ],
    }
