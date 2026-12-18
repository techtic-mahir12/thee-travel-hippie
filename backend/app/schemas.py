"""Pydantic response and request shapes. Mirrors docs/api-contract.md."""

from pydantic import BaseModel, ConfigDict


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
