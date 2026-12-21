
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.restaurant import Restaurant
from app.models.table import RestaurantTable
from app.models.category import MenuCategory
from app.models.menu_item import MenuItem


class PublicTableNotFoundError(Exception):
    pass


def get_public_menu(db: Session, public_code: str) -> dict:
    # 1. Find the table using its QR public code.
    table = db.scalar(
        select(RestaurantTable).where(
            RestaurantTable.public_code == public_code,
            RestaurantTable.is_active.is_(True),
        )
    )

    if table is None:
        raise PublicTableNotFoundError("Invalid or inactive table QR code.")

    # 2. Find the restaurant and check whether it is active.
    restaurant = db.scalar(
        select(Restaurant).where(
            Restaurant.id == table.restaurant_id,
            Restaurant.is_active.is_(True),
        )
    )

    if restaurant is None:
        raise PublicTableNotFoundError("Restaurant is inactive or unavailable.")

    # 3. Fetch active categories for this restaurant.
    categories = db.scalars(
        select(MenuCategory)
        .where(
            MenuCategory.restaurant_id == restaurant.id,
            MenuCategory.is_active.is_(True),
        )
        .order_by(MenuCategory.display_order, MenuCategory.name)
    ).all()

    category_ids = [category.id for category in categories]

    # 4. Fetch available menu items belonging to active categories.
    items = []

    if category_ids:
        items = db.scalars(
            select(MenuItem)
            .where(
                MenuItem.restaurant_id == restaurant.id,
                MenuItem.category_id.in_(category_ids),
                MenuItem.is_available.is_(True),
            )
            .order_by(MenuItem.name)
        ).all()

    # 5. Group menu items by category.
    items_by_category = {
        category_id: [] for category_id in category_ids
    }

    for item in items:
        items_by_category[item.category_id].append(item)

    # 6. Build subcategories under their main categories.
    subcategories_by_parent = {}

    for category in categories:
        if category.parent_id is not None:
            subcategories_by_parent.setdefault(
                category.parent_id, []
            ).append(category)

    # 7. Build the final menu response.
    public_categories = []

    for category in categories:
        # Only main categories appear at the top level.
        if category.parent_id is not None:
            continue

        public_subcategories = []

        for subcategory in subcategories_by_parent.get(category.id, []):
            public_subcategories.append({
                "id": subcategory.id,
                "name": subcategory.name,
                "description": subcategory.description,
                "display_order": subcategory.display_order,
                "items": items_by_category[subcategory.id],
            })

        public_categories.append({
            "id": category.id,
            "name": category.name,
            "description": category.description,
            "display_order": category.display_order,
            "items": items_by_category[category.id],
            "subcategories": public_subcategories,
        })

    return {
        "restaurant": {
            "id": restaurant.id,
            "name": restaurant.name,
            "address": restaurant.address,
            "gst_percentage": restaurant.gst_percentage,
        },
        "table": {
            "table_name": table.table_name,
        },
        "categories": public_categories,
    }
