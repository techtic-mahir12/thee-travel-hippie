import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

import { duration, ease, spring } from "../tokens/motion";
import { StampArt } from "./passport/StampArt";

/**
 * THE stamp press moment. The stamp drops with a slight tilt, squashes on the paper (spring.stamp), ink blooms,
 * the paper dents and a few marigold specks burst. `onDone` fires after ~1.4 s (0.7 s with reduced motion, fade only).
 * Non-blocking overlay (pointer-events none), never traps focus.
 *
 *   <StampPress open stampArt="stamp-broadway-market" name="Broadway Market" onDone={() => ...} />
 */
const TOTAL_MS = 1400;
const REDUCED_MS = 700;

const SPECKS = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2 + (i % 2 ? 0.25 : -0.1);
  const r = 120 + (i % 3) * 34;
  return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.8, s: 6 + (i % 4) * 2.5, c: i % 3 === 0 ? "var(--color-primary)" : "var(--color-sun)" };
});

export function StampPress({
  open,
  stampArt,
  name,
  onDone,
}: {
  open: boolean;
  stampArt: string;
  name: string;
  onDone: () => void;
}) {
  const reduced = useReducedMotion();
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => done.current(), reduced ? REDUCED_MS : TOTAL_MS);
    return () => window.clearTimeout(t);
  }, [open, reduced]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="stamp-press"
          role="img"
          aria-label={`Stamp collected: ${name}`}
          className="pointer-events-none fixed inset-0 z-[60] grid place-items-center overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: duration.base } }}
          transition={{ duration: duration.quick }}
        >
          <div className="absolute inset-0 bg-night/45" aria-hidden />
          <div className="relative grid size-[min(64vw,260px)] place-items-center" aria-hidden>
            {reduced ? (
              <motion.div
                className="size-full"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: duration.base }}
              >
                <PressedStamp stampArt={stampArt} name={name} />
              </motion.div>
            ) : (
              <>
                {/* paper dent where the stamp lands */}
                <motion.div
                  className="absolute inset-[-6%] rounded-full bg-paper"
                  style={{ boxShadow: "inset 5px 6px 0 rgb(37 22 58 / 0.22), 6px 9px 0 rgb(23 13 40 / 0.35)" }}
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.12, duration: 0.22, ease: ease.emphasized }}
                />
                {/* ink bloom */}
                <motion.div
                  className="absolute inset-[4%] rounded-full"
                  style={{ border: "5px solid var(--color-primary)" }}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: [0.8, 0.95, 1.35], opacity: [0, 0.7, 0] }}
                  transition={{ delay: 0.3, duration: 0.7, times: [0, 0.2, 1], ease: ease.emphasized }}
                />
                {SPECKS.map((p, i) => (
                  <motion.span
                    key={i}
                    className="absolute left-1/2 top-1/2 rounded-full"
                    style={{ width: p.s, height: p.s, marginLeft: -p.s / 2, marginTop: -p.s / 2, background: p.c }}
                    initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                    animate={{ x: p.x, y: p.y, scale: [0, 1.3, 0.4], opacity: [0, 1, 0] }}
                    transition={{ delay: 0.3, duration: 0.75, ease: ease.emphasized }}
                  />
                ))}
                {/* the stamp itself */}
                <motion.div
                  className="relative size-[82%]"
                  initial={{ y: -420, rotate: -16, scale: 1.4, opacity: 0 }}
                  animate={{ y: 0, rotate: -5, scale: [1.4, 0.88, 1], opacity: 1 }}
                  transition={{
                    y: { ...spring.stamp, delay: 0.05 },
                    rotate: { ...spring.stamp, delay: 0.05 },
                    scale: { delay: 0.05, duration: 0.42, times: [0, 0.62, 1], ease: ease.standard },
                    opacity: { duration: 0.1, delay: 0.05 },
                  }}
                >
                  <PressedStamp stampArt={stampArt} name={name} />
                </motion.div>
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/** Art plus a faint misregistered ghost, so the ink feels two-colour printed. */
function PressedStamp({ stampArt, name }: { stampArt: string; name: string }) {
  return (
    <div className="relative size-full">
      <div className="absolute inset-0 translate-x-[3px] translate-y-[2px] opacity-40 mix-blend-multiply" style={{ filter: "hue-rotate(300deg)" }}>
        <StampArt stampArt={stampArt} name={name} className="size-full" />
      </div>
      <StampArt stampArt={stampArt} name={name} className="relative size-full" />
    </div>
  );
}
