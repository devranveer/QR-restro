
import uuid
from datetime import date

from sqlalchemy import Date, ForeignKey, Integer, UniqueConstraint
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
    )

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True,
        default=uuid.uuid4
    )

    restaurant_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("restaurants.id"),
        nullable=False
    )

    order_date: Mapped[date] = mapped_column(
        Date,
        nullable=False
    )

    last_number: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False
    )
