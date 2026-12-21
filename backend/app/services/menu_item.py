
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.category import MenuCategory
from app.models.menu_item import MenuItem
from app.schemas.menu_item import MenuItemCreate, MenuItemUpdate


class MenuItemNotFoundError(Exception):
    pass


class InvalidMenuItemCategoryError(Exception):
    pass


def validate_category(
    db: Session,
    restaurant_id: UUID,
    category_id: UUID,
):
    category = db.scalar(
        select(MenuCategory).where(
            MenuCategory.id == category_id,
            MenuCategory.restaurant_id == restaurant_id,
            MenuCategory.is_active.is_(True),
        )
    )

    if category is None:
        raise InvalidMenuItemCategoryError(
            "Category not found, inactive, or does not belong to this restaurant."
        )


def create_menu_item(
    db: Session,
    restaurant_id: UUID,
    data: MenuItemCreate,
) -> MenuItem:

    validate_category(
        db,
        restaurant_id,
        data.category_id,
    )

    menu_item = MenuItem(
        restaurant_id=restaurant_id,
        category_id=data.category_id,
        name=data.name,
        description=data.description,
        price=data.price,
        image_url=data.image_url,
        is_veg=data.is_veg,
        is_available=data.is_available,
    )

    db.add(menu_item)
    db.flush()

    return menu_item


def get_menu_item(
    db: Session,
    restaurant_id: UUID,
    menu_item_id: UUID,
) -> MenuItem:

    menu_item = db.scalar(
        select(MenuItem).where(
            MenuItem.id == menu_item_id,
            MenuItem.restaurant_id == restaurant_id,
        )
    )

    if menu_item is None:
        raise MenuItemNotFoundError("Menu item not found.")

    return menu_item


def list_menu_items(
    db: Session,
    restaurant_id: UUID,
) -> list[MenuItem]:

    return db.scalars(
        select(MenuItem)
        .where(MenuItem.restaurant_id == restaurant_id)
        .order_by(MenuItem.created_at.desc())
    ).all()


def update_menu_item(
    db: Session,
    restaurant_id: UUID,
    menu_item_id: UUID,
    data: MenuItemUpdate,
) -> MenuItem:

    menu_item = get_menu_item(
        db,
        restaurant_id,
        menu_item_id,
    )

    updates = data.model_dump(exclude_unset=True)

    if not updates:
        return menu_item

    if "category_id" in updates:
        if updates["category_id"] is None:
            raise ValueError("Category ID cannot be null.")

        validate_category(
            db,
            restaurant_id,
            updates["category_id"],
        )

    if "name" in updates and updates["name"] is None:
        raise ValueError("Menu item name cannot be null.")

    if "price" in updates and updates["price"] is None:
        raise ValueError("Menu item price cannot be null.")

    if "is_veg" in updates and updates["is_veg"] is None:
        raise ValueError("Veg status cannot be null.")

    if "is_available" in updates and updates["is_available"] is None:
        raise ValueError("Availability cannot be null.")

    for field, value in updates.items():
        setattr(menu_item, field, value)

    db.flush()

    return menu_item


def delete_menu_item(
    db: Session,
    restaurant_id: UUID,
    menu_item_id: UUID,
) -> None:

    menu_item = get_menu_item(
        db,
        restaurant_id,
        menu_item_id,
    )

    db.delete(menu_item)
    db.flush()
