from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import models, schemas
from app.db import get_db
from app.deps import current_user_optional
from app.geo import haversine_km

router = APIRouter(prefix="/api", tags=["content"])


def summary(loc: models.Location) -> schemas.LocationSummary:
    return schemas.LocationSummary(
        id=loc.id, slug=loc.slug, name=loc.name, category=loc.category, teaser=loc.teaser,
        is_must_see=loc.is_must_see, map_x=loc.map_x, map_y=loc.map_y, hero_image=loc.hero_image,
        stamp_art=loc.stamp_art, neighborhood_slug=loc.neighborhood.slug,
    )


def neighborhood_out(hood: models.Neighborhood) -> schemas.Neighborhood:
    locs = sorted(hood.locations, key=lambda x: x.name)
    return schemas.Neighborhood(
        slug=hood.slug, name=hood.name, tagline=hood.tagline, map_shape=hood.map_shape,
        color_token=hood.color_token, order=hood.order, city_slug=hood.city.slug,
        locations=[summary(x) for x in locs],
    )


def _city(city: models.City) -> dict:
    return {k: getattr(city, k) for k in ("slug", "name", "lat", "lng", "status", "source")}


@router.get("/cities", response_model=list[schemas.City])
def list_cities(db: Session = Depends(get_db)):
    return [_city(c) for c in db.scalars(select(models.City).order_by(models.City.id))]


@router.get("/cities/{slug}", response_model=schemas.CityDetail)
def get_city(slug: str, db: Session = Depends(get_db)):
    city = db.scalar(select(models.City).filter_by(slug=slug))
    if city is None:
        raise HTTPException(status_code=404, detail="We could not find that city.")
    hoods = [neighborhood_out(h) for h in city.neighborhoods]
    return {**_city(city), "neighborhoods": hoods}


@router.get("/neighborhoods/{slug}", response_model=schemas.Neighborhood)
def get_neighborhood(slug: str, db: Session = Depends(get_db)):
    hood = db.scalar(select(models.Neighborhood).filter_by(slug=slug))
    if hood is None:
        raise HTTPException(status_code=404, detail="We could not find that neighborhood.")
    return neighborhood_out(hood)


@router.get("/locations/{slug}", response_model=schemas.Location)
def get_location(
    slug: str, db: Session = Depends(get_db), user: models.User | None = Depends(current_user_optional)
):
    loc = db.scalar(select(models.Location).filter_by(slug=slug))
    if loc is None:
        raise HTTPException(status_code=404, detail="We could not find that place.")
    others = db.scalars(select(models.Location).where(models.Location.id != loc.id)).all()
    # Nearby row (spec M5): the 6 extra non-must-see spots are seeded for it, so they come first (closest
    # first), then the nearest must-see spots fill any gap.
    others.sort(key=lambda o: (o.is_must_see, haversine_km(loc.lat, loc.lng, o.lat, o.lng), o.name))
    collected_at = None
    if user is not None:
        stamp = db.scalar(select(models.Stamp).filter_by(user_id=user.id, location_id=loc.id))
        collected_at = stamp.collected_at if stamp else None
    hood = loc.neighborhood
    return schemas.Location(
        **summary(loc).model_dump(),
        description=loc.description, highlights=loc.highlights or [], guide_tip=loc.guide_tip,
        address=loc.address, hours_text=loc.hours_text, website_url=loc.website_url,
        lat=loc.lat, lng=loc.lng, source=loc.source,
        neighborhood=schemas.NeighborhoodRef(slug=hood.slug, name=hood.name, color_token=hood.color_token),
        nearby=[summary(o) for o in others[:2]],
        collected_at=collected_at,
    )
