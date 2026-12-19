
import uuid

from sqlalchemy import ForeignKey, Integer, String, UniqueConstraint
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
    )

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True,
        default=uuid.uuid4
    )

    restaurant_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("restaurants.id"),
        nullable=False
    )

    financial_year: Mapped[str] = mapped_column(
        String(9),
        nullable=False
    )

    last_number: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False
    )
