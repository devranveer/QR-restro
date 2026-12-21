
import secrets
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.table import RestaurantTable
from app.schemas.table import TableCreate, TableUpdate


class TableNotFoundError(Exception):
    pass


class DuplicateTableNameError(Exception):
    pass


def create_table(
    db: Session,
    restaurant_id: UUID,
    data: TableCreate,
) -> RestaurantTable:
    table = RestaurantTable(
        restaurant_id=restaurant_id,
        table_name=data.table_name,
        public_code=secrets.token_urlsafe(32),
    )

    db.add(table)
    db.flush()

    return table


def get_table(
    db: Session,
    restaurant_id: UUID,
    table_id: UUID,
) -> RestaurantTable:
    table = db.scalar(
        select(RestaurantTable).where(
            RestaurantTable.id == table_id,
            RestaurantTable.restaurant_id == restaurant_id,
        )
    )

    if table is None:
        raise TableNotFoundError("Table not found.")

    return table


def list_tables(
    db: Session,
    restaurant_id: UUID,
) -> list[RestaurantTable]:
    return db.scalars(
        select(RestaurantTable)
        .where(RestaurantTable.restaurant_id == restaurant_id)
        .order_by(RestaurantTable.created_at.desc())
    ).all()


def update_table(
    db: Session,
    restaurant_id: UUID,
    table_id: UUID,
    data: TableUpdate,
) -> RestaurantTable:
    table = get_table(db, restaurant_id, table_id)

    updates = data.model_dump(exclude_unset=True)

    if not updates:
        return table

    for field, value in updates.items():
        setattr(table, field, value)

    db.flush()

    return table


def delete_table(
    db: Session,
    restaurant_id: UUID,
    table_id: UUID,
) -> None:
    table = get_table(db, restaurant_id, table_id)

    db.delete(table)
    db.flush()
