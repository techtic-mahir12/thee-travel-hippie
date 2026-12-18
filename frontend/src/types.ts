// Mirrors docs/api-contract.md. Keep in sync with the backend.

export interface User {
  id: number;
  email: string;
  display_name: string;
}

export interface City {
  slug: string;
  name: string;
  lat: number;
  lng: number;
  status: "live" | "coming_soon";
  source: string;
}

export interface LocationSummary {
  id: number;
  slug: string;
  name: string;
  category: string;
  teaser: string;
  is_must_see: boolean;
  map_x: number;
  map_y: number;
  hero_image: string | null;
  stamp_art: string;
  neighborhood_slug: string;
}

export interface Neighborhood {
  slug: string;
  name: string;
  tagline: string;
  map_shape: string;
  color_token: string;
  order: number;
  city_slug: string;
  locations: LocationSummary[];
}

export interface CityDetail extends City {
  neighborhoods: Neighborhood[];
}

export interface Location extends LocationSummary {
  description: string;
  highlights: string[];
  guide_tip: string;
  address: string;
  hours_text: string;
  website_url: string | null;
  lat: number;
  lng: number;
  source: string;
  neighborhood: { slug: string; name: string; color_token: string };
  nearby: LocationSummary[];
  collected_at: string | null;
}

export interface GuideLine {
  id: number;
  context: "welcome" | "city" | "neighborhood" | "location" | "stamp";
  ref: string | null;
  text: string;
  animation_state: GuideState;
}

export type GuideState = "idle" | "greet" | "point-left" | "point-right" | "celebrate" | "tip" | "sleepy";

export interface StampResult {
  id: number;
  location_id: number;
  collected_at: string;
  method: "button" | "gps";
  already_collected: boolean;
  stamp_count: number;
  neighborhood_complete: boolean;
  next_location: LocationSummary | null;
}

export interface PassportNeighborhood {
  slug: string;
  name: string;
  color_token: string;
  order: number;
  collected: number;
  total: number;
  complete: boolean;
  slots: { location: LocationSummary; collected_at: string | null }[];
}

export interface Passport {
  display_name: string;
  stamp_count: number;
  total_must_see: number;
  neighborhoods: PassportNeighborhood[];
}

export interface Me {
  user: User | null;
  stamp_count: number;
}
