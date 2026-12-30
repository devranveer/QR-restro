from decimal import Decimal
from uuid import uuid4

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database.base import Base
from app.models.restaurant import Restaurant
from app.schemas.restaurant import RestaurantUpdate
from app.services.restaurant import (
    RestaurantNotFoundError,
    get_restaurant,
    update_restaurant,
)


@pytest.fixture
def db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    Base.metadata.create_all(engine, tables=[Restaurant.__table__])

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
        Base.metadata.drop_all(engine, tables=[Restaurant.__table__])
        engine.dispose()


def create_restaurant(db):
    restaurant = Restaurant(
        name="Test Restaurant",
        address="Test Address",
        gst_percentage=Decimal("5.00"),
        is_active=True,
    )
    db.add(restaurant)
    db.commit()
    db.refresh(restaurant)
    return restaurant


def test_get_restaurant(db):
    created = create_restaurant(db)

    result = get_restaurant(db, created.id)

    assert result.id == created.id
    assert result.name == "Test Restaurant"


def test_get_missing_restaurant(db):
    with pytest.raises(RestaurantNotFoundError):
        get_restaurant(db, uuid4())


def test_update_restaurant(db):
    created = create_restaurant(db)

    updated = update_restaurant(
        db,
        created.id,
        RestaurantUpdate(
            name="Renamed Restaurant",
            address="New Address",
            gst_percentage=Decimal("12.00"),
            is_active=False,
        ),
    )
    db.commit()

    assert updated.name == "Renamed Restaurant"
    assert updated.address == "New Address"
    assert updated.gst_percentage == Decimal("12.00")
    assert updated.is_active is False


def test_update_missing_restaurant(db):
    with pytest.raises(RestaurantNotFoundError):
        update_restaurant(db, uuid4(), RestaurantUpdate(name="Test"))
