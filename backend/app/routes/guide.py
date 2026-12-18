from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import models, schemas
from app.db import get_db

router = APIRouter(prefix="/api", tags=["guide"])


@router.get("/guide-lines", response_model=list[schemas.GuideLine])
def guide_lines(context: str | None = None, ref: str | None = None, db: Session = Depends(get_db)):
    query = select(models.GuideLine).order_by(models.GuideLine.id)
    if context:
        query = query.where(models.GuideLine.context == context)
    if ref:
        query = query.where(models.GuideLine.ref == ref)
    return list(db.scalars(query))
