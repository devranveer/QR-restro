from datetime import date, datetime
from decimal import Decimal
from types import SimpleNamespace
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database.base import Base
from app.database.connection import get_db
from app.main import app
from app.models.order_item import OrderItem
from app.models.table import RestaurantTable
from app.services.public_order import build_order_tracking_response


@pytest.fixture
def db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    tables = [
        RestaurantTable.__table__,
        OrderItem.__table__,
    ]
    Base.metadata.create_all(engine, tables=tables)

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
            tables=list(reversed(tables)),
        )
        engine.dispose()


def make_order(table, order_id=None):
    return SimpleNamespace(
        id=order_id or uuid4(),
        table_id=table.id,
        order_no=42,
        order_date=date(2026, 12, 30),
        status="PREPARING",
        payment_status="PENDING",
        total_amount=Decimal("525.00"),
        created_at=datetime(2026, 12, 30, 12, 0, 0),
    )


def test_tracking_response_returns_limited_order_details(db):
    table = RestaurantTable(
        restaurant_id=uuid4(),
        table_name="Table 7",
        public_code="public-code",
    )
    db.add(table)
    db.flush()

    order = make_order(table)

    db.add_all([
        OrderItem(
            order_id=order.id,
            menu_item_id=uuid4(),
            item_name="Paneer Tikka",
            unit_price=Decimal("250.00"),
            quantity=2,
            total_price=Decimal("500.00"),
            notes="Less spicy",
        ),
        OrderItem(
            order_id=order.id,
            menu_item_id=uuid4(),
            item_name="Butter Naan",
            unit_price=Decimal("25.00"),
            quantity=1,
            total_price=Decimal("25.00"),
            notes=None,
        ),
    ])
    db.flush()

    result = build_order_tracking_response(db, order)

    assert result["order_no"] == 42
    assert result["table_name"] == "Table 7"
    assert result["table_code"] == "public-code"
    assert result["status"] == "PREPARING"
    assert result["payment_status"] == "PENDING"
    assert Decimal(result["total_amount"]) == Decimal("525.00")
    assert result["items"] == [
        {"item_name": "Paneer Tikka", "quantity": 2},
        {"item_name": "Butter Naan", "quantity": 1},
    ]

    # Customer-safe payload: no phone, token, notes or internal ids.
    assert "id" not in result
    assert "public_token" not in result
    assert "customer_phone" not in result
    assert "notes" not in result["items"][0]


@pytest.fixture
def client():
    def override_get_db():
        yield None

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()


def test_tracking_unknown_token_returns_404(client, monkeypatch):
    class FakeSession:
        def scalar(self, statement):
            return None

    app.dependency_overrides[get_db] = lambda: FakeSession()

    response = client.get("/public/orders/track/unknown-token")

    assert response.status_code == 404
    assert response.json()["detail"] == (
        "Order not found. Please check your tracking link."
    )


def test_tracking_endpoint_returns_order_status(client, monkeypatch):
    class FakeSession:
        def scalar(self, statement):
            return object()

    app.dependency_overrides[get_db] = lambda: FakeSession()

    monkeypatch.setattr(
        "app.routers.public.order.build_order_tracking_response",
        lambda db, order: {
            "order_no": 42,
            "order_date": date(2026, 12, 30),
            "table_name": "Table 7",
            "table_code": "public-code",
            "status": "PREPARING",
            "payment_status": "PENDING",
            "total_amount": Decimal("525.00"),
            "created_at": datetime(2026, 12, 30, 12, 0, 0),
            "items": [
                {"item_name": "Paneer Tikka", "quantity": 2},
            ],
        },
    )

    response = client.get("/public/orders/track/valid-token")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "PREPARING"
    assert body["items"] == [{"item_name": "Paneer Tikka", "quantity": 2}]
