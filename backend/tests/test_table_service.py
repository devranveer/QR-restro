
import pytest
from datetime import date
from decimal import Decimal
from sqlalchemy.exc import IntegrityError

from app.models.restaurant import Restaurant
from app.models.order import Order
from app.schemas.table import TableCreate, TableUpdate
from app.services.table import (
    TableNotFoundError,
    create_table,
    delete_table,
    get_table,
    list_tables,
    update_table,
)


@pytest.fixture
def restaurant(db):
    restaurant = Restaurant(
        name="Test Restaurant",
        address="Test Address",
        gst_percentage=5,
        is_active=True,
    )
    db.add(restaurant)
    db.commit()
    db.refresh(restaurant)
    return restaurant


def test_create_table(db, restaurant):
    table = create_table(
        db,
        restaurant.id,
        TableCreate(table_name="Table 1"),
    )
    db.commit()

    assert table.table_name == "Table 1"
    assert table.restaurant_id == restaurant.id
    assert table.public_code
    assert len(table.public_code) <= 64


def test_list_tables(db, restaurant):
    create_table(db, restaurant.id, TableCreate(table_name="Table 1"))
    create_table(db, restaurant.id, TableCreate(table_name="Table 2"))
    db.commit()

    tables = list_tables(db, restaurant.id)

    assert len(tables) == 2


def test_get_table(db, restaurant):
    created = create_table(
        db,
        restaurant.id,
        TableCreate(table_name="Table 1"),
    )
    db.commit()

    result = get_table(db, restaurant.id, created.id)

    assert result.id == created.id
    assert result.table_name == "Table 1"


def test_get_missing_table(db, restaurant):
    import uuid

    with pytest.raises(TableNotFoundError):
        get_table(db, restaurant.id, uuid.uuid4())


def test_update_table(db, restaurant):
    table = create_table(
        db,
        restaurant.id,
        TableCreate(table_name="Table 1"),
    )
    db.commit()

    updated = update_table(
        db,
        restaurant.id,
        table.id,
        TableUpdate(table_name="VIP Table", is_active=False),
    )
    db.commit()

    assert updated.table_name == "VIP Table"
    assert updated.is_active is False


def test_delete_table(db, restaurant):
    table = create_table(
        db,
        restaurant.id,
        TableCreate(table_name="Table 1"),
    )
    db.commit()

    delete_table(db, restaurant.id, table.id)
    db.commit()

    with pytest.raises(TableNotFoundError):
        get_table(db, restaurant.id, table.id)


def test_duplicate_table_name(db, restaurant):
    create_table(db, restaurant.id, TableCreate(table_name="Table 1"))
    db.commit()

    with pytest.raises(IntegrityError):
        create_table(
            db,
            restaurant.id,
            TableCreate(table_name="Table 1"),
        )

    db.rollback()


def test_cannot_delete_table_with_existing_order(db, restaurant):
    table = create_table(
        db,
        restaurant.id,
        TableCreate(table_name="Table 1"),
    )
    db.commit()

    order = Order(
        restaurant_id=restaurant.id,
        table_id=table.id,
        order_no=1,
        order_date=date.today(),
        public_token="test-public-token",
        idempotency_key="test-idempotency-key",
        customer_name="Test Customer",
        customer_phone="+919876543210",
        payment_method="CASH",
        subtotal=Decimal("500.00"),
        gst_amount=Decimal("25.00"),
        total_amount=Decimal("525.00"),
    )

    db.add(order)
    db.commit()

    with pytest.raises(IntegrityError):
        delete_table(db, restaurant.id, table.id)

    db.rollback()

    # Verify that the table still exists.
    existing_table = get_table(db, restaurant.id, table.id)
    assert existing_table.id == table.id

    # Verify that the order history is preserved.
    existing_order = db.get(Order, order.id)
    assert existing_order is not None
    assert existing_order.table_id == table.id
