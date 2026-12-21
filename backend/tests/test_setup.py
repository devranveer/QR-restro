
import uuid
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.core.config import settings
from app.database.connection import get_db
from app.services.restaurant_setup import RestaurantAlreadySetupError


@pytest.fixture
def client():
    def override_get_db():
        yield None

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()


@pytest.fixture
def setup_secret(monkeypatch):
    monkeypatch.setattr(
        settings,
        "INITIAL_SETUP_SECRET",
        "test-secret-123",
    )


def valid_payload():
    return {
        "restaurant_name": "Test Restaurant",
        "address": "Test Address",
        "gst_percentage": "5.00",
        "owner_name": "Test Owner",
        "owner_email": "owner@example.com",
        "owner_password": "StrongPassword123!",
    }


def test_setup_with_invalid_secret(client, setup_secret, monkeypatch):
    def should_not_run(*args, **kwargs):
        pytest.fail("Setup service should not run with invalid secret")

    monkeypatch.setattr(
        "app.routers.setup.setup_restaurant",
        should_not_run,
    )

    response = client.post(
        "/setup/restaurant",
        json=valid_payload(),
        headers={"X-Setup-Secret": "wrong-secret"},
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Invalid setup secret."


def test_successful_restaurant_setup(client, setup_secret, monkeypatch):
    restaurant_id = uuid.uuid4()

    restaurant = SimpleNamespace(
        id=restaurant_id,
        name="Test Restaurant",
    )

    owner = SimpleNamespace(
        email="owner@example.com",
        role="OWNER",
    )

    def mock_setup(db, data):
        return restaurant, owner

    monkeypatch.setattr(
        "app.routers.setup.setup_restaurant",
        mock_setup,
    )

    response = client.post(
        "/setup/restaurant",
        json=valid_payload(),
        headers={"X-Setup-Secret": "test-secret-123"},
    )

    assert response.status_code == 201
    assert response.json()["restaurant_name"] == "Test Restaurant"
    assert response.json()["owner_email"] == "owner@example.com"
    assert response.json()["role"] == "OWNER"


def test_duplicate_restaurant_setup(client, setup_secret, monkeypatch):
    def mock_setup(db, data):
        raise RestaurantAlreadySetupError()

    monkeypatch.setattr(
        "app.routers.setup.setup_restaurant",
        mock_setup,
    )

    response = client.post(
        "/setup/restaurant",
        json=valid_payload(),
        headers={"X-Setup-Secret": "test-secret-123"},
    )

    assert response.status_code == 409
    assert response.json()["detail"] == (
        "Restaurant setup has already been completed."
    )


def test_setup_without_secret_returns_422(client, setup_secret):
    response = client.post(
        "/setup/restaurant",
        json=valid_payload(),
    )

    assert response.status_code == 422
