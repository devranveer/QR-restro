
from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


PaymentMethod = Literal["ONLINE", "AT_RESTAURANT"]


class PublicOrderItemCreate(BaseModel):
    menu_item_id: UUID
    quantity: int = Field(ge=1, le=99)
    notes: str | None = Field(default=None, max_length=500)


class PublicOrderCreate(BaseModel):
    table_code: str = Field(min_length=20, max_length=64)

    customer_name: str = Field(min_length=2, max_length=100)
    customer_phone: str = Field(pattern=r"^[0-9]{10}$")

    payment_method: PaymentMethod

    idempotency_key: str = Field(min_length=16, max_length=128)

    items: list[PublicOrderItemCreate] = Field(min_length=1, max_length=50)


class PublicOrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    menu_item_id: UUID
    item_name: str
    unit_price: Decimal
    quantity: int
    total_price: Decimal
    notes: str | None


class PublicOrderResponse(BaseModel):
    id: UUID
    order_no: int
    order_date: date

    public_token: str
    table_name: str

    customer_name: str
    status: str
    payment_status: str
    payment_method: str

    subtotal: Decimal
    gst_amount: Decimal
    total_amount: Decimal

    created_at: datetime

    items: list[PublicOrderItemResponse]


# Limited item information for public order tracking.
class PublicOrderTrackingItemResponse(BaseModel):
    item_name: str
    quantity: int


# Customer-facing order tracking response.
class PublicOrderTrackingResponse(BaseModel):
    order_no: int
    order_date: date

    table_name: str
    table_code: str | None = None

    status: str
    payment_status: str

    total_amount: Decimal
    created_at: datetime

    items: list[PublicOrderTrackingItemResponse]
