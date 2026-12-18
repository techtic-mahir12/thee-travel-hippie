import type { ComponentType } from "react";

import type { GuideState } from "../types";

/**
 * The art layer of the guide, as an adapter interface.
 *
 * Everything that decides WHEN Mabel does something (GuideController, the store, Guide.tsx) only knows this
 * contract: "given a GuideState, draw the character in that pose". `MabelSvg` is the SVG + CSS implementation.
 * To move to Rive later, write a `MabelRive` component with the same props whose body feeds `state` into a
 * state machine input (`rive.stateMachineInputs(...).find(i => i.name === "state").value = index`), then change
 * the single `GuideCharacter` export in `guide/index.ts`. No controller, store or layout code changes.
 */
export interface GuideArtProps {
  state: GuideState;
  /** "face" is a tight crop used for the minimized avatar. */
  crop?: "full" | "face";
  className?: string;
}

export type GuideArt = ComponentType<GuideArtProps>;

/** Every state the art must support (also drives the design-system gallery). */
export const GUIDE_STATES: readonly GuideState[] = [
  "idle",
  "greet",
  "point-left",
  "point-right",
  "celebrate",
  "tip",
  "sleepy",
] as const;

export const GUIDE_STATE_LABEL: Record<GuideState, string> = {
  idle: "Idle",
  greet: "Greet",
  "point-left": "Point left",
  "point-right": "Point right",
  celebrate: "Celebrate",
  tip: "Tip",
  sleepy: "Sleepy",
};
