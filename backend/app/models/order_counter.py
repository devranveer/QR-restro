
import uuid
from datetime import date, datetime

from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class OrderCounter(Base):
    __tablename__ = "order_counters"

    __table_args__ = (
        UniqueConstraint(
            "restaurant_id",
            "order_date",
            name="uq_restaurant_order_date"
        ),
        CheckConstraint(
            "last_number >= 0",
            name="ck_order_counter_non_negative"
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

    # Date based on Asia/Kolkata timezone
    order_date: Mapped[date] = mapped_column(
        Date,
        nullable=False
    )

    last_number: Mapped[int] = mapped_column(
        Integer,
        default=0,
        server_default="0",
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
