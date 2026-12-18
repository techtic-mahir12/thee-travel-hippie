"""Database models. Tables are created from these on startup (no migrations in a POC).

Shapes follow the POC spec (TS-2224). `tenant_id` is on every top-level table; one tenant in the POC.
Added beyond the spec's key columns: `source` (honesty rule), `highlights` and `website_url`
(location screen).
"""

from datetime import datetime, timezone

from sqlalchemy import JSON, Boolean, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base

DEFAULT_TENANT = 1


def _now() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    tenant_id: Mapped[int] = mapped_column(Integer, default=DEFAULT_TENANT, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    display_name: Mapped[str] = mapped_column(String(120))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    stamps: Mapped[list["Stamp"]] = relationship(back_populates="user", cascade="all, delete-orphan")


class City(Base):
    __tablename__ = "cities"

    id: Mapped[int] = mapped_column(primary_key=True)
    tenant_id: Mapped[int] = mapped_column(Integer, default=DEFAULT_TENANT, index=True)
    slug: Mapped[str] = mapped_column(String(80), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(120))
    lat: Mapped[float] = mapped_column(Float)
    lng: Mapped[float] = mapped_column(Float)
    status: Mapped[str] = mapped_column(String(20), default="coming_soon")  # live | coming_soon
    source: Mapped[str] = mapped_column(String(20), default="placeholder")

    neighborhoods: Mapped[list["Neighborhood"]] = relationship(
        back_populates="city", order_by="Neighborhood.order"
    )


class Neighborhood(Base):
    __tablename__ = "neighborhoods"

    id: Mapped[int] = mapped_column(primary_key=True)
    tenant_id: Mapped[int] = mapped_column(Integer, default=DEFAULT_TENANT, index=True)
    city_id: Mapped[int] = mapped_column(ForeignKey("cities.id"), index=True)
    slug: Mapped[str] = mapped_column(String(80), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(120))
    tagline: Mapped[str] = mapped_column(String(200))
    map_shape: Mapped[str] = mapped_column(Text)  # SVG path in the city map's viewBox
    color_token: Mapped[str] = mapped_column(String(40))
    order: Mapped[int] = mapped_column(Integer, default=0)
    source: Mapped[str] = mapped_column(String(20), default="placeholder")

    city: Mapped[City] = relationship(back_populates="neighborhoods")
    locations: Mapped[list["Location"]] = relationship(back_populates="neighborhood")


class Location(Base):
    __tablename__ = "locations"

    id: Mapped[int] = mapped_column(primary_key=True)
    tenant_id: Mapped[int] = mapped_column(Integer, default=DEFAULT_TENANT, index=True)
    neighborhood_id: Mapped[int] = mapped_column(ForeignKey("neighborhoods.id"), index=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(200))
    category: Mapped[str] = mapped_column(String(60))
    teaser: Mapped[str] = mapped_column(String(300))
    description: Mapped[str] = mapped_column(Text)
    highlights: Mapped[list] = mapped_column(JSON, default=list)
    guide_tip: Mapped[str] = mapped_column(Text)
    address: Mapped[str] = mapped_column(String(300))
    hours_text: Mapped[str] = mapped_column(String(200), default="Check hours before you go")
    website_url: Mapped[str | None] = mapped_column(String(300), nullable=True)
    lat: Mapped[float] = mapped_column(Float)
    lng: Mapped[float] = mapped_column(Float)
    map_x: Mapped[float] = mapped_column(Float)
    map_y: Mapped[float] = mapped_column(Float)
    hero_image: Mapped[str | None] = mapped_column(String(300), nullable=True)
    stamp_art: Mapped[str] = mapped_column(String(120))
    is_must_see: Mapped[bool] = mapped_column(Boolean, default=False)
    source: Mapped[str] = mapped_column(String(20), default="placeholder")

    neighborhood: Mapped[Neighborhood] = relationship(back_populates="locations")


class Stamp(Base):
    __tablename__ = "stamps"
    __table_args__ = (UniqueConstraint("user_id", "location_id", name="uq_stamp_user_location"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    tenant_id: Mapped[int] = mapped_column(Integer, default=DEFAULT_TENANT, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    location_id: Mapped[int] = mapped_column(ForeignKey("locations.id"), index=True)
    collected_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    method: Mapped[str] = mapped_column(String(20), default="button")  # button | gps

    user: Mapped[User] = relationship(back_populates="stamps")
    location: Mapped[Location] = relationship()


class GuideLine(Base):
    __tablename__ = "guide_lines"

    id: Mapped[int] = mapped_column(primary_key=True)
    tenant_id: Mapped[int] = mapped_column(Integer, default=DEFAULT_TENANT, index=True)
    context: Mapped[str] = mapped_column(String(20), index=True)  # welcome|city|neighborhood|location|stamp
    ref: Mapped[str | None] = mapped_column(String(120), nullable=True, index=True)
    text: Mapped[str] = mapped_column(Text)
    animation_state: Mapped[str] = mapped_column(String(20), default="idle")
    source: Mapped[str] = mapped_column(String(20), default="placeholder")
