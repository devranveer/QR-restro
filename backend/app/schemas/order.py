
from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


OrderStatus = Literal[
    "NEW",
    "ACCEPTED",
    "PREPARING",
    "READY",
    "COMPLETED",
    "CANCELLED",
]


class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    menu_item_id: UUID
    item_name: str
    unit_price: Decimal
    quantity: int
    total_price: Decimal
    notes: str | None


class OrderResponse(BaseModel):
    id: UUID
    table_id: UUID
    table_name: str

    order_no: int
    order_date: date

    customer_name: str
    customer_phone: str

    status: str
    payment_status: str
    payment_method: str

    subtotal: Decimal
    gst_amount: Decimal
    total_amount: Decimal

    created_at: datetime
    updated_at: datetime

    items: list[OrderItemResponse]


class OrderStatusUpdate(BaseModel):
    status: OrderStatus
