import { motion, useReducedMotion, type Variants } from "framer-motion";
import type { ReactNode } from "react";

import { duration, ease, reducedTransition } from "../tokens/motion";

/**
 * Wrapper every screen renders as its root. Provides the <main> landmark, the shared level-to-level zoom
 * transition (direction aware via AnimatePresence `custom`) and the reduced-motion fade.
 * Scenes that run their own choreography (globe fly-in) can pass `transition="none"`.
 */
export function Scene({
  children,
  className = "",
  transition = "zoom",
  label,
}: {
  children: ReactNode;
  className?: string;
  transition?: "zoom" | "none";
  label?: string;
}) {
  const reduced = useReducedMotion();
  const variants: Variants = reduced
    ? { enter: { opacity: 0 }, show: { opacity: 1 }, leave: { opacity: 0 } }
    : {
        enter: (dir: number) => ({ opacity: 0, scale: dir > 0 ? 1.08 : 0.94 }),
        show: { opacity: 1, scale: 1 },
        leave: (dir: number) => ({ opacity: 0, scale: dir > 0 ? 0.94 : 1.08 }),
      };
  return (
    <motion.main
      id="main"
      tabIndex={-1}
      aria-label={label}
      className={`relative min-h-[100dvh] w-full overflow-hidden outline-none ${className}`}
      variants={transition === "none" ? undefined : variants}
      initial="enter"
      animate="show"
      exit="leave"
      transition={reduced ? reducedTransition : { duration: duration.scene * 0.7, ease: ease.emphasized }}
    >
      {children}
    </motion.main>
  );
}
