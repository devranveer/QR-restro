
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.auth import get_current_admin
from app.database.connection import get_db
from app.models.restaurant import Restaurant
from app.schemas.menu_item import (
    MenuItemCreate,
    MenuItemResponse,
    MenuItemUpdate,
)
from app.services.menu_item import (
    InvalidMenuItemCategoryError,
    MenuItemNotFoundError,
    create_menu_item,
    delete_menu_item,
    get_menu_item,
    list_menu_items,
    update_menu_item,
)


router = APIRouter(
    prefix="/admin/menu-items",
    tags=["Admin - Menu Items"],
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
    response_model=MenuItemResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_menu_item(
    data: MenuItemCreate,
    db: Session = Depends(get_db),
):
    restaurant_id = get_restaurant_id(db)

    try:
        menu_item = create_menu_item(db, restaurant_id, data)
        db.commit()
        db.refresh(menu_item)
        return menu_item

    except InvalidMenuItemCategoryError as error:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(error))

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Menu item conflicts with existing data.",
        )


@router.get(
    "",
    response_model=list[MenuItemResponse],
)
def get_menu_items(
    db: Session = Depends(get_db),
):
    restaurant_id = get_restaurant_id(db)

    return list_menu_items(db, restaurant_id)


@router.get(
    "/{menu_item_id}",
    response_model=MenuItemResponse,
)
def get_single_menu_item(
    menu_item_id: UUID,
    db: Session = Depends(get_db),
):
    restaurant_id = get_restaurant_id(db)

    try:
        return get_menu_item(db, restaurant_id, menu_item_id)

    except MenuItemNotFoundError:
        raise HTTPException(
            status_code=404,
            detail="Menu item not found.",
        )


@router.patch(
    "/{menu_item_id}",
    response_model=MenuItemResponse,
)
def edit_menu_item(
    menu_item_id: UUID,
    data: MenuItemUpdate,
    db: Session = Depends(get_db),
):
    restaurant_id = get_restaurant_id(db)

    try:
        menu_item = update_menu_item(
            db=db,
            restaurant_id=restaurant_id,
            menu_item_id=menu_item_id,
            data=data,
        )

        db.commit()
        db.refresh(menu_item)
        return menu_item

    except MenuItemNotFoundError:
        db.rollback()
        raise HTTPException(
            status_code=404,
            detail="Menu item not found.",
        )

    except InvalidMenuItemCategoryError as error:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(error))

    except ValueError as error:
        db.rollback()
        raise HTTPException(status_code=422, detail=str(error))

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Menu item conflicts with existing data.",
        )


@router.delete(
    "/{menu_item_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def remove_menu_item(
    menu_item_id: UUID,
    db: Session = Depends(get_db),
):
    restaurant_id = get_restaurant_id(db)

    try:
        delete_menu_item(db, restaurant_id, menu_item_id)
        db.commit()

        return Response(status_code=status.HTTP_204_NO_CONTENT)

    except MenuItemNotFoundError:
        db.rollback()
        raise HTTPException(
            status_code=404,
            detail="Menu item not found.",
        )

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Cannot delete this menu item because it is referenced by existing records.",
        )
