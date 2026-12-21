
from datetime import datetime, timezone
from types import SimpleNamespace
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.core.auth import get_current_admin
from app.database.connection import get_db
from app.routers.admin import table as table_router
from app.services.table import TableNotFoundError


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
def sample_table(restaurant_id):
    now = datetime.now(timezone.utc)

    return SimpleNamespace(
        id=uuid4(),
        table_name="Table 1",
        public_code="test-public-code",
        is_active=True,
        created_at=now,
        updated_at=now,
        restaurant_id=restaurant_id,
    )


def test_create_table(
    authenticated_client,
    monkeypatch,
    restaurant_id,
    sample_table,
):
    monkeypatch.setattr(
        table_router,
        "get_restaurant_id",
        lambda db: restaurant_id,
    )

    monkeypatch.setattr(
        table_router,
        "create_table",
        lambda db, restaurant_id, data: sample_table,
    )

    response = authenticated_client.post(
        "/admin/tables",
        json={"table_name": "Table 1"},
    )

    assert response.status_code == 201
    assert response.json()["table_name"] == "Table 1"
    assert response.json()["public_code"] == "test-public-code"


def test_list_tables(
    authenticated_client,
    monkeypatch,
    restaurant_id,
    sample_table,
):
    monkeypatch.setattr(
        table_router,
        "get_restaurant_id",
        lambda db: restaurant_id,
    )

    monkeypatch.setattr(
        table_router,
        "list_tables",
        lambda db, restaurant_id: [sample_table],
    )

    response = authenticated_client.get("/admin/tables")

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["table_name"] == "Table 1"


def test_get_single_table(
    authenticated_client,
    monkeypatch,
    restaurant_id,
    sample_table,
):
    monkeypatch.setattr(
        table_router,
        "get_restaurant_id",
        lambda db: restaurant_id,
    )

    monkeypatch.setattr(
        table_router,
        "get_table",
        lambda db, restaurant_id, table_id: sample_table,
    )

    response = authenticated_client.get(
        f"/admin/tables/{sample_table.id}"
    )

    assert response.status_code == 200
    assert response.json()["id"] == str(sample_table.id)


def test_get_missing_table(
    authenticated_client,
    monkeypatch,
    restaurant_id,
):
    monkeypatch.setattr(
        table_router,
        "get_restaurant_id",
        lambda db: restaurant_id,
    )

    def mock_get_table(db, restaurant_id, table_id):
        raise TableNotFoundError("Table not found.")

    monkeypatch.setattr(
        table_router,
        "get_table",
        mock_get_table,
    )

    response = authenticated_client.get(
        f"/admin/tables/{uuid4()}"
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Table not found."


def test_update_table(
    authenticated_client,
    monkeypatch,
    restaurant_id,
    sample_table,
):
    monkeypatch.setattr(
        table_router,
        "get_restaurant_id",
        lambda db: restaurant_id,
    )

    def mock_update_table(db, restaurant_id, table_id, data):
        sample_table.table_name = data.table_name
        sample_table.is_active = data.is_active
        return sample_table

    monkeypatch.setattr(
        table_router,
        "update_table",
        mock_update_table,
    )

    response = authenticated_client.patch(
        f"/admin/tables/{sample_table.id}",
        json={
            "table_name": "VIP Table",
            "is_active": False,
        },
    )

    assert response.status_code == 200
    assert response.json()["table_name"] == "VIP Table"
    assert response.json()["is_active"] is False


def test_update_missing_table(
    authenticated_client,
    monkeypatch,
    restaurant_id,
):
    monkeypatch.setattr(
        table_router,
        "get_restaurant_id",
        lambda db: restaurant_id,
    )

    def mock_update_table(db, restaurant_id, table_id, data):
        raise TableNotFoundError("Table not found.")

    monkeypatch.setattr(
        table_router,
        "update_table",
        mock_update_table,
    )

    response = authenticated_client.patch(
        f"/admin/tables/{uuid4()}",
        json={"table_name": "VIP Table"},
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Table not found."


def test_delete_table(
    authenticated_client,
    monkeypatch,
    restaurant_id,
    sample_table,
):
    monkeypatch.setattr(
        table_router,
        "get_restaurant_id",
        lambda db: restaurant_id,
    )

    monkeypatch.setattr(
        table_router,
        "delete_table",
        lambda db, restaurant_id, table_id: None,
    )

    response = authenticated_client.delete(
        f"/admin/tables/{sample_table.id}"
    )

    assert response.status_code == 204


def test_delete_missing_table(
    authenticated_client,
    monkeypatch,
    restaurant_id,
):
    monkeypatch.setattr(
        table_router,
        "get_restaurant_id",
        lambda db: restaurant_id,
    )

    def mock_delete_table(db, restaurant_id, table_id):
        raise TableNotFoundError("Table not found.")

    monkeypatch.setattr(
        table_router,
        "delete_table",
        mock_delete_table,
    )

    response = authenticated_client.delete(
        f"/admin/tables/{uuid4()}"
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Table not found."


def test_unauthenticated_request_returns_401(client):
    response = client.get("/admin/tables")

    assert response.status_code == 401
    assert response.json()["detail"] == "Authentication required."
