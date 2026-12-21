
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.auth import get_current_admin
from app.database.connection import get_db
from app.models.restaurant import Restaurant
from app.schemas.table import (
    TableCreate,
    TableResponse,
    TableUpdate,
)
from app.services.table import (
    TableNotFoundError,
    create_table,
    delete_table,
    get_table,
    list_tables,
    update_table,
)


router = APIRouter(
    prefix="/admin/tables",
    tags=["Admin - Tables"],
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
    response_model=TableResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_table(
    data: TableCreate,
    db: Session = Depends(get_db),
):
    restaurant_id = get_restaurant_id(db)

    try:
        table = create_table(db, restaurant_id, data)
        db.commit()
        db.refresh(table)

        return table

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Table name conflicts with existing data.",
        )


@router.get(
    "",
    response_model=list[TableResponse],
)
def get_tables(
    db: Session = Depends(get_db),
):
    restaurant_id = get_restaurant_id(db)

    return list_tables(db, restaurant_id)


@router.get(
    "/{table_id}",
    response_model=TableResponse,
)
def get_single_table(
    table_id: UUID,
    db: Session = Depends(get_db),
):
    restaurant_id = get_restaurant_id(db)

    try:
        return get_table(db, restaurant_id, table_id)

    except TableNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Table not found.",
        )


@router.patch(
    "/{table_id}",
    response_model=TableResponse,
)
def edit_table(
    table_id: UUID,
    data: TableUpdate,
    db: Session = Depends(get_db),
):
    restaurant_id = get_restaurant_id(db)

    try:
        table = update_table(
            db,
            restaurant_id,
            table_id,
            data,
        )

        db.commit()
        db.refresh(table)

        return table

    except TableNotFoundError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Table not found.",
        )

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Table name conflicts with existing data.",
        )


@router.delete(
    "/{table_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def remove_table(
    table_id: UUID,
    db: Session = Depends(get_db),
):
    restaurant_id = get_restaurant_id(db)

    try:
        delete_table(db, restaurant_id, table_id)

        db.commit()

        return Response(
            status_code=status.HTTP_204_NO_CONTENT
        )

    except TableNotFoundError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Table not found.",
        )

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "Cannot delete this table because it is "
                "referenced by existing records. Deactivate it instead."
            ),
        )
