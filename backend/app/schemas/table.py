
from datetime import datetime
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)


class TableCreate(BaseModel):
    table_name: str = Field(min_length=1, max_length=50)

    @field_validator("table_name")
    @classmethod
    def validate_table_name(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Table name cannot be empty.")

        return value


class TableUpdate(BaseModel):
    table_name: str | None = Field(
        default=None,
        min_length=1,
        max_length=50,
    )

    is_active: bool | None = None

    @field_validator("table_name")
    @classmethod
    def validate_table_name(cls, value: str | None) -> str | None:
        if value is None:
            return value

        value = value.strip()

        if not value:
            raise ValueError("Table name cannot be empty.")

        return value

    @model_validator(mode="after")
    def validate_update(self):
        if not self.model_fields_set:
            raise ValueError("At least one field must be provided.")

        if "table_name" in self.model_fields_set and self.table_name is None:
            raise ValueError("Table name cannot be null.")

        if "is_active" in self.model_fields_set and self.is_active is None:
            raise ValueError("Active status cannot be null.")

        return self


class TableResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    table_name: str
    public_code: str
    is_active: bool
    created_at: datetime
    updated_at: datetime
