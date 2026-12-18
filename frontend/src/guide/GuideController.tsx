import { useEffect } from "react";

import { GUIDE_SLEEP_MS } from "../tokens/motion";
import { useUI } from "../state/store";
import type { GuideState } from "../types";

/**
 * How long a transient pose lasts before Mabel settles back to idle (ms).
 * Idle and sleepy are resting states and have no timeout of their own.
 */
export const RETURN_TO_IDLE_MS: Partial<Record<GuideState, number>> = {
  greet: 2500,
  "point-left": 2500,
  "point-right": 2500,
  celebrate: 2500,
  tip: 5000,
};

/** User activity that counts as "someone is here" (wakes Mabel, restarts the sleep timer). */
const ACTIVITY_EVENTS = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart", "scroll"] as const;
const MOVE_THROTTLE_MS = 400;

/**
 * Pure transition rules, kept separate so they are trivial to test.
 *  - a transient pose returns to idle after its timeout
 *  - idle falls asleep once the user has been inactive for `sleepMs`
 *  - any activity wakes sleepy Mabel to idle
 */
export function nextState(
  state: GuideState,
  event: { type: "timeout" } | { type: "activity" } | { type: "idle-too-long" },
): GuideState {
  switch (event.type) {
    case "timeout":
      return state in RETURN_TO_IDLE_MS ? "idle" : state;
    case "activity":
      return state === "sleepy" ? "idle" : state;
    case "idle-too-long":
      return state === "idle" ? "sleepy" : state;
  }
}

/**
 * The single guide state machine. It only reads and writes `useUI().guide.state`; scenes drive Mabel with
 * `say(text, state)` / `setGuideState(state)` and never need to know about timers.
 * Mount it once (Guide.tsx does) via `useGuideController()` or `<GuideController />`.
 */
export function useGuideController(sleepMs: number = GUIDE_SLEEP_MS): void {
  useEffect(() => {
    let lastActivity = Date.now();
    let lastMove = 0;
    let returnTimer: number | undefined;
    let sleepTimer: number | undefined;

    const get = () => useUI.getState().guide.state;
    const set = (s: GuideState) => {
      if (get() !== s) useUI.getState().setGuideState(s);
    };

    const armSleep = () => {
      window.clearTimeout(sleepTimer);
      if (get() !== "idle") return;
      const wait = Math.max(0, lastActivity + sleepMs - Date.now());
      sleepTimer = window.setTimeout(() => set(nextState(get(), { type: "idle-too-long" })), wait);
    };

    const onState = (state: GuideState) => {
      window.clearTimeout(returnTimer);
      const ms = RETURN_TO_IDLE_MS[state];
      if (ms) returnTimer = window.setTimeout(() => set(nextState(get(), { type: "timeout" })), ms);
      armSleep();
    };

    const onActivity = (e: Event) => {
      const now = Date.now();
      if (e.type === "pointermove") {
        if (now - lastMove < MOVE_THROTTLE_MS) return;
        lastMove = now;
      }
      lastActivity = now;
      if (get() === "sleepy") set(nextState("sleepy", { type: "activity" }));
      else armSleep();
    };

    let prev = get();
    onState(prev);
    const unsub = useUI.subscribe((s) => {
      if (s.guide.state === prev) return;
      prev = s.guide.state;
      onState(prev);
    });
    ACTIVITY_EVENTS.forEach((t) => window.addEventListener(t, onActivity, { passive: true, capture: true }));

    return () => {
      unsub();
      window.clearTimeout(returnTimer);
      window.clearTimeout(sleepTimer);
      ACTIVITY_EVENTS.forEach((t) => window.removeEventListener(t, onActivity, { capture: true }));
    };
  }, [sleepMs]);
}

/** Component form of the controller, for mounting anywhere without a hook call. Renders nothing. */
export function GuideController() {
  useGuideController();
  return null;
}
