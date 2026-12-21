
import pytest

from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.database.base import Base

# Import all models so SQLAlchemy registers every table.
import app.models


# Build a separate URL using the existing PostgreSQL credentials.
database_url = make_url(settings.DATABASE_URL)

TEST_DATABASE_NAME = "qr_restro_test"

test_database_url = database_url.set(
    database=TEST_DATABASE_NAME
)

# Safety check: never create or delete tables in the main database.
assert test_database_url.database == TEST_DATABASE_NAME

test_engine = create_engine(
    test_database_url,
    pool_pre_ping=True,
)


TestingSessionLocal = sessionmaker(
    bind=test_engine,
    autoflush=False,
    autocommit=False,
)


@pytest.fixture
def db():
    Base.metadata.create_all(bind=test_engine)

    session = TestingSessionLocal()

    try:
        yield session
    finally:
        session.rollback()
        session.close()

        Base.metadata.drop_all(bind=test_engine)
