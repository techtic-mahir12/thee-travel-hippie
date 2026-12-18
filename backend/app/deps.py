"""Shared dependencies: current user from the session cookie."""

from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import User
from app.security import read_token

COOKIE_NAME = "session"


def current_user_optional(request: Request, db: Session = Depends(get_db)) -> User | None:
    token = request.cookies.get(COOKIE_NAME)
    user_id = read_token(token) if token else None
    return db.get(User, user_id) if user_id else None


def current_user_required(user: User | None = Depends(current_user_optional)) -> User:
    if user is None:
        raise HTTPException(status_code=401, detail="Please sign in to do that.")
    return user
