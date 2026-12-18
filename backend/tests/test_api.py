from conftest import new_client, signup

from app.seed import seed


def _hood_must_see(c, slug):
    return [loc for loc in c.get(f"/api/neighborhoods/{slug}").json()["locations"] if loc["is_must_see"]]


def test_guest_me_and_401s(client):
    assert client.get("/api/me").json() == {"user": None, "stamp_count": 0}
    assert client.get("/api/passport").status_code == 401
    r = client.post("/api/stamps", json={"location_id": 1, "method": "button"})
    assert r.status_code == 401
    assert r.json()["detail"]


def test_signup_login_logout(client):
    r = signup(client, "Ann@Example.com")
    assert r.status_code == 201
    assert r.json()["user"]["email"] == "ann@example.com"
    assert "httponly" in r.headers["set-cookie"].lower()
    assert client.get("/api/me").json()["user"]["display_name"] == "Ann"
    assert client.post("/api/auth/logout").status_code == 204
    assert client.get("/api/me").json()["user"] is None
    again = {"email": "ANN@example.com", "password": "long-password-1"}
    assert client.post("/api/auth/login", json=again).status_code == 200


def test_signup_errors(client):
    assert signup(client).status_code == 201
    dup = signup(client, "A@example.com")
    assert dup.status_code == 409
    assert "already registered" in dup.json()["detail"]
    assert signup(client, "b@example.com", "short").status_code == 422
    assert signup(client, "not-an-email").status_code == 422


def test_login_wrong_password(client):
    signup(client)
    r = client.post("/api/auth/login", json={"email": "a@example.com", "password": "nope-nope-nope"})
    assert r.status_code == 401
    assert r.json()["detail"] == "Email or password is not right. Try again."
    unknown = {"email": "x@example.com", "password": "whatever1"}
    assert client.post("/api/auth/login", json=unknown).status_code == 401


def test_cities_and_detail(client):
    cities = client.get("/api/cities").json()
    assert any(c["slug"] == "baltimore" and c["status"] == "live" for c in cities)
    detail = client.get("/api/cities/baltimore").json()
    assert detail["neighborhoods"] and detail["neighborhoods"][0]["locations"]
    orders = [n["order"] for n in detail["neighborhoods"]]
    assert orders == sorted(orders)
    assert client.get("/api/cities/nowhere").status_code == 404


def test_neighborhood(client):
    n = client.get("/api/neighborhoods/federal-hill").json()
    assert n["city_slug"] == "baltimore"
    assert all(loc["neighborhood_slug"] == "federal-hill" for loc in n["locations"])
    assert client.get("/api/neighborhoods/nope").status_code == 404


def test_location_detail_and_nearby(client):
    loc = client.get("/api/locations/broadway-market").json()
    assert loc["collected_at"] is None
    assert len(loc["nearby"]) == 2
    assert all(n["id"] != loc["id"] for n in loc["nearby"])
    assert loc["neighborhood"]["slug"] == loc["neighborhood_slug"]
    assert client.get("/api/locations/nope").status_code == 404


def test_nearby_prefers_the_extra_spots_seeded_for_it(client):
    """Spec M5: the 6 extra non-must-see spots feed the Nearby row; must-see spots only fill gaps."""
    loc = client.get("/api/locations/broadway-market").json()
    extras = [n for n in loc["nearby"] if not n["is_must_see"]]
    assert len(extras) == 2, loc["nearby"]
    # The closest extra comes first (Pier Six Pavilion is the nearest non-must-see to Broadway Market).
    assert loc["nearby"][0]["slug"] == "pier-six-pavilion"


def test_adapters_are_the_swap_points():
    from app.adapters.auth import SOCIAL_PROVIDERS, get_auth_adapter
    from app.adapters.checkin import get_checkin_adapter

    assert get_checkin_adapter("button").method == "button"
    assert get_checkin_adapter("gps").method == "gps"
    assert get_auth_adapter().provider == "email"
    assert [p["id"] for p in SOCIAL_PROVIDERS] == ["google", "apple"]
    assert not any(p["enabled"] for p in SOCIAL_PROVIDERS)


def test_stamps_carry_the_tenant(client):
    from app import models
    from app.db import SessionLocal

    who = {"email": "t@example.com", "password": "longenough1", "display_name": "T"}
    client.post("/api/auth/signup", json=who)
    loc = client.get("/api/locations/broadway-market").json()
    assert client.post("/api/stamps", json={"location_id": loc["id"], "method": "button"}).status_code == 201
    with SessionLocal() as db:
        assert db.query(models.Stamp).first().tenant_id == models.DEFAULT_TENANT


def test_guide_lines(client):
    allv = client.get("/api/guide-lines").json()
    welcome = client.get("/api/guide-lines", params={"context": "welcome"}).json()
    assert welcome and len(welcome) < len(allv)
    assert all(g["context"] == "welcome" for g in welcome)
    one = client.get("/api/guide-lines", params={"context": "welcome", "ref": "returning"}).json()
    assert len(one) == 1 and one[0]["ref"] == "returning"


def test_stamp_idempotent_and_collected_at(client):
    signup(client)
    loc = client.get("/api/locations/broadway-market").json()
    first = client.post("/api/stamps", json={"location_id": loc["id"], "method": "gps"})
    assert first.status_code == 201
    assert first.json()["already_collected"] is False and first.json()["stamp_count"] == 1
    again = client.post("/api/stamps", json={"location_id": loc["id"], "method": "button"})
    assert again.status_code == 200
    body = again.json()
    assert body["already_collected"] is True and body["stamp_count"] == 1
    assert body["id"] == first.json()["id"] and body["method"] == "gps"
    assert client.get("/api/locations/broadway-market").json()["collected_at"] is not None
    assert client.get("/api/me").json()["stamp_count"] == 1


def test_stamp_unknown_location_and_bad_method(client):
    signup(client)
    assert client.post("/api/stamps", json={"location_id": 99999, "method": "button"}).status_code == 404
    assert client.post("/api/stamps", json={"location_id": 1, "method": "teleport"}).status_code == 422


def test_complete_rule_and_next_location(client):
    signup(client)
    must = _hood_must_see(client, "federal-hill")
    assert len(must) >= 2
    results = []
    for loc in must:
        r = client.post("/api/stamps", json={"location_id": loc["id"], "method": "button"}).json()
        results.append(r)
    for r in results[:-1]:
        assert r["neighborhood_complete"] is False
        assert r["next_location"] is not None and r["next_location"]["is_must_see"]
    assert results[-1]["neighborhood_complete"] is True
    assert results[-1]["next_location"] is None
    # A non-must-see stamp never counts toward completeness.
    first = results[0]
    assert first["next_location"]["id"] != first["location_id"]


def test_next_location_is_nearest_uncollected(client):
    from math import hypot

    signup(client)
    must = _hood_must_see(client, "federal-hill")
    full = {m["slug"]: client.get(f"/api/locations/{m['slug']}").json() for m in must}
    start = must[0]
    r = client.post("/api/stamps", json={"location_id": start["id"], "method": "button"}).json()
    s = full[start["slug"]]
    others = [v for k, v in full.items() if k != start["slug"]]
    nearest = min(others, key=lambda o: hypot((o["lat"] - s["lat"]), (o["lng"] - s["lng"]) * 0.78))
    assert r["next_location"]["id"] == nearest["id"]


def test_passport_slots_and_order(client):
    signup(client)
    p = client.get("/api/passport").json()
    orders = [n["order"] for n in p["neighborhoods"]]
    assert orders == sorted(orders)
    assert p["total_must_see"] == sum(n["total"] for n in p["neighborhoods"])
    for n in p["neighborhoods"]:
        names = [s["location"]["name"] for s in n["slots"]]
        assert names == sorted(names)
        assert all(s["location"]["is_must_see"] for s in n["slots"])
        assert n["collected"] == 0 and n["complete"] is False


def test_passport_persists_after_logout_login(client):
    signup(client)
    loc = client.get("/api/locations/broadway-market").json()
    client.post("/api/stamps", json={"location_id": loc["id"], "method": "button"})
    client.post("/api/auth/logout")
    other = new_client()
    creds = {"email": "a@example.com", "password": "long-password-1"}
    assert other.post("/api/auth/login", json=creds).status_code == 200
    p = other.get("/api/passport").json()
    assert p["stamp_count"] == 1 and "broadway-market" in str(p)


def test_seeded_demo_user_has_stamps(client):
    r = client.post("/api/auth/login", json={"email": "demo@travel-poc.test", "password": "explore-demo-1"})
    assert r.status_code == 200
    assert client.get("/api/passport").json()["stamp_count"] == 4


def test_s6_late_location_appears(client):
    signup(client)
    before = client.get("/api/passport").json()["total_must_see"]
    seed(include_late=True)
    hood = client.get("/api/neighborhoods/federal-hill").json()
    assert "late-addition-test-spot" in [loc["slug"] for loc in hood["locations"]]
    p = client.get("/api/passport").json()
    assert p["total_must_see"] == before + 1
    slots = [s for n in p["neighborhoods"] for s in n["slots"]]
    late = [s for s in slots if s["location"]["slug"] == "late-addition-test-spot"]
    assert late and late[0]["collected_at"] is None
    assert "late-addition-test-spot" in str(client.get("/api/cities/baltimore").json())


def test_cors_allows_credentials(client):
    r = client.options(
        "/api/me",
        headers={"Origin": "http://localhost:5173", "Access-Control-Request-Method": "GET"},
    )
    assert r.headers["access-control-allow-origin"] == "http://localhost:5173"
    assert r.headers["access-control-allow-credentials"] == "true"
