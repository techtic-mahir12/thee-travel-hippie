from fastapi import APIRouter, Depends, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.adapters.auth import get_auth_adapter
from app.config import settings
from app.db import get_db
from app.deps import COOKIE_NAME, current_user_optional
from app.models import Stamp, User
from app.schemas import LoginIn, MeOut, SignupIn, UserEnvelope, UserOut
from app.security import create_token

router = APIRouter(prefix="/api", tags=["auth"])


def _set_cookie(response: Response, user_id: int) -> None:
    response.set_cookie(
        COOKIE_NAME,
        create_token(user_id),
        max_age=settings.session_days * 86400,
        httponly=True,
        samesite="lax",
        secure=settings.app_env != "local",
        path="/",
    )


@router.post("/auth/signup", status_code=201, response_model=UserEnvelope)
def signup(body: SignupIn, response: Response, db: Session = Depends(get_db)):
    user = get_auth_adapter().register(
        db, email=body.email, password=body.password, display_name=body.display_name
    )
    _set_cookie(response, user.id)
    return {"user": user}


@router.post("/auth/login", response_model=UserEnvelope)
def login(body: LoginIn, response: Response, db: Session = Depends(get_db)):
    user = get_auth_adapter().authenticate(db, email=body.email, password=body.password)
    _set_cookie(response, user.id)
    return {"user": user}


@router.post("/auth/logout", status_code=204)
def logout() -> Response:
    response = Response(status_code=204)
    response.delete_cookie(COOKIE_NAME, path="/")
    return response


@router.get("/me", response_model=MeOut)
def me(user: User | None = Depends(current_user_optional), db: Session = Depends(get_db)):
    if user is None:
        return MeOut(user=None, stamp_count=0)
    count = db.scalar(select(func.count()).select_from(Stamp).where(Stamp.user_id == user.id)) or 0
    return MeOut(user=UserOut.model_validate(user), stamp_count=count)
