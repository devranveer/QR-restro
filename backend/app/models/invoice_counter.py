
import uuid

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class InvoiceCounter(Base):
    __tablename__ = "invoice_counters"

    __table_args__ = (
        UniqueConstraint(
            "restaurant_id",
            "financial_year",
            name="uq_restaurant_invoice_year"
        ),
        CheckConstraint(
            "last_number >= 0",
            name="ck_invoice_counter_non_negative"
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

    # Example: 2026-2027 (April to March)
    financial_year: Mapped[str] = mapped_column(
        String(9),
        nullable=False
    )

    last_number: Mapped[int] = mapped_column(
        Integer,
        default=0,
        server_default="0",
        nullable=False
    )

    created_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
