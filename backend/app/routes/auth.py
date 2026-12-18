from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config import settings
from app.db import get_db
from app.deps import COOKIE_NAME, current_user_optional
from app.models import Stamp, User
from app.schemas import LoginIn, MeOut, SignupIn, UserEnvelope, UserOut
from app.security import create_token, hash_password, verify_password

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
    email = body.email.strip().lower()
    taken = "That email is already registered. Sign in instead."
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status_code=409, detail=taken)
    user = User(
        email=email, display_name=body.display_name.strip(), password_hash=hash_password(body.password)
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail=taken) from None
    _set_cookie(response, user.id)
    return {"user": user}


@router.post("/auth/login", response_model=UserEnvelope)
def login(body: LoginIn, response: Response, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email.strip().lower()))
    if user is None or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Email or password is not right. Try again.")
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
