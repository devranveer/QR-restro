
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.category import MenuCategory
from app.schemas.category import CategoryCreate, CategoryUpdate


class CategoryNotFoundError(Exception):
    pass


class InvalidCategoryParentError(Exception):
    pass


class DuplicateCategoryError(Exception):
    pass


def validate_parent(
    db: Session,
    restaurant_id: UUID,
    parent_id: UUID | None,
    category_id: UUID | None = None,
) -> None:
    """Validate parent ownership and prevent circular relationships."""

    if parent_id is None:
        return

    current_parent = db.scalar(
        select(MenuCategory).where(
            MenuCategory.id == parent_id,
            MenuCategory.restaurant_id == restaurant_id,
            MenuCategory.is_active.is_(True),
        )
    )

    if current_parent is None:
        raise InvalidCategoryParentError(
            "Parent category does not exist, is inactive, or belongs to another restaurant."
        )

    # Walk up the parent chain to detect circular relationships.
    visited = set()

    while current_parent is not None:
        if current_parent.id == category_id:
            raise InvalidCategoryParentError(
                "Circular category relationships are not allowed."
            )

        if current_parent.id in visited:
            raise InvalidCategoryParentError(
                "Existing circular category relationship detected."
            )

        visited.add(current_parent.id)

        if current_parent.parent_id is None:
            break

        current_parent = db.scalar(
            select(MenuCategory).where(
                MenuCategory.id == current_parent.parent_id,
                MenuCategory.restaurant_id == restaurant_id,
            )
        )

        if current_parent is None:
            raise InvalidCategoryParentError(
                "Invalid parent category hierarchy."
            )


def check_duplicate_name(
    db: Session,
    restaurant_id: UUID,
    name: str,
    parent_id: UUID | None,
    exclude_id: UUID | None = None,
) -> None:
    """Check duplicate names under the same parent."""

    query = select(MenuCategory.id).where(
        MenuCategory.restaurant_id == restaurant_id,
        MenuCategory.name == name,
    )

    if parent_id is None:
        query = query.where(MenuCategory.parent_id.is_(None))
    else:
        query = query.where(MenuCategory.parent_id == parent_id)

    if exclude_id is not None:
        query = query.where(MenuCategory.id != exclude_id)

    if db.scalar(query) is not None:
        raise DuplicateCategoryError(
            "A category with this name already exists under this parent."
        )


def create_category(
    db: Session,
    restaurant_id: UUID,
    data: CategoryCreate,
) -> MenuCategory:

    validate_parent(
        db=db,
        restaurant_id=restaurant_id,
        parent_id=data.parent_id,
    )

    check_duplicate_name(
        db=db,
        restaurant_id=restaurant_id,
        name=data.name,
        parent_id=data.parent_id,
    )

    category = MenuCategory(
        restaurant_id=restaurant_id,
        parent_id=data.parent_id,
        name=data.name,
        description=data.description,
        display_order=data.display_order,
    )

    db.add(category)
    db.flush()

    return category


def update_category(
    db: Session,
    restaurant_id: UUID,
    category_id: UUID,
    data: CategoryUpdate,
) -> MenuCategory:

    category = db.scalar(
        select(MenuCategory).where(
            MenuCategory.id == category_id,
            MenuCategory.restaurant_id == restaurant_id,
        )
    )

    if category is None:
        raise CategoryNotFoundError("Category not found.")

    updates = data.model_dump(exclude_unset=True)

    if not updates:
        return category

    new_parent_id = updates.get("parent_id", category.parent_id)

    validate_parent(
        db=db,
        restaurant_id=restaurant_id,
        parent_id=new_parent_id,
        category_id=category.id,
    )

    new_name = updates.get("name", category.name)

    check_duplicate_name(
        db=db,
        restaurant_id=restaurant_id,
        name=new_name,
        parent_id=new_parent_id,
        exclude_id=category.id,
    )

    for field, value in updates.items():
        setattr(category, field, value)

    db.flush()

    return category
