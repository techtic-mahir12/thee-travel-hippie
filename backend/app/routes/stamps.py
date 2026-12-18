from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import models, schemas
from app.adapters.checkin import get_checkin_adapter
from app.db import get_db
from app.deps import current_user_required
from app.geo import haversine_km
from app.routes.content import summary

router = APIRouter(prefix="/api", tags=["stamps"])


def collected_ids(db: Session, user_id: int) -> set[int]:
    return set(db.scalars(select(models.Stamp.location_id).where(models.Stamp.user_id == user_id)))


def must_see_in(db: Session, neighborhood_id: int) -> list[models.Location]:
    query = select(models.Location).where(
        models.Location.neighborhood_id == neighborhood_id, models.Location.is_must_see.is_(True)
    )
    return list(db.scalars(query))


def next_location(loc: models.Location, must_see: list[models.Location], done: set[int]):
    """Nearest uncollected must-see in the same neighborhood (haversine), else None."""
    left = [m for m in must_see if m.id not in done and m.id != loc.id]
    if not left:
        return None
    return min(left, key=lambda m: (haversine_km(loc.lat, loc.lng, m.lat, m.lng), m.name))


@router.post("/stamps", response_model=schemas.StampResult, status_code=201)
def collect_stamp(
    body: schemas.StampIn,
    response: Response,
    user: models.User = Depends(current_user_required),
    db: Session = Depends(get_db),
):
    loc = db.get(models.Location, body.location_id)
    if loc is None:
        raise HTTPException(status_code=404, detail="We could not find that place.")
    stamp = db.scalar(select(models.Stamp).filter_by(user_id=user.id, location_id=loc.id))
    already = stamp is not None
    if stamp is None:
        get_checkin_adapter(body.method).verify(user, loc)
        stamp = models.Stamp(user_id=user.id, location_id=loc.id, method=body.method)
        db.add(stamp)
        try:
            db.commit()
        except IntegrityError:  # two quick taps raced: treat as already collected
            db.rollback()
            stamp = db.scalar(select(models.Stamp).filter_by(user_id=user.id, location_id=loc.id))
            already = True
    if already:
        response.status_code = 200
    done = collected_ids(db, user.id)
    must_see = must_see_in(db, loc.neighborhood_id)
    nxt = next_location(loc, must_see, done)
    count = db.scalar(select(func.count()).select_from(models.Stamp).where(models.Stamp.user_id == user.id))
    return schemas.StampResult(
        id=stamp.id, location_id=loc.id, collected_at=stamp.collected_at, method=stamp.method,
        already_collected=already, stamp_count=count or 0,
        neighborhood_complete=all(m.id in done for m in must_see),
        next_location=summary(nxt) if nxt else None,
    )
