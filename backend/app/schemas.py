"""Pydantic response and request shapes. Mirrors docs/api-contract.md."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: str
    display_name: str


class SignupIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=200)
    display_name: str = Field(min_length=1, max_length=120)


class LoginIn(BaseModel):
    email: str
    password: str


class UserEnvelope(BaseModel):
    user: UserOut


class MeOut(BaseModel):
    user: UserOut | None
    stamp_count: int


class LocationSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    slug: str
    name: str
    category: str
    teaser: str
    is_must_see: bool
    map_x: float
    map_y: float
    hero_image: str | None
    stamp_art: str
    neighborhood_slug: str


class NeighborhoodRef(BaseModel):
    slug: str
    name: str
    color_token: str


class Location(LocationSummary):
    description: str
    highlights: list[str]
    guide_tip: str
    address: str
    hours_text: str
    website_url: str | None
    lat: float
    lng: float
    source: str
    neighborhood: NeighborhoodRef
    nearby: list[LocationSummary]
    collected_at: datetime | None


class Neighborhood(BaseModel):
    slug: str
    name: str
    tagline: str
    map_shape: str
    color_token: str
    order: int
    city_slug: str
    locations: list[LocationSummary]


class City(BaseModel):
    slug: str
    name: str
    lat: float
    lng: float
    status: str
    source: str


class CityDetail(City):
    neighborhoods: list[Neighborhood]


class GuideLine(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    context: str
    ref: str | None
    text: str
    animation_state: str


class StampIn(BaseModel):
    location_id: int
    method: Literal["button", "gps"] = "button"


class StampResult(BaseModel):
    id: int
    location_id: int
    collected_at: datetime
    method: str
    already_collected: bool
    stamp_count: int
    neighborhood_complete: bool
    next_location: LocationSummary | None


class PassportSlot(BaseModel):
    location: LocationSummary
    collected_at: datetime | None


class PassportNeighborhood(BaseModel):
    slug: str
    name: str
    color_token: str
    order: int
    collected: int
    total: int
    complete: bool
    slots: list[PassportSlot]


class Passport(BaseModel):
    display_name: str
    stamp_count: int
    total_must_see: int
    neighborhoods: list[PassportNeighborhood]
