from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import models, schemas
from app.db import get_db
from app.deps import current_user_required
from app.routes.content import summary

router = APIRouter(prefix="/api", tags=["passport"])


@router.get("/passport", response_model=schemas.Passport)
def passport(user: models.User = Depends(current_user_required), db: Session = Depends(get_db)):
    mine = db.scalars(select(models.Stamp).filter_by(user_id=user.id))
    stamps = {s.location_id: s.collected_at for s in mine}
    hoods = db.scalars(
        select(models.Neighborhood).order_by(models.Neighborhood.order, models.Neighborhood.name)
    )
    out, total, collected_total = [], 0, 0
    for hood in hoods:
        locs = sorted((x for x in hood.locations if x.is_must_see), key=lambda x: x.name)
        slots = [schemas.PassportSlot(location=summary(x), collected_at=stamps.get(x.id)) for x in locs]
        got = sum(1 for s in slots if s.collected_at)
        total += len(slots)
        collected_total += got
        out.append(
            schemas.PassportNeighborhood(
                slug=hood.slug, name=hood.name, color_token=hood.color_token, order=hood.order,
                collected=got, total=len(slots), complete=bool(slots) and got == len(slots), slots=slots,
            )
        )
    return schemas.Passport(
        display_name=user.display_name, stamp_count=len(stamps), total_must_see=total, neighborhoods=out
    )
