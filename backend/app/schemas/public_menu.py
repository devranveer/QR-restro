
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class PublicMenuItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    description: str | None
    price: Decimal
    image_url: str | None
    is_veg: bool


class PublicSubcategoryResponse(BaseModel):
    id: UUID
    name: str
    description: str | None
    display_order: int
    items: list[PublicMenuItemResponse]


class PublicCategoryResponse(BaseModel):
    id: UUID
    name: str
    description: str | None
    display_order: int
    items: list[PublicMenuItemResponse]
    subcategories: list[PublicSubcategoryResponse]


class PublicRestaurantResponse(BaseModel):
    id: UUID
    name: str
    address: str | None
    gst_percentage: Decimal


class PublicTableResponse(BaseModel):
    table_name: str


class PublicMenuResponse(BaseModel):
    restaurant: PublicRestaurantResponse
    table: PublicTableResponse
    categories: list[PublicCategoryResponse]
