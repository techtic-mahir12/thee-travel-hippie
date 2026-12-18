export { GuideController, useGuideController, nextState, RETURN_TO_IDLE_MS } from "./GuideController";
export { GUIDE_STATES, GUIDE_STATE_LABEL } from "./GuideArt";
export type { GuideArt, GuideArtProps } from "./GuideArt";
import { MabelSvg } from "./MabelSvg";
export { MabelSvg };

/** THE swap point: replace with a Rive-backed component of the same props to change the art layer. */
export const GuideCharacter = MabelSvg;
