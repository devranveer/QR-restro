
import uuid
from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class Order(Base):
    __tablename__ = "orders"

    __table_args__ = (
        UniqueConstraint(
            "restaurant_id",
            "order_date",
            "order_no",
            name="uq_order_daily_number"
        ),
        UniqueConstraint(
            "restaurant_id",
            "idempotency_key",
            name="uq_order_idempotency"
        ),
        CheckConstraint(
            "order_no > 0",
            name="ck_order_number_positive"
        ),
        CheckConstraint(
            "customer_phone ~ '^\\+91[0-9]{10}$'",
            name="ck_order_indian_phone"
        ),
        CheckConstraint(
            "subtotal >= 0",
            name="ck_order_subtotal_non_negative"
        ),
        CheckConstraint(
            "gst_amount >= 0",
            name="ck_order_gst_non_negative"
        ),
        CheckConstraint(
            "total_amount >= 0",
            name="ck_order_total_non_negative"
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True,
        default=uuid.uuid4
    )

    restaurant_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("restaurants.id"),
        nullable=False,
        index=True
    )

    table_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("restaurant_tables.id"),
        nullable=False
    )

    # Daily order number, e.g. 042
    order_no: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    # Date based on Asia/Kolkata timezone
    order_date: Mapped[date] = mapped_column(
        Date,
        nullable=False
    )

    # Secure guest tracking token
    public_token: Mapped[str] = mapped_column(
        String(128),
        unique=True,
        nullable=False
    )

    # Prevent duplicate orders from repeated requests
    idempotency_key: Mapped[str] = mapped_column(
        String(128),
        nullable=False
    )

    customer_name: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    # Stored format: +91XXXXXXXXXX
    # Frontend input: exactly 10 digits
    customer_phone: Mapped[str] = mapped_column(
        String(13),
        nullable=False
    )

    status: Mapped[str] = mapped_column(
        String(30),
        default="NEW",
        server_default="NEW",
        nullable=False
    )

    payment_status: Mapped[str] = mapped_column(
        String(30),
        default="PENDING",
        server_default="PENDING",
        nullable=False
    )

    payment_method: Mapped[str] = mapped_column(
        String(30),
        nullable=False
    )

    subtotal: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False
    )

    gst_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        default=Decimal("0.00"),
        server_default="0.00",
        nullable=False
    )

    total_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )
