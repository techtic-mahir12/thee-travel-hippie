"""AuthAdapter (spec, architecture): how a visitor proves who they are.

Today: email and password (`EmailAuth`). Later: Google and Apple. The auth routes only talk to this interface
and set the same session cookie whichever provider authenticated the user. `SOCIAL_PROVIDERS` is what the
sign-up sheet shows (disabled) until the real providers exist.
"""

from typing import Protocol

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import User
from app.security import hash_password, verify_password

SOCIAL_PROVIDERS = [
    {"id": "google", "label": "Google", "enabled": False},
    {"id": "apple", "label": "Apple", "enabled": False},
]

_TAKEN = "That email is already registered. Sign in instead."


class AuthAdapter(Protocol):
    provider: str

    def register(self, db: Session, *, email: str, password: str, display_name: str) -> User: ...

    def authenticate(self, db: Session, *, email: str, password: str) -> User: ...


class EmailAuth:
    provider = "email"

    def register(self, db: Session, *, email: str, password: str, display_name: str) -> User:
        email = email.strip().lower()
        if db.scalar(select(User).where(User.email == email)):
            raise HTTPException(status_code=409, detail=_TAKEN)
        user = User(email=email, display_name=display_name.strip(), password_hash=hash_password(password))
        db.add(user)
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            raise HTTPException(status_code=409, detail=_TAKEN) from None
        return user

    def authenticate(self, db: Session, *, email: str, password: str) -> User:
        user = db.scalar(select(User).where(User.email == email.strip().lower()))
        if user is None or not verify_password(password, user.password_hash):
            raise HTTPException(status_code=401, detail="Email or password is not right. Try again.")
        return user


def get_auth_adapter() -> AuthAdapter:
    """The adapter in use. Social providers would be chosen per request once they exist."""
    return EmailAuth()
