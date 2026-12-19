
import uuid
from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Numeric,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class Invoice(Base):
    __tablename__ = "invoices"

    __table_args__ = (
        UniqueConstraint(
            "restaurant_id",
            "invoice_number",
            name="uq_restaurant_invoice_number"
        ),
        UniqueConstraint(
            "order_id",
            name="uq_invoice_order"
        ),
        CheckConstraint(
            "subtotal >= 0",
            name="ck_invoice_subtotal_non_negative"
        ),
        CheckConstraint(
            "gst_amount >= 0",
            name="ck_invoice_gst_non_negative"
        ),
        CheckConstraint(
            "total_amount >= 0",
            name="ck_invoice_total_non_negative"
        ),
        CheckConstraint(
            "financial_year ~ '^[0-9]{4}-[0-9]{4}$'",
            name="ck_invoice_financial_year_format"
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

    order_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("orders.id"),
        nullable=False
    )

    invoice_number: Mapped[str] = mapped_column(
        String(30),
        nullable=False
    )

    # Example: 2026-2027 (April to March)
    financial_year: Mapped[str] = mapped_column(
        String(9),
        nullable=False
    )

    subtotal: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False
    )

    gst_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False
    )

    total_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False
    )

    issued_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
