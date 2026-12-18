import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";

import { checkInAdapter } from "../adapters/checkin";
import * as api from "../api";
import { LIVE_CITY, usePassportStore } from "../state/passportStore";
import { useUI } from "../state/store";
import type { CityDetail, GuideLine, Location, LocationSummary, StampResult } from "../types";
import { keys } from "./data";

/** How long the first-stamp cheer stays up before the guide points to the next spot. */
const FIRST_STAMP_CHEER_MS = 3200;

export type StampTarget = Pick<Location, "id" | "slug" | "name" | "stamp_art">;

const pick = (lines: GuideLine[]): GuideLine | undefined => lines[Math.floor(Math.random() * lines.length)];

const mapDistance = (a: LocationSummary, b: LocationSummary) => Math.hypot(a.map_x - b.map_x, a.map_y - b.map_y);

/**
 * The stamp flow. There are no accounts: a tap saves the stamp in this browser (state/passportStore.ts) at once,
 * and what the guide says next is worked out here from the city data (the spec's two rules):
 *  - neighborhood complete: every must-see in it is stamped;
 *  - suggest next: the nearest uncollected must-see in the same neighborhood.
 */
export function useCollectStamp() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);

  const lines = useCallback(
    async (ref: string | null, context = "stamp") => {
      try {
        return await qc.fetchQuery({
          queryKey: keys.guide(context, ref),
          queryFn: () => api.getGuideLines(context, ref),
          staleTime: 5 * 60_000,
        });
      } catch {
        return [];
      }
    },
    [qc],
  );

  const collect = useCallback(
    async (target: StampTarget) => {
      if (busy) return;
      const ui = useUI.getState();
      setBusy(true);
      let result: StampResult;
      let hoodSlug = "";
      try {
        await checkInAdapter.prove(); // button today; GPS or QR later (adapters/checkin.ts)
        const city = await qc.fetchQuery({
          queryKey: keys.city(LIVE_CITY),
          queryFn: () => api.getCity(LIVE_CITY),
          staleTime: 60_000,
        });
        const here = city.neighborhoods.flatMap((n) => n.locations).find((l) => l.slug === target.slug);
        if (!here) throw new Error("We could not find that place. Reload and try again.");
        const hood = city.neighborhoods.find((n) => n.slug === here.neighborhood_slug) as CityDetail["neighborhoods"][number];
        hoodSlug = hood.slug;

        const { isNew } = usePassportStore.getState().add(target.slug, checkInAdapter.method);
        const stamps = usePassportStore.getState().stamps;
        const mustSee = hood.locations.filter((l) => l.is_must_see);
        const left = mustSee.filter((l) => !stamps[l.slug] && l.slug !== here.slug);
        left.sort((a, b) => mapDistance(here, a) - mapDistance(here, b) || a.name.localeCompare(b.name));
        result = {
          already_collected: !isNew,
          stamp_count: Object.keys(stamps).length,
          neighborhood_complete: mustSee.length > 0 && mustSee.every((l) => stamps[l.slug]),
          next_location: left[0] ?? null,
        };
      } catch (err) {
        ui.toast(err instanceof Error ? err.message : "That stamp didn't save. Try again.", "error");
        const l = (await lines("error"))[0];
        if (l) ui.say(l.text, l.animation_state);
        setBusy(false);
        return;
      }
      setBusy(false);

      if (result.already_collected) {
        ui.toast("You already have this stamp", "info");
        const l = (await lines("already"))[0];
        if (l) ui.say(l.text, l.animation_state);
        return;
      }

      ui.toast("Stamp collected", "success");
      ui.pulseStamp();
      ui.setCelebration({ stampArt: target.stamp_art, name: target.name });
      // The press already played here: mark it seen so the passport doesn't replay it on the next visit.
      try {
        const seen = JSON.parse(sessionStorage.getItem("passport-seen-stamps") ?? "null") as number[] | null;
        if (seen && !seen.includes(target.id)) {
          sessionStorage.setItem("passport-seen-stamps", JSON.stringify([...seen, target.id]));
        }
      } catch {
        /* private mode: the passport may replay the press once, harmless */
      }

      // Spec rule "suggest next": after EVERY stamp the guide points to the nearest uncollected must-see in the
      // same neighborhood. The very first stamp gets its own cheer first, then the pointer follows.
      const next = result.next_location;
      const pointToNext = async () => {
        if (!next) return;
        const l = pick(await lines("next"));
        if (l) useUI.getState().say(l.text.replace("{next}", next.name), "point-right");
      };
      if (result.stamp_count === 1 && !result.neighborhood_complete) {
        const first = pick(await lines("first"));
        if (first) {
          ui.say(first.text, "celebrate");
          if (next) window.setTimeout(pointToNext, FIRST_STAMP_CHEER_MS);
          return;
        }
      }
      if (result.neighborhood_complete) {
        const l = pick(await lines(`${hoodSlug}:complete`, "neighborhood"));
        if (l) return ui.say(l.text, "celebrate");
      }
      if (next) {
        await pointToNext();
        return;
      }
      const generic = pick((await lines(null)).filter((x) => x.ref === null));
      if (generic) ui.say(generic.text, "celebrate");
    },
    [busy, qc, lines],
  );

  return { collect, busy };
}
