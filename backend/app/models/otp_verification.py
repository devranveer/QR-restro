
import uuid
from datetime import datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Integer,
    String,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class OTPVerification(Base):
    __tablename__ = "otp_verifications"

    __table_args__ = (
        CheckConstraint(
            "phone ~ '^\\+91[0-9]{10}$'",
            name="ck_otp_indian_phone"
        ),
        CheckConstraint(
            "attempts >= 0 AND attempts <= 5",
            name="ck_otp_attempts_limit"
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True,
        default=uuid.uuid4
    )

    # Stored format: +91XXXXXXXXXX
    # Frontend input: exactly 10 digits
    phone: Mapped[str] = mapped_column(
        String(13),
        nullable=False,
        index=True
    )

    # Store only the hashed OTP, never the plain OTP.
    otp_hash: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )

    expires_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False
    )

    attempts: Mapped[int] = mapped_column(
        Integer,
        default=0,
        server_default="0",
        nullable=False
    )

    is_used: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        server_default="false",
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
