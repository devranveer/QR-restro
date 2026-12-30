from datetime import datetime, timezone
from types import SimpleNamespace
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.core.auth import get_current_admin
from app.database.connection import get_db
from app.routers.admin import restaurant as restaurant_router
from app.services.restaurant import RestaurantNotFoundError


class DummyDB:
    def commit(self):
        pass

    def refresh(self, obj):
        pass

    def rollback(self):
        pass


@pytest.fixture
def db():
    return DummyDB()


@pytest.fixture
def client(db):
    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()


@pytest.fixture
def authenticated_client(client):
    app.dependency_overrides[get_current_admin] = (
        lambda: "test@example.com"
    )

    yield client

    app.dependency_overrides.pop(get_current_admin, None)


@pytest.fixture
def restaurant_id():
    return uuid4()


@pytest.fixture
def sample_restaurant(restaurant_id):
    now = datetime.now(timezone.utc)

    return SimpleNamespace(
        id=restaurant_id,
        name="Test Restaurant",
        address="Test Address",
        gstin=None,
        gst_percentage="5.00",
        is_active=True,
        created_at=now,
        updated_at=now,
    )


def test_get_restaurant_settings(
    authenticated_client,
    monkeypatch,
    restaurant_id,
    sample_restaurant,
):
    monkeypatch.setattr(
        restaurant_router,
        "get_restaurant_id",
        lambda db: restaurant_id,
    )
    monkeypatch.setattr(
        restaurant_router,
        "get_restaurant",
        lambda db, rid: sample_restaurant,
    )

    response = authenticated_client.get("/admin/restaurant")

    assert response.status_code == 200
    assert response.json()["name"] == "Test Restaurant"
    assert response.json()["gst_percentage"] == "5.00"


def test_get_missing_restaurant_settings(
    authenticated_client,
    monkeypatch,
    restaurant_id,
):
    monkeypatch.setattr(
        restaurant_router,
        "get_restaurant_id",
        lambda db: restaurant_id,
    )

    def mock_get_restaurant(db, rid):
        raise RestaurantNotFoundError("Restaurant not found.")

    monkeypatch.setattr(
        restaurant_router,
        "get_restaurant",
        mock_get_restaurant,
    )

    response = authenticated_client.get("/admin/restaurant")

    assert response.status_code == 404
    assert response.json()["detail"] == "Restaurant not found."


def test_update_restaurant_settings(
    authenticated_client,
    monkeypatch,
    restaurant_id,
    sample_restaurant,
):
    monkeypatch.setattr(
        restaurant_router,
        "get_restaurant_id",
        lambda db: restaurant_id,
    )

    def mock_update_restaurant(db, rid, data):
        sample_restaurant.name = data.name
        sample_restaurant.gst_percentage = str(data.gst_percentage)
        return sample_restaurant

    monkeypatch.setattr(
        restaurant_router,
        "update_restaurant",
        mock_update_restaurant,
    )

    response = authenticated_client.patch(
        "/admin/restaurant",
        json={
            "name": "Updated Restaurant",
            "gst_percentage": 12.5,
        },
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Updated Restaurant"
    assert response.json()["gst_percentage"] == "12.5"


def test_update_restaurant_settings_invalid_gstin(
    authenticated_client,
    monkeypatch,
    restaurant_id,
):
    monkeypatch.setattr(
        restaurant_router,
        "get_restaurant_id",
        lambda db: restaurant_id,
    )

    response = authenticated_client.patch(
        "/admin/restaurant",
        json={"gstin": "not-a-gstin"},
    )

    assert response.status_code == 422


def test_restaurant_settings_require_authentication(client):
    response = client.get("/admin/restaurant")

    assert response.status_code == 401
    assert response.json()["detail"] == "Authentication required."
