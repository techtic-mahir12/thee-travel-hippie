import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect } from "react";

import { useUI } from "../state/store";
import { reducedTransition, spring } from "../tokens/motion";

function ToastItem({ id, message, tone }: { id: number; message: string; tone: "success" | "info" | "error" }) {
  const dismiss = useUI((s) => s.dismissToast);
  const reduced = useReducedMotion();
  useEffect(() => {
    const t = setTimeout(() => dismiss(id), 3800);
    return () => clearTimeout(t);
  }, [id, dismiss]);
  const tones = { success: "bg-water text-white", info: "bg-ink text-paper", error: "bg-primary-deep text-white" };
  return (
    <motion.div
      layout
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={reduced ? reducedTransition : spring.sheet}
      className={`pointer-events-auto rounded-pill px-5 py-3 font-display text-base font-semibold shadow-paper ${tones[tone]}`}
    >
      {message}
    </motion.div>
  );
}

/** Polite live region: every toast is announced to screen readers. */
export function ToastHost() {
  const toasts = useUI((s) => s.toasts);
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-20 z-[60] flex flex-col items-center gap-2 px-4"
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <ToastItem key={t.id} {...t} />
        ))}
      </AnimatePresence>
    </div>
  );
}
