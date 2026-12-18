import pytest

from app.seed import seed


def test_cities_and_detail(client):
    cities = client.get("/api/cities").json()
    assert any(c["slug"] == "baltimore" and c["status"] == "live" for c in cities)
    detail = client.get("/api/cities/baltimore").json()
    assert detail["neighborhoods"] and detail["neighborhoods"][0]["locations"]
    orders = [n["order"] for n in detail["neighborhoods"]]
    assert orders == sorted(orders)


def test_city_404(client):
    assert client.get("/api/cities/nowhere").status_code == 404


def test_neighborhood(client):
    n = client.get("/api/neighborhoods/federal-hill").json()
    assert n["city_slug"] == "baltimore"
    assert all(loc["neighborhood_slug"] == "federal-hill" for loc in n["locations"])
    assert client.get("/api/neighborhoods/nope").status_code == 404


def test_location_detail_and_nearby_extras_first(client):
    loc = client.get("/api/locations/broadway-market").json()
    assert "collected_at" not in loc
    assert loc["neighborhood"]["slug"] == loc["neighborhood_slug"]
    assert len(loc["nearby"]) == 2
    assert all(n["id"] != loc["id"] and not n["is_must_see"] for n in loc["nearby"])
    assert loc["nearby"][0]["slug"] == "pier-six-pavilion"
    assert client.get("/api/locations/nope").status_code == 404


def test_guide_lines(client):
    allv = client.get("/api/guide-lines").json()
    welcome = client.get("/api/guide-lines", params={"context": "welcome"}).json()
    assert welcome and len(welcome) < len(allv)
    assert all(g["context"] == "welcome" for g in welcome)
    one = client.get("/api/guide-lines", params={"context": "welcome", "ref": "returning"}).json()
    assert len(one) == 1 and one[0]["ref"] == "returning"


def test_health(client):
    assert client.get("/api/health").json()["status"] == "ok"


def test_cors_has_no_credentials(client):
    r = client.options(
        "/api/cities",
        headers={"Origin": "http://localhost:5173", "Access-Control-Request-Method": "GET"},
    )
    assert r.headers["access-control-allow-origin"] in ("http://localhost:5173", "*")
    assert "access-control-allow-credentials" not in r.headers


def test_seed_is_idempotent(client):
    first = seed()
    assert seed() == first
    assert set(first) == {"cities", "neighborhoods", "locations", "guide_lines"}


def test_late_location_appears_in_neighborhood(client):
    seed(include_late=True)
    hood = client.get("/api/neighborhoods/federal-hill").json()
    assert "late-addition-test-spot" in [loc["slug"] for loc in hood["locations"]]
    assert "late-addition-test-spot" in str(client.get("/api/cities/baltimore").json())


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("post", "/api/auth/login"),
        ("post", "/api/auth/signup"),
        ("get", "/api/me"),
        ("post", "/api/stamps"),
        ("get", "/api/passport"),
    ],
)
def test_removed_endpoints_are_404(client, method, path):
    assert getattr(client, method)(path).status_code == 404
