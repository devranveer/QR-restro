
from decimal import Decimal

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database.base import Base
from app.models.restaurant import Restaurant
from app.models.table import RestaurantTable
from app.models.category import MenuCategory
from app.models.menu_item import MenuItem
from app.services.public_menu import (
    PublicTableNotFoundError,
    get_public_menu,
)


@pytest.fixture
def db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    test_tables = [
        Restaurant.__table__,
        RestaurantTable.__table__,
        MenuCategory.__table__,
        MenuItem.__table__,
    ]

    Base.metadata.create_all(engine, tables=test_tables)

    TestingSession = sessionmaker(
        bind=engine,
        autoflush=False,
        autocommit=False,
    )

    session = TestingSession()

    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(
            engine,
            tables=list(reversed(test_tables)),
        )
        engine.dispose()


def create_restaurant(db, is_active=True):
    restaurant = Restaurant(
        name="Test Restaurant",
        address="Test Address",
        gst_percentage=Decimal("5.00"),
        is_active=is_active,
    )
    db.add(restaurant)
    db.flush()
    return restaurant


def create_table(db, restaurant, is_active=True):
    table = RestaurantTable(
        restaurant_id=restaurant.id,
        table_name="Table 1",
        public_code="test-public-code",
        is_active=is_active,
    )
    db.add(table)
    db.flush()
    return table


def test_invalid_qr_code(db):
    with pytest.raises(PublicTableNotFoundError):
        get_public_menu(db, "invalid-code")


def test_inactive_table(db):
    restaurant = create_restaurant(db)
    create_table(db, restaurant, is_active=False)
    db.commit()

    with pytest.raises(PublicTableNotFoundError):
        get_public_menu(db, "test-public-code")


def test_inactive_restaurant(db):
    restaurant = create_restaurant(db, is_active=False)
    create_table(db, restaurant)
    db.commit()

    with pytest.raises(PublicTableNotFoundError):
        get_public_menu(db, "test-public-code")


def test_menu_filters_unavailable_items_and_inactive_categories(db):
    restaurant = create_restaurant(db)
    create_table(db, restaurant)

    active_category = MenuCategory(
        restaurant_id=restaurant.id,
        name="Main Course",
        description="Main dishes",
        display_order=1,
        is_active=True,
    )

    inactive_category = MenuCategory(
        restaurant_id=restaurant.id,
        name="Old Menu",
        description="Inactive category",
        display_order=2,
        is_active=False,
    )

    db.add_all([active_category, inactive_category])
    db.flush()

    available_item = MenuItem(
        restaurant_id=restaurant.id,
        category_id=active_category.id,
        name="Paneer Tikka",
        description="Fresh paneer",
        price=Decimal("250.00"),
        is_veg=True,
        is_available=True,
    )

    unavailable_item = MenuItem(
        restaurant_id=restaurant.id,
        category_id=active_category.id,
        name="Unavailable Dish",
        description=None,
        price=Decimal("180.00"),
        is_veg=True,
        is_available=False,
    )

    inactive_category_item = MenuItem(
        restaurant_id=restaurant.id,
        category_id=inactive_category.id,
        name="Hidden Dish",
        description=None,
        price=Decimal("150.00"),
        is_veg=True,
        is_available=True,
    )

    db.add_all([
        available_item,
        unavailable_item,
        inactive_category_item,
    ])
    db.commit()

    result = get_public_menu(db, "test-public-code")

    assert result["restaurant"]["name"] == "Test Restaurant"
    assert result["table"]["table_name"] == "Table 1"

    assert len(result["categories"]) == 1

    category = result["categories"][0]
    assert category["name"] == "Main Course"

    assert len(category["items"]) == 1
    assert category["items"][0].name == "Paneer Tikka"
