import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";

import { Button } from "../../components/Button";
import { Scene } from "../../components/Scene";
import { useGuideLine } from "../../hooks/data";
import { duration, ease, reducedTransition } from "../../tokens/motion";
import { StaticGlobe } from "../Globe/StaticGlobe";

const preloadGlobe = () => void import("../Globe");

/** Deterministic star field so the scene does not shift between renders. */
function useStars() {
  return useMemo(() => {
    let s = 41;
    const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    return Array.from({ length: 34 }, (_, i) => ({
      id: i,
      left: rnd() * 100,
      top: rnd() * 46,
      size: 2 + Math.round(rnd() * 2),
      tone: rnd() > 0.82 ? "bg-sun" : "bg-paper/80",
    }));
  }, []);
}

/** The landing page (/): Mabel greets the traveler and one button opens the globe. */
export default function Welcome() {
  const navigate = useNavigate();
  const reduced = !!useReducedMotion();
  const stars = useStars();
  useGuideLine("welcome", null, { text: "Hi, I'm Mabel! Ready to explore Baltimore with me?", state: "greet" });

  // Warm the globe chunk while the visitor reads, so "Start exploring" feels instant.
  useEffect(() => {
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback;
    const id = idle ? idle(preloadGlobe) : window.setTimeout(preloadGlobe, 1200);
    return () => {
      if (!idle) window.clearTimeout(id);
    };
  }, []);

  // One orchestrated entrance: globe rises, then the words settle. Reduced motion is a plain fade.
  const rise = (delay: number) =>
    reduced
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: reducedTransition }
      : {
          initial: { opacity: 0, y: 22 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: duration.scene, delay, ease: ease.emphasized },
        };

  return (
    <Scene className="bg-night text-paper">
      {/* Dusk: flat colour bands, like separate ink passes, stacked up from the horizon. */}
      <div aria-hidden className="absolute inset-0">
        <svg className="absolute inset-0 size-full" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" focusable="false">
          <path d="M0 330 C240 290 420 360 720 320 S1200 280 1440 330 V900 H0Z" fill="var(--color-ink-soft)" opacity="0.5" />
          <path d="M0 470 C260 430 460 500 740 462 S1180 430 1440 474 V900 H0Z" fill="var(--color-primary-deep)" opacity="0.42" />
          <path d="M0 600 C300 566 500 630 760 598 S1180 572 1440 606 V900 H0Z" fill="var(--color-primary)" opacity="0.5" />
          <path d="M0 724 C320 696 520 752 780 724 S1200 700 1440 730 V900 H0Z" fill="var(--color-sun)" opacity="0.55" />
        </svg>
        {stars.map((s) => (
          <span
            key={s.id}
            className={`absolute rounded-full ${s.tone}`}
            style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size }}
          />
        ))}
        {/* Setting sun, printed twice and slightly off-register. */}
        <motion.div
          className="absolute right-[7%] top-[57%] size-[clamp(72px,13vw,190px)]"
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduced ? reducedTransition : { duration: duration.scene * 1.6, ease: ease.emphasized }}
        >
          <span className="absolute inset-0 translate-x-[7px] translate-y-[6px] rounded-full bg-primary" />
          <span className="absolute inset-0 rounded-full bg-sun" />
        </motion.div>
      </div>

      {/* The globe peeks up from the bottom edge. */}
      <motion.div
        aria-hidden
        className="absolute bottom-0 left-1/2 w-0"
        {...(reduced
          ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: reducedTransition }
          : {
              initial: { y: "38%", opacity: 0 },
              animate: { y: 0, opacity: 1 },
              transition: { duration: duration.scene * 2, ease: ease.emphasized },
            })}
      >
        <StaticGlobe
          marker
          lng0={-48}
          lat0={22}
          className="absolute bottom-[calc(var(--g)*-0.57)] left-0 w-[var(--g)] -translate-x-1/2 [--g:min(150vw,118dvh)]"
        />
      </motion.div>

      <div className="relative z-10 mx-auto flex min-h-[100dvh] max-w-3xl flex-col items-center px-6 pt-[13dvh] text-center sm:pt-[11dvh]">
        <motion.h1
          {...rise(0.45)}
          className="-rotate-2 text-balance text-[clamp(2.9rem,10.5vw,6.4rem)] font-extrabold leading-[0.95] text-paper"
          style={{ textShadow: "4px 4px 0 var(--color-primary)" }}
        >
          Thee Travel Hippie
        </motion.h1>
        <motion.p {...rise(0.6)} className="mt-5 max-w-sm text-balance text-lg text-paper/90 sm:max-w-md sm:text-xl">
          Connecting hearts and bucketlists
        </motion.p>
        <motion.div {...rise(0.75)} className="mt-8 flex flex-col items-center gap-3">
          <Button
            size="lg"
            onClick={() => navigate("/globe")}
            onPointerEnter={preloadGlobe}
            onFocus={preloadGlobe}
            className="min-w-[14rem]"
          >
            Start exploring
            <svg aria-hidden viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 10h11M11 5l5 5-5 5" />
            </svg>
          </Button>
          <p className="text-sm text-paper/80">Baltimore opens first. More cities are on the way.</p>
        </motion.div>
      </div>
    </Scene>
  );
}
