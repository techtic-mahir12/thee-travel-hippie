import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import * as api from "../api";
import { useUI } from "../state/store";
import type { GuideState } from "../types";

export const keys = {
  me: ["me"] as const,
  cities: ["cities"] as const,
  city: (slug: string) => ["city", slug] as const,
  neighborhood: (slug: string) => ["neighborhood", slug] as const,
  location: (slug: string) => ["location", slug] as const,
  passport: ["passport"] as const,
  guide: (context?: string, ref?: string | null) => ["guide", context ?? "", ref ?? ""] as const,
};

export const useMe = () => useQuery({ queryKey: keys.me, queryFn: api.getMe, staleTime: 60_000 });
export const useCities = () => useQuery({ queryKey: keys.cities, queryFn: api.getCities });
export const useCity = (slug: string) => useQuery({ queryKey: keys.city(slug), queryFn: () => api.getCity(slug) });
// `enabled: !!slug` so callers like the TopBar can pass "" without firing a 404 request.
export const useNeighborhood = (slug: string) =>
  useQuery({ queryKey: keys.neighborhood(slug), queryFn: () => api.getNeighborhood(slug), enabled: !!slug });
export const useLocation = (slug: string) =>
  useQuery({ queryKey: keys.location(slug), queryFn: () => api.getLocation(slug), enabled: !!slug });

/** Passport needs a signed-in user; guests get `data: undefined` (no request, no 401 noise). */
export function usePassport() {
  const me = useMe();
  return useQuery({
    queryKey: keys.passport,
    queryFn: api.getPassport,
    enabled: !!me.data?.user,
  });
}

/** After sign-in, sign-out or a new stamp: refresh everything that depends on the session. */
export function useRefreshSession() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: keys.me });
    qc.invalidateQueries({ queryKey: keys.passport });
    qc.invalidateQueries({ queryKey: ["location"] });
    qc.invalidateQueries({ queryKey: ["neighborhood"] });
    qc.invalidateQueries({ queryKey: ["city"] });
  };
}

/** Set of location ids the signed-in user has stamped (empty for guests). Use for pin "collected" state. */
export function useCollectedIds(): Set<number> {
  const passport = usePassport().data;
  const ids = new Set<number>();
  passport?.neighborhoods.forEach((n) =>
    n.slots.forEach((s) => s.collected_at && ids.add(s.location.id)),
  );
  return ids;
}

/**
 * Make the guide say a line from the database for this screen (spec: lines come from guide_lines, not code).
 * `fallback` shows if the API has no line. Pass `ref` for per-city / neighborhood / category lines.
 */
export function useGuideLine(
  context: "welcome" | "city" | "neighborhood" | "location" | "stamp",
  ref?: string | null,
  fallback?: { text: string; state?: GuideState },
) {
  const say = useUI((s) => s.say);
  const q = useQuery({ queryKey: keys.guide(context, ref), queryFn: () => api.getGuideLines(context, ref) });
  const line = q.data?.[0];
  useEffect(() => {
    if (line) say(line.text, line.animation_state);
    else if (q.isFetched && fallback) say(fallback.text, fallback.state ?? "tip");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [line?.id, q.isFetched]);
  return line;
}
