import os

# Tests use SQLite unless TEST_DATABASE_URL is set. Set before the app imports settings.
os.environ["APP_ENV"] = "local"
os.environ["DATABASE_URL"] = os.environ.get("TEST_DATABASE_URL", "sqlite:///./test_poc.db")

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.db import Base, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.seed import seed  # noqa: E402


@pytest.fixture()
def client():
    """Fresh, seeded test database and a cookie-keeping client for every test."""
    assert engine.url.drivername.startswith("sqlite") or os.environ.get("TEST_DATABASE_URL")
    Base.metadata.drop_all(bind=engine)
    seed()
    with TestClient(app) as c:
        yield c


def new_client() -> TestClient:
    """A second client with its own cookie jar."""
    return TestClient(app)


def signup(c: TestClient, email: str = "a@example.com", password: str = "long-password-1"):
    return c.post("/api/auth/signup", json={"email": email, "password": password, "display_name": "Ann"})
