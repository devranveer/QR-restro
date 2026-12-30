from decimal import Decimal
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.auth import get_current_admin
from app.database.base import Base
from app.database.connection import get_db
from app.main import app
from app.models.restaurant import Restaurant
from app.models.table import RestaurantTable


@pytest.fixture
def db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    tables = [
        Restaurant.__table__,
        RestaurantTable.__table__,
    ]
    Base.metadata.create_all(engine, tables=tables)

    # Minimal SQLite-compatible orders table for outlet order counts.
    with engine.begin() as connection:
        connection.execute(
            text(
                "CREATE TABLE orders ("
                "id CHAR(32) PRIMARY KEY, "
                "restaurant_id CHAR(32) NOT NULL)"
            )
        )

    TestingSession = sessionmaker(
        bind=engine,
        autoflush=False,
        autocommit=False,
    )

    session = TestingSession()

    outlet_a = Restaurant(
        name="Outlet One",
        address="First Street",
        gst_percentage=Decimal("5.00"),
        is_active=True,
    )
    outlet_b = Restaurant(
        name="Outlet Two",
        address="Second Street",
        gst_percentage=Decimal("12.00"),
        is_active=True,
    )
    session.add_all([outlet_a, outlet_b])
    session.commit()
    session.refresh(outlet_a)
    session.refresh(outlet_b)

    yield session, outlet_a, outlet_b

    session.close()
    Base.metadata.drop_all(engine, tables=list(reversed(tables)))
    engine.dispose()


@pytest.fixture
def client(db):
    session, _, _ = db

    def override_get_db():
        yield session

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_admin] = (
        lambda: "owner@example.com"
    )

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()


def test_requires_outlet_header_when_multiple_outlets_exist(client):
    response = client.get("/admin/restaurant")

    assert response.status_code == 409
    assert "Select an outlet" in response.json()["detail"]


def test_selected_outlet_header_returns_matching_outlet(client, db):
    _, outlet_a, outlet_b = db

    response_a = client.get(
        "/admin/restaurant",
        headers={"X-Outlet-ID": str(outlet_a.id)},
    )
    response_b = client.get(
        "/admin/restaurant",
        headers={"X-Outlet-ID": str(outlet_b.id)},
    )

    assert response_a.status_code == 200
    assert response_a.json()["name"] == "Outlet One"
    assert response_b.status_code == 200
    assert response_b.json()["name"] == "Outlet Two"


def test_unknown_outlet_header_returns_404(client):
    response = client.get(
        "/admin/restaurant",
        headers={"X-Outlet-ID": str(uuid4())},
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Outlet not found."


def test_invalid_outlet_header_returns_400(client):
    response = client.get(
        "/admin/restaurant",
        headers={"X-Outlet-ID": "not-a-uuid"},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Invalid outlet id."


def test_list_and_create_outlets(client):
    list_response = client.get("/admin/outlets")
    assert list_response.status_code == 200
    assert len(list_response.json()) == 2

    create_response = client.post(
        "/admin/outlets",
        json={
            "name": "Outlet Three",
            "address": "Third Street",
            "gst_percentage": 5,
        },
    )

    assert create_response.status_code == 201
    assert create_response.json()["name"] == "Outlet Three"
    assert create_response.json()["table_count"] == 0
    assert create_response.json()["order_count"] == 0


def test_update_outlet_settings(client, db):
    _, outlet_a, _ = db

    response = client.patch(
        f"/admin/outlets/{outlet_a.id}",
        json={"name": "Renamed Outlet", "is_active": False},
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Renamed Outlet"
    assert response.json()["is_active"] is False
