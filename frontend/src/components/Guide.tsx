import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

import { GuideCharacter, useGuideController } from "../guide";
import { useUI } from "../state/store";
import { reducedTransition, spring } from "../tokens/motion";
import { SpeechBubble } from "./SpeechBubble";

/** How long a message stays open before the bubble tucks itself away (the avatar always stays). */
const BUBBLE_MS = 7000;

function useShortViewport(): boolean {
  const query = "(max-height: 520px)";
  const [short, setShort] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setShort(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return short;
}

/**
 * Mabel + her speech bubble, fixed bottom-left. Contract: any scene calls `useUI().say(text, state)`; this
 * renders it. It never covers a primary button: character is at most 88px on phones, the bubble is capped at
 * 16rem, auto-tucks after 7 s and is hidden outright on very short viewports. Only its own controls take
 * pointer events. The sr-only copy keeps the message available to screen readers when the bubble is tucked.
 */
export function Guide() {
  useGuideController();
  const { text, state, minimized } = useUI((s) => s.guide);
  const setMinimized = useUI((s) => s.setGuideMinimized);
  const reduced = useReducedMotion();
  const short = useShortViewport();
  const [bubbleOpen, setBubbleOpen] = useState(true);

  // A new message opens the bubble, then it tucks away on its own.
  useEffect(() => {
    if (!text) return;
    setBubbleOpen(true);
    const t = window.setTimeout(() => setBubbleOpen(false), BUBBLE_MS);
    return () => window.clearTimeout(t);
  }, [text]);

  const showBubble = !!text && bubbleOpen && !short && !minimized;

  return (
    <div
      data-guide-state={state}
      className="pointer-events-none fixed z-40 flex items-end gap-1"
      style={{
        bottom: "calc(env(safe-area-inset-bottom, 0px) + 0.75rem)",
        left: "calc(env(safe-area-inset-left, 0px) + 0.75rem)",
        maxWidth: "calc(100vw - 1.5rem)",
      }}
    >
      {minimized ? (
        <motion.button
          type="button"
          aria-label="Show guide"
          aria-pressed={false}
          onClick={() => setMinimized(false)}
          className="pointer-events-auto relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-full bg-paper shadow-paper ring-2 ring-ink"
          initial={reduced ? { opacity: 0 } : { scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={reduced ? reducedTransition : spring.pin}
          whileTap={reduced ? undefined : { scale: 0.92 }}
        >
          <GuideCharacter state={state} crop="face" className="size-12" />
        </motion.button>
      ) : (
        <>
          <motion.div
            className="relative w-[88px] shrink-0 md:w-[104px]"
            initial={reduced ? { opacity: 0 } : { y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={reduced ? reducedTransition : spring.sheet}
          >
            <GuideCharacter state={state} className="w-full" />
            {text && !showBubble && !short && (
              <button
                type="button"
                aria-label="Show guide message"
                onClick={() => setBubbleOpen(true)}
                className="pointer-events-auto absolute inset-x-3 inset-y-6 rounded-full"
              />
            )}
            <button
              type="button"
              aria-label="Hide guide"
              aria-pressed
              onClick={() => setMinimized(true)}
              className="pointer-events-auto absolute -right-3 -top-3 grid size-11 place-items-center"
            >
              <span
                aria-hidden
                className="grid size-6 place-items-center rounded-full bg-paper text-sm font-bold leading-none text-ink shadow-paper ring-2 ring-ink"
              >
                –
              </span>
            </button>
          </motion.div>
          <div aria-live="polite" className="mb-3 min-w-0" style={{ maxWidth: "min(16rem, calc(100vw - 8.5rem))" }}>
            {showBubble ? (
              <motion.div
                key={text}
                className="pointer-events-auto"
                initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.82, x: -10 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                transition={reduced ? reducedTransition : spring.pin}
                style={{ transformOrigin: "left bottom" }}
              >
                <SpeechBubble tail="left">{text}</SpeechBubble>
              </motion.div>
            ) : (
              text && !minimized && <span className="sr-only">{text}</span>
            )}
          </div>
        </>
      )}
      {minimized && text && (
        <span aria-live="polite" className="sr-only">
          {text}
        </span>
      )}
    </div>
  );
}
