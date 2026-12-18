// All API calls live here (team rule). Same-origin `/api` (Vite proxies to FastAPI). Read-only: there are no
// accounts, logins or server-side stamps; the passport lives in the browser (state/passportStore.ts).
import type { City, CityDetail, GuideLine, Location, Neighborhood } from "./types";

const BASE_URL: string = import.meta.env.VITE_API_URL ?? "";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE_URL}/api${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    // FastAPI sends a string for our own errors and a list of field errors for 422 validation.
    const detail =
      typeof body?.detail === "string"
        ? body.detail
        : Array.isArray(body?.detail) && body.detail[0]?.msg
          ? String(body.detail[0].msg).replace(/^Value error, /, "")
          : "Something went wrong. Try again.";
    throw new ApiError(res.status, detail);
  }
  return body as T;
}

export const getHealth = () => request<{ status: string; app: string }>("/health");

export const getCities = () => request<City[]>("/cities");
export const getCity = (slug: string) => request<CityDetail>(`/cities/${slug}`);
export const getNeighborhood = (slug: string) => request<Neighborhood>(`/neighborhoods/${slug}`);
export const getLocation = (slug: string) => request<Location>(`/locations/${slug}`);


export const getGuideLines = (context?: string, ref?: string | null) => {
  const q = new URLSearchParams();
  if (context) q.set("context", context);
  if (ref) q.set("ref", ref);
  return request<GuideLine[]>(`/guide-lines?${q.toString()}`);
};
