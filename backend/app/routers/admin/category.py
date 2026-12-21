
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.auth import get_current_admin
from app.database.connection import get_db
from app.models.category import MenuCategory
from app.models.menu_item import MenuItem
from app.models.restaurant import Restaurant
from app.schemas.category import (
    CategoryCreate,
    CategoryResponse,
    CategoryUpdate,
)
from app.services.category import (
    CategoryNotFoundError,
    DuplicateCategoryError,
    InvalidCategoryParentError,
    create_category,
    update_category,
)


router = APIRouter(
    prefix="/admin/categories",
    tags=["Admin - Categories"],
    dependencies=[Depends(get_current_admin)],
)


def get_restaurant_id(db: Session) -> UUID:
    restaurant_ids = db.scalars(
        select(Restaurant.id).limit(2)
    ).all()

    if len(restaurant_ids) != 1:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Restaurant setup is incomplete or invalid.",
        )

    return restaurant_ids[0]


@router.post(
    "",
    response_model=CategoryResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_category(
    data: CategoryCreate,
    db: Session = Depends(get_db),
):
    restaurant_id = get_restaurant_id(db)

    try:
        category = create_category(db, restaurant_id, data)
        db.commit()
        db.refresh(category)
        return category

    except InvalidCategoryParentError as error:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(error))

    except DuplicateCategoryError as error:
        db.rollback()
        raise HTTPException(status_code=409, detail=str(error))

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Category conflicts with existing data.",
        )


@router.get(
    "",
    response_model=list[CategoryResponse],
)
def list_categories(
    db: Session = Depends(get_db),
):
    restaurant_id = get_restaurant_id(db)

    return db.scalars(
        select(MenuCategory)
        .where(MenuCategory.restaurant_id == restaurant_id)
        .order_by(
            MenuCategory.display_order,
            MenuCategory.name,
        )
    ).all()


@router.get(
    "/{category_id}",
    response_model=CategoryResponse,
)
def get_category(
    category_id: UUID,
    db: Session = Depends(get_db),
):
    restaurant_id = get_restaurant_id(db)

    category = db.scalar(
        select(MenuCategory).where(
            MenuCategory.id == category_id,
            MenuCategory.restaurant_id == restaurant_id,
        )
    )

    if category is None:
        raise HTTPException(
            status_code=404,
            detail="Category not found.",
        )

    return category


@router.patch(
    "/{category_id}",
    response_model=CategoryResponse,
)
def edit_category(
    category_id: UUID,
    data: CategoryUpdate,
    db: Session = Depends(get_db),
):
    restaurant_id = get_restaurant_id(db)

    try:
        category = update_category(
            db=db,
            restaurant_id=restaurant_id,
            category_id=category_id,
            data=data,
        )

        db.commit()
        db.refresh(category)
        return category

    except CategoryNotFoundError:
        db.rollback()
        raise HTTPException(
            status_code=404,
            detail="Category not found.",
        )

    except InvalidCategoryParentError as error:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(error))

    except DuplicateCategoryError as error:
        db.rollback()
        raise HTTPException(status_code=409, detail=str(error))

    except ValueError as error:
        db.rollback()
        raise HTTPException(status_code=422, detail=str(error))

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Category conflicts with existing data.",
        )


@router.delete(
    "/{category_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def remove_category(
    category_id: UUID,
    db: Session = Depends(get_db),
):
    restaurant_id = get_restaurant_id(db)

    category = db.scalar(
        select(MenuCategory).where(
            MenuCategory.id == category_id,
            MenuCategory.restaurant_id == restaurant_id,
        )
    )

    if category is None:
        raise HTTPException(
            status_code=404,
            detail="Category not found.",
        )

    has_children = db.scalar(
        select(MenuCategory.id)
        .where(MenuCategory.parent_id == category_id)
        .limit(1)
    )

    if has_children is not None:
        raise HTTPException(
            status_code=409,
            detail="Cannot delete a category with child categories.",
        )

    has_items = db.scalar(
        select(MenuItem.id)
        .where(
            MenuItem.category_id == category_id,
            MenuItem.restaurant_id == restaurant_id,
        )
        .limit(1)
    )

    if has_items is not None:
        raise HTTPException(
            status_code=409,
            detail="Cannot delete a category containing menu items.",
        )

    db.delete(category)
    db.commit()

    return Response(status_code=status.HTTP_204_NO_CONTENT)
