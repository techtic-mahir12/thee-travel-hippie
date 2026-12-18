import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";

import * as api from "../api";
import { keys, useMe, useRefreshSession } from "./data";
import { useUI } from "../state/store";
import type { GuideLine, Location, StampResult } from "../types";

export type StampTarget = Pick<Location, "id" | "slug" | "name" | "stamp_art">;

const pick = (lines: GuideLine[]): GuideLine | undefined => lines[Math.floor(Math.random() * lines.length)];

/**
 * The stamp flow, shared by the Location screen and the sign-up sheet.
 * Guest: remember the stamp and open sign-up. Signed in: collect with an optimistic UI.
 */
export function useCollectStamp() {
  const qc = useQueryClient();
  const me = useMe();
  const refresh = useRefreshSession();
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

  /** Run the real API call for a signed-in user. */
  const run = useCallback(
    async (target: StampTarget) => {
      const ui = useUI.getState();
      const prev = qc.getQueryData<Location>(keys.location(target.slug));
      setBusy(true);
      if (prev && !prev.collected_at) {
        qc.setQueryData<Location>(keys.location(target.slug), { ...prev, collected_at: new Date().toISOString() });
      }
      let result: StampResult;
      try {
        result = await api.collectStamp(target.id, "button");
      } catch (err) {
        if (prev) qc.setQueryData(keys.location(target.slug), prev);
        ui.toast(err instanceof Error ? err.message : "That stamp didn't save. Try again.", "error");
        const err_lines = await lines("error");
        const l = err_lines[0];
        if (l) ui.say(l.text, l.animation_state);
        setBusy(false);
        return;
      }
      setBusy(false);
      refresh();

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

      if (result.stamp_count === 1 && !result.neighborhood_complete) {
        const first = pick(await lines("first"));
        if (first) return ui.say(first.text, "celebrate");
      }
      if (result.neighborhood_complete) {
        const nb = prev?.neighborhood.slug ?? qc.getQueryData<Location>(keys.location(target.slug))?.neighborhood.slug;
        const l = nb ? pick(await lines(`${nb}:complete`, "neighborhood")) : undefined;
        if (l) return ui.say(l.text, "celebrate");
      }
      if (result.next_location) {
        const l = pick(await lines("next"));
        if (l) return ui.say(l.text.replace("{next}", result.next_location.name), "point-right");
      }
      const generic = pick((await lines(null)).filter((x) => x.ref === null));
      if (generic) ui.say(generic.text, "celebrate");
    },
    [qc, lines, refresh],
  );

  /** Button handler. Guests are sent to sign-up with the stamp kept in memory. */
  const collect = useCallback(
    async (target: StampTarget) => {
      if (busy) return;
      if (me.data?.user) return run(target);
      const ui = useUI.getState();
      ui.setPendingStamp({ locationId: target.id, locationSlug: target.slug, locationName: target.name });
      ui.openAuth("signup");
      const l = (await lines("signup"))[0];
      if (l) ui.say(l.text, l.animation_state);
    },
    [busy, me.data?.user, run, lines],
  );

  return { collect, run, busy };
}
