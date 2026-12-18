import { useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import * as api from "../api";
import { LIVE_CITY, usePassportStore } from "../state/passportStore";
import { useUI } from "../state/store";
import type { GuideState, Passport } from "../types";

export const keys = {
  cities: ["cities"] as const,
  city: (slug: string) => ["city", slug] as const,
  neighborhood: (slug: string) => ["neighborhood", slug] as const,
  location: (slug: string) => ["location", slug] as const,
  guide: (context?: string, ref?: string | null) => ["guide", context ?? "", ref ?? ""] as const,
};

export const useCities = () => useQuery({ queryKey: keys.cities, queryFn: api.getCities });
export const useCity = (slug: string) => useQuery({ queryKey: keys.city(slug), queryFn: () => api.getCity(slug) });
// `enabled: !!slug` so callers like the TopBar can pass "" without firing a 404 request.
export const useNeighborhood = (slug: string) =>
  useQuery({ queryKey: keys.neighborhood(slug), queryFn: () => api.getNeighborhood(slug), enabled: !!slug });
export const useLocation = (slug: string) =>
  useQuery({ queryKey: keys.location(slug), queryFn: () => api.getLocation(slug), enabled: !!slug });

/**
 * The passport, computed in the browser: the city's must-see locations (from the API) plus the stamps saved in
 * this browser (state/passportStore.ts). No accounts. Same shape the passport screens always used.
 */
export function usePassport() {
  const city = useCity(LIVE_CITY);
  const stamps = usePassportStore((s) => s.stamps);
  const data = useMemo<Passport | undefined>(() => {
    if (!city.data) return undefined;
    const neighborhoods = [...city.data.neighborhoods]
      .sort((a, b) => a.order - b.order)
      .map((n) => {
        const slots = n.locations
          .filter((l) => l.is_must_see)
          .map((l) => ({ location: l, collected_at: stamps[l.slug]?.collected_at ?? null }));
        const collected = slots.filter((x) => x.collected_at).length;
        return {
          slug: n.slug,
          name: n.name,
          color_token: n.color_token,
          order: n.order,
          collected,
          total: slots.length,
          complete: slots.length > 0 && collected === slots.length,
          slots,
        };
      });
    return {
      display_name: "Traveler",
      stamp_count: neighborhoods.reduce((sum, n) => sum + n.collected, 0),
      total_must_see: neighborhoods.reduce((sum, n) => sum + n.total, 0),
      neighborhoods,
    };
  }, [city.data, stamps]);
  return { data, isLoading: city.isLoading, isError: city.isError, refetch: city.refetch };
}

/** How many stamps this browser has (every stamp, must-see or not). */
export const useStampCount = () => usePassportStore((s) => Object.keys(s.stamps).length);

/** Ids of the locations stamped in this browser. Use for the pins' "collected" state. */
export function useCollectedIds(): Set<number> {
  const city = useCity(LIVE_CITY).data;
  const stamps = usePassportStore((s) => s.stamps);
  return useMemo(() => {
    const ids = new Set<number>();
    city?.neighborhoods.forEach((n) => n.locations.forEach((l) => stamps[l.slug] && ids.add(l.id)));
    return ids;
  }, [city, stamps]);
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
