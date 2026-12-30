
import re
from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_validator,
)


class RestaurantSetupRequest(BaseModel):
    """Data required for initial restaurant and owner registration."""

    # Restaurant details
    restaurant_name: str = Field(min_length=2, max_length=150)
    address: str | None = Field(default=None, max_length=500)
    gstin: str | None = Field(default=None)
    gst_percentage: Decimal = Field(
        default=Decimal("0.00"),
        ge=0,
        le=100,
        max_digits=5,
        decimal_places=2,
    )

    # Owner details
    owner_name: str = Field(min_length=2, max_length=100)
    owner_email: EmailStr
    owner_password: str = Field(min_length=12, max_length=128)

    @field_validator("restaurant_name", "owner_name")
    @classmethod
    def validate_names(cls, value: str) -> str:
        value = value.strip()

        if len(value) < 2:
            raise ValueError("Name must contain at least 2 characters")

        return value

    @field_validator("address")
    @classmethod
    def clean_address(cls, value: str | None) -> str | None:
        if value is None:
            return None

        value = value.strip()
        return value or None

    @field_validator("owner_email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()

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


class RestaurantSetupResponse(BaseModel):
    """Response returned after successful initial setup."""

    message: str
    restaurant_id: str
    restaurant_name: str
    owner_email: EmailStr
    role: str


class RestaurantUpdate(BaseModel):
    """Editable restaurant settings."""

    name: str | None = Field(default=None, min_length=2, max_length=150)
    address: str | None = Field(default=None, max_length=500)
    gstin: str | None = Field(default=None)
    gst_percentage: Decimal | None = Field(
        default=None,
        ge=0,
        le=100,
        max_digits=5,
        decimal_places=2,
    )
    is_active: bool | None = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        if value is None:
            return None

        value = value.strip()

        if len(value) < 2:
            raise ValueError("Name must contain at least 2 characters")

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


class RestaurantResponse(BaseModel):
    """Restaurant settings returned to the admin dashboard."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    address: str | None
    gstin: str | None
    gst_percentage: Decimal
    is_active: bool
    created_at: datetime
    updated_at: datetime
