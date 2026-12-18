import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { GuideCharacter, useGuideController } from "../guide";
import { coversContent } from "../guide/collision";
import { useUI } from "../state/store";
import { reducedTransition, spring } from "../tokens/motion";
import { SpeechBubble } from "./SpeechBubble";

/** How long a message stays open before the bubble tucks itself away (the avatar always stays). */
const BUBBLE_MS = 7000;
/** After the visitor taps to bring Mabel back, she stays out even over controls for this long. */
const PIN_MS = 7000;
const CHECK_MS = 400;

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
 * Mabel + her speech bubble, fixed bottom-left. Contract: any scene calls `useUI().say(text, state)`.
 *
 * Spec M7, "the guide never blocks a button", is enforced live (guide/collision.ts, checked on scroll, resize and
 * every 400 ms while content loads):
 * - the bubble opens on its own only when it would not cover a control or text; otherwise Mabel shows an unread
 *   dot and the message opens when tapped (the visitor chose to read it);
 * - when Mabel herself would sit on a control or text (long pages scroll content under her), she ducks off the left edge
 *   and leaves a slim tab in the page margin; tapping it brings her back for a few seconds.
 * The bubble auto-tucks after 7 s and is hidden on very short viewports. The sr-only copy keeps every message
 * available to screen readers.
 */
export function Guide() {
  useGuideController();
  const { text, state, minimized } = useUI((s) => s.guide);
  const setMinimized = useUI((s) => s.setGuideMinimized);
  const reduced = useReducedMotion();
  const short = useShortViewport();

  const [bubbleOpen, setBubbleOpen] = useState(true);
  const [blocked, setBlocked] = useState(true);
  const [forced, setForced] = useState(false);
  const [seen, setSeen] = useState(false);
  const [ducked, setDucked] = useState(false);
  const [pinned, setPinned] = useState(false);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const homeRef = useRef<HTMLDivElement>(null); // Mabel's resting box; never transformed, so it measures true

  // A new message opens the bubble, then it tucks away on its own.
  useEffect(() => {
    if (!text) return;
    setBubbleOpen(true);
    setForced(false);
    setSeen(false);
    const t = window.setTimeout(() => setBubbleOpen(false), BUBBLE_MS);
    return () => window.clearTimeout(t);
  }, [text]);

  // A message opened by tap also tucks itself away again.
  useEffect(() => {
    if (!forced) return;
    const t = window.setTimeout(() => {
      setBubbleOpen(false);
      setForced(false);
    }, BUBBLE_MS);
    return () => window.clearTimeout(t);
  }, [forced]);

  // Brought back by tap: stay visible for a while, then duck again if still in the way.
  useEffect(() => {
    if (!pinned) return;
    const t = window.setTimeout(() => setPinned(false), PIN_MS);
    return () => window.clearTimeout(t);
  }, [pinned]);

  const want = !!text && bubbleOpen && !short && !minimized;

  const check = useCallback(() => {
    const home = homeRef.current?.getBoundingClientRect();
    // Duck for controls AND text: a fixed companion sitting on a paragraph makes it unreadable too.
    setDucked(!pinned && !!home && coversContent(home));
    if (want && !forced && bubbleRef.current) setBlocked(coversContent(bubbleRef.current.getBoundingClientRect()));
  }, [pinned, want, forced]);

  // First measurement before paint so nothing flashes over content.
  useLayoutEffect(() => {
    if (!minimized) check();
  }, [check, minimized, text]);

  useEffect(() => {
    if (minimized) return;
    let raf = 0;
    const later = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(check);
    };
    const iv = window.setInterval(later, CHECK_MS);
    window.addEventListener("scroll", later, true);
    window.addEventListener("resize", later);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(iv);
      window.removeEventListener("scroll", later, true);
      window.removeEventListener("resize", later);
    };
  }, [check, minimized]);

  const showBubble = want && !ducked && (forced || !blocked);
  useEffect(() => {
    if (showBubble) setSeen(true);
  }, [showBubble]);
  const unread = !!text && !seen && !showBubble && !minimized && !short;
  const openMessage = () => {
    setPinned(true);
    setBubbleOpen(true);
    setForced(true);
  };

  if (minimized) {
    return (
      <div data-guide data-guide-state={state} className="pointer-events-none fixed z-40" style={cornerStyle}>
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
        {text && (
          <span aria-live="polite" className="sr-only">
            {text}
          </span>
        )}
      </div>
    );
  }

  return (
    <>
      <div
        data-guide
        data-guide-state={state}
        className="pointer-events-none fixed z-40 flex items-end gap-1"
        style={{ ...cornerStyle, maxWidth: "calc(100vw - 1.5rem)" }}
      >
        <div ref={homeRef} className="relative w-[88px] shrink-0 md:w-[104px]">
          <motion.div
            data-guide-character
            // Ducked: off the left edge and out of the tab order.
            {...(ducked ? { inert: "" } : {})}
            className="relative w-full"
            initial={reduced ? { opacity: 0 } : { y: 24, opacity: 0 }}
            animate={ducked ? { x: "-130%", opacity: reduced ? 0 : 1, y: 0 } : { x: 0, y: 0, opacity: 1 }}
            transition={reduced ? reducedTransition : spring.sheet}
          >
            <GuideCharacter state={state} className="w-full" />
            {text && !showBubble && !short && (
              <button
                type="button"
                aria-label={unread ? "Mabel has a message: show it" : "Show guide message"}
                onClick={openMessage}
                className="pointer-events-auto absolute inset-x-3 inset-y-6 rounded-full"
              />
            )}
            {unread && <UnreadDot className="-left-1 top-3" reduced={!!reduced} />}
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
        </div>
        <div aria-live="polite" className="mb-3 min-w-0" style={{ maxWidth: "min(16rem, calc(100vw - 8.5rem))" }}>
          {want && (
            // Rendered (but invisible) even when blocked so it can be measured; visible only when clear.
            <motion.div
              key={text}
              ref={bubbleRef}
              data-guide-bubble
              aria-hidden={!showBubble}
              className={showBubble ? "pointer-events-auto" : "pointer-events-none invisible"}
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.82, x: -10 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              transition={reduced ? reducedTransition : spring.pin}
              style={{ transformOrigin: "left bottom" }}
            >
              <SpeechBubble tail="left">{text}</SpeechBubble>
            </motion.div>
          )}
          {!showBubble && text && <span className="sr-only">{text}</span>}
        </div>
      </div>

      {/* Ducked: a slim tab in the left page margin (narrower than every scene's side padding). */}
      <AnimatePresence>
        {ducked && (
          <motion.button
            key="guide-tab"
            type="button"
            data-guide-tab
            aria-label={unread ? "Mabel has a message: show it" : "Show guide"}
            onClick={openMessage}
            className="fixed z-40 h-14 w-3.5 rounded-r-full bg-crab shadow-paper ring-2 ring-ink"
            style={{ left: 0, bottom: "calc(env(safe-area-inset-bottom, 0px) + 1.5rem)" }}
            initial={reduced ? { opacity: 0 } : { x: -16 }}
            animate={reduced ? { opacity: 1 } : { x: 0 }}
            exit={reduced ? { opacity: 0 } : { x: -16 }}
            transition={reduced ? reducedTransition : spring.pin}
          >
            {unread && <UnreadDot className="-left-1 -top-4" reduced={!!reduced} />}
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}

const cornerStyle = {
  bottom: "calc(env(safe-area-inset-bottom, 0px) + 0.75rem)",
  left: "calc(env(safe-area-inset-left, 0px) + 0.75rem)",
};

function UnreadDot({ className, reduced }: { className: string; reduced: boolean }) {
  return (
    <motion.span
      aria-hidden
      className={`pointer-events-none absolute grid size-5 place-items-center rounded-full bg-primary text-[11px] font-bold text-ink ring-2 ring-paper ${className}`}
      initial={reduced ? { opacity: 0 } : { scale: 0 }}
      animate={reduced ? { opacity: 1 } : { scale: [0, 1.25, 1] }}
      transition={reduced ? reducedTransition : { duration: 0.4 }}
    >
      1
    </motion.span>
  );
}
