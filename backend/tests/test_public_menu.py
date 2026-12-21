
import uuid
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.database.connection import get_db
from app.services.public_menu import PublicTableNotFoundError


@pytest.fixture
def client():
    def override_get_db():
        yield None

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()


def valid_menu_response():
    return {
        "restaurant": {
            "id": uuid.uuid4(),
            "name": "Test Restaurant",
            "address": "Test Address",
            "gst_percentage": Decimal("5.00"),
        },
        "table": {
            "table_name": "Table 1",
        },
        "categories": [],
    }


def test_invalid_qr_code_returns_404(client, monkeypatch):
    def mock_get_menu(db, public_code):
        raise PublicTableNotFoundError(
            "Invalid or inactive table QR code."
        )

    monkeypatch.setattr(
        "app.routers.public.menu.get_public_menu",
        mock_get_menu,
    )

    response = client.get("/public/t/invalid-code")

    assert response.status_code == 404
    assert response.json()["detail"] == (
        "Invalid or inactive table QR code."
    )


def test_inactive_table_returns_404(client, monkeypatch):
    def mock_get_menu(db, public_code):
        raise PublicTableNotFoundError(
            "Invalid or inactive table QR code."
        )

    monkeypatch.setattr(
        "app.routers.public.menu.get_public_menu",
        mock_get_menu,
    )

    response = client.get("/public/t/inactive-table-code")

    assert response.status_code == 404


def test_inactive_restaurant_returns_404(client, monkeypatch):
    def mock_get_menu(db, public_code):
        raise PublicTableNotFoundError(
            "Restaurant is inactive or unavailable."
        )

    monkeypatch.setattr(
        "app.routers.public.menu.get_public_menu",
        mock_get_menu,
    )

    response = client.get("/public/t/inactive-restaurant-code")

    assert response.status_code == 404
    assert response.json()["detail"] == (
        "Restaurant is inactive or unavailable."
    )


def test_valid_qr_code_returns_menu(client, monkeypatch):
    expected_menu = valid_menu_response()

    def mock_get_menu(db, public_code):
        assert public_code == "valid-test-code"
        return expected_menu

    monkeypatch.setattr(
        "app.routers.public.menu.get_public_menu",
        mock_get_menu,
    )

    response = client.get("/public/t/valid-test-code")

    assert response.status_code == 200
    assert response.json()["restaurant"]["name"] == "Test Restaurant"
    assert response.json()["table"]["table_name"] == "Table 1"
    assert response.json()["categories"] == []
