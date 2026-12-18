"""Load data/seed/*.json into the database. Idempotent: safe to run many times.

Run with `make seed`. `--late` also loads data/seed/planted/late_location.json (used by the S6 test).
"""

import json
import sys
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app import models
from app.db import Base, SessionLocal, engine
from app.security import hash_password

SEED_DIR = Path(__file__).resolve().parents[2] / "data" / "seed"

CITY_FIELDS = ("name", "lat", "lng", "status", "source")
NEIGHBORHOOD_FIELDS = ("name", "tagline", "map_shape", "color_token", "order", "source")
LOCATION_FIELDS = (
    "name", "category", "teaser", "description", "highlights", "guide_tip", "address", "hours_text",
    "website_url", "lat", "lng", "map_x", "map_y", "hero_image", "stamp_art", "is_must_see", "source",
)


def _read(name: str) -> list[dict]:
    return json.loads((SEED_DIR / name).read_text(encoding="utf-8"))


def _upsert(db: Session, model, where: dict, values: dict):
    row = db.scalar(select(model).filter_by(**where))
    if row is None:
        row = model(**where)
        db.add(row)
    for key, value in values.items():
        setattr(row, key, value)
    return row


def load_cities(db: Session) -> None:
    for item in _read("cities.json"):
        _upsert(db, models.City, {"slug": item["slug"]}, {k: item[k] for k in CITY_FIELDS})
    db.flush()


def load_neighborhoods(db: Session) -> None:
    for item in _read("neighborhoods.json"):
        city = db.scalar(select(models.City).filter_by(slug=item["city"]))
        values = {k: item[k] for k in NEIGHBORHOOD_FIELDS} | {"city_id": city.id}
        _upsert(db, models.Neighborhood, {"slug": item["slug"]}, values)
    db.flush()


def load_locations(db: Session, items: list[dict]) -> None:
    for item in items:
        hood = db.scalar(select(models.Neighborhood).filter_by(slug=item["neighborhood"]))
        values = {k: item[k] for k in LOCATION_FIELDS} | {"neighborhood_id": hood.id}
        _upsert(db, models.Location, {"slug": item["slug"]}, values)
    db.flush()


def load_guide_lines(db: Session) -> None:
    for item in _read("guide_lines.json"):
        where = {"context": item["context"], "ref": item["ref"], "text": item["text"]}
        values = {"animation_state": item["animation_state"], "source": item["source"]}
        _upsert(db, models.GuideLine, where, values)
    db.flush()


def load_users(db: Session) -> None:
    for item in _read("users.json"):
        user = db.scalar(select(models.User).filter_by(email=item["email"]))
        if user is None:
            user = models.User(
                email=item["email"],
                display_name=item["display_name"],
                password_hash=hash_password(item["password"]),
            )
            db.add(user)
            db.flush()
        for stamp in item.get("stamps", []):
            loc = db.scalar(select(models.Location).filter_by(slug=stamp["location"]))
            where = {"user_id": user.id, "location_id": loc.id}
            _upsert(db, models.Stamp, where, {"method": stamp["method"]})
    db.flush()


def remove_late() -> None:
    """Delete the planted S6 location (and any stamps on it) so tests can start from a clean seed."""
    late = json.loads((SEED_DIR / "planted" / "late_location.json").read_text("utf-8"))
    with SessionLocal() as db:
        for item in late:
            loc = db.scalar(select(models.Location).filter_by(slug=item["slug"]))
            if loc is not None:
                db.query(models.Stamp).filter_by(location_id=loc.id).delete()
                db.delete(loc)
        db.commit()


def seed(include_late: bool = False) -> dict[str, int]:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        load_cities(db)
        load_neighborhoods(db)
        load_locations(db, _read("locations.json"))
        if include_late:
            load_locations(db, json.loads((SEED_DIR / "planted" / "late_location.json").read_text("utf-8")))
        load_guide_lines(db)
        load_users(db)
        db.commit()
        return {
            "cities": db.query(models.City).count(),
            "neighborhoods": db.query(models.Neighborhood).count(),
            "locations": db.query(models.Location).count(),
            "guide_lines": db.query(models.GuideLine).count(),
            "users": db.query(models.User).count(),
            "stamps": db.query(models.Stamp).count(),
        }


if __name__ == "__main__":
    if "--remove-late" in sys.argv:
        Base.metadata.create_all(bind=engine)
        remove_late()
        print("Removed planted late location.")
        sys.exit(0)
    counts = seed(include_late="--late" in sys.argv)
    print("Seeded:", ", ".join(f"{k}={v}" for k, v in counts.items()))
