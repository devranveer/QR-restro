import re
from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class OutletCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    address: str | None = Field(default=None, max_length=500)
    gstin: str | None = Field(default=None)
    gst_percentage: Decimal = Field(
        default=Decimal("0.00"),
        ge=0,
        le=100,
        max_digits=5,
        decimal_places=2,
    )
    is_active: bool = True

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        value = value.strip()

        if len(value) < 2:
            raise ValueError("Outlet name must contain at least 2 characters")

        return value

    @field_validator("address")
    @classmethod
    def clean_address(cls, value: str | None) -> str | None:
        if value is None:
            return None

        value = value.strip()
        return value or None

    @field_validator("gstin")
    @classmethod
    def validate_gstin(cls, value: str | None) -> str | None:
        if value is None:
            return None

        value = value.strip().upper()

        if not value:
            return None

        pattern = r"^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$"

        if not re.fullmatch(pattern, value):
            raise ValueError("Invalid GSTIN format")

        return value


class OutletSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    address: str | None
    gstin: str | None
    gst_percentage: Decimal
    is_active: bool
    created_at: datetime
    updated_at: datetime
    table_count: int = 0
    order_count: int = 0
