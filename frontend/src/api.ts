// All API calls live here (team rule). Same-origin `/api` (Vite proxies to FastAPI); cookie session.
import type {
  CityDetail,
  City,
  GuideLine,
  Location,
  Me,
  Neighborhood,
  Passport,
  StampResult,
  User,
} from "./types";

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
    credentials: "include",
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

const post = <T>(path: string, data?: unknown) =>
  request<T>(path, { method: "POST", body: data === undefined ? undefined : JSON.stringify(data) });

export const getHealth = () => request<{ status: string; app: string }>("/health");
export const getMe = () => request<Me>("/me");
export const signUp = (d: { email: string; password: string; display_name: string }) =>
  post<{ user: User }>("/auth/signup", d);
export const signIn = (d: { email: string; password: string }) => post<{ user: User }>("/auth/login", d);
export const signOut = () => post<void>("/auth/logout");

export const getCities = () => request<City[]>("/cities");
export const getCity = (slug: string) => request<CityDetail>(`/cities/${slug}`);
export const getNeighborhood = (slug: string) => request<Neighborhood>(`/neighborhoods/${slug}`);
export const getLocation = (slug: string) => request<Location>(`/locations/${slug}`);

export const collectStamp = (location_id: number, method: "button" | "gps" = "button") =>
  post<StampResult>("/stamps", { location_id, method });
export const getPassport = () => request<Passport>("/passport");

export const getGuideLines = (context?: string, ref?: string | null) => {
  const q = new URLSearchParams();
  if (context) q.set("context", context);
  if (ref) q.set("ref", ref);
  return request<GuideLine[]>(`/guide-lines?${q.toString()}`);
};
