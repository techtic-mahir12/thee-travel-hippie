import { motion, useReducedMotion } from "framer-motion";
import { useState } from "react";

import { Button } from "../components/Button";
import { GUIDE_STATES, GUIDE_STATE_LABEL, GuideCharacter, RETURN_TO_IDLE_MS } from "../guide";
import { useUI } from "../state/store";
import { GUIDE_SLEEP_MS, duration, ease, spring, stagger } from "../tokens/motion";
import type { GuideState } from "../types";
import { Section, Specimen, Token } from "./ds-ui";

const TRACK = "relative h-9 rounded-pill bg-ink/10";

function Dot({ run, x, transition }: { run: number; x: string; transition: object }) {
  return (
    <motion.span
      key={run}
      aria-hidden
      className="absolute left-1 top-1 size-7 rounded-full border-2 border-ink bg-primary"
      initial={{ left: "0.25rem" }}
      animate={{ left: x }}
      transition={transition}
    />
  );
}

function Curve({ p }: { p: readonly number[] }) {
  const [a, b, c, d] = p;
  return (
    <svg viewBox="0 0 60 60" className="size-14 shrink-0" aria-hidden>
      <rect x="6" y="6" width="48" height="48" rx="6" fill="none" stroke="var(--color-ink)" strokeOpacity="0.25" strokeDasharray="3 3" />
      <path
        d={`M6 54 C${6 + a * 48} ${54 - b * 48} ${6 + c * 48} ${54 - d * 48} 54 6`}
        fill="none"
        stroke="var(--color-primary)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MotionSection() {
  const [run, setRun] = useState(0);
  const reduced = useReducedMotion();
  const end = "calc(100% - 2rem)";
  return (
    <Section
      id="motion"
      n="05"
      title="Motion"
      intro="Every animation reads from tokens/motion.ts, so the motion designer edits one file. Press replay to watch them run. When the OS asks for reduced motion, all of it collapses to a quick fade."
    >
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Button onClick={() => setRun((r) => r + 1)}>Replay all</Button>
        {reduced && (
          <span className="rounded-chip bg-sun px-3 py-1.5 text-sm font-medium">
            Reduced motion is on, so these previews skip straight to the end.
          </span>
        )}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Specimen title="Durations" note="Seconds. Tap replay to compare.">
          <ul className="m-0 grid list-none gap-3 p-0">
            {Object.entries(duration).map(([k, v]) => (
              <li key={k}>
                <div className="mb-1 flex justify-between text-sm">
                  <Token>duration.{k}</Token>
                  <span className="font-mono">{v}s</span>
                </div>
                <div className={TRACK}>
                  <Dot run={run} x={end} transition={reduced ? { duration: 0 } : { duration: v, ease: ease.standard }} />
                </div>
              </li>
            ))}
          </ul>
        </Specimen>

        <Specimen title="Easings" note="Same 700 ms run, different feel.">
          <ul className="m-0 grid list-none gap-4 p-0">
            {(Object.entries(ease) as [string, readonly number[]][]).map(([k, v]) => (
              <li key={k} className="flex items-center gap-3">
                <Curve p={v} />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 text-sm">
                    <Token>ease.{k}</Token> <span className="font-mono text-ink-soft">[{v.join(", ")}]</span>
                  </div>
                  <div className={TRACK}>
                    <Dot run={run} x={end} transition={reduced ? { duration: 0 } : { duration: 0.7, ease: v as [number, number, number, number] }} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Specimen>

        <Specimen title="Springs" note="Stamp, pin and sheet. Each plays a drop and settle.">
          <ul className="m-0 grid list-none grid-cols-3 gap-3 p-0">
            {Object.entries(spring).map(([k, v]) => (
              <li key={k} className="flex flex-col items-center gap-2">
                <div className="grid h-28 w-full place-items-start justify-center overflow-hidden rounded-card bg-ink/10 pt-2">
                  <motion.span
                    key={run}
                    aria-hidden
                    className="block size-12 rounded-chip border-2 border-ink bg-sun"
                    initial={reduced ? false : { y: -70, scaleY: 1.2 }}
                    animate={{ y: 42, scaleY: 1 }}
                    transition={reduced ? { duration: 0 } : v}
                  />
                </div>
                <div className="text-center text-sm">
                  <Token>spring.{k}</Token>
                  <span className="mt-1 block font-mono text-xs text-ink-soft">
                    k{v.stiffness} d{v.damping}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </Specimen>

        <Specimen title="Stagger and sleep" note="Constants other code reads.">
          <ul className="m-0 grid list-none gap-3 p-0">
            <li className="flex items-center justify-between gap-3">
              <Token>stagger</Token>
              <span className="font-mono">{stagger}s between siblings</span>
            </li>
            <li className="flex items-center gap-1.5" aria-label="Stagger preview">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <motion.span
                  key={`${run}-${i}`}
                  aria-hidden
                  className="size-8 rounded-full border-2 border-ink bg-water"
                  initial={reduced ? false : { scale: 0, y: 10 }}
                  animate={{ scale: 1, y: 0 }}
                  transition={reduced ? { duration: 0 } : { ...spring.pin, delay: i * stagger }}
                />
              ))}
            </li>
            <li className="flex items-center justify-between gap-3">
              <Token>GUIDE_SLEEP_MS</Token>
              <span className="font-mono">{GUIDE_SLEEP_MS / 1000}s of no input</span>
            </li>
          </ul>
        </Specimen>
      </div>
    </Section>
  );
}

const BLURB: Record<GuideState, { note: string; say: string }> = {
  idle: { note: "Gentle bob, blinks every few seconds. Her resting pose.", say: "I'm right here if you need a hand." },
  greet: { note: "Waves a claw. Used when Mabel greets you on the home globe.", say: "Hi, I'm Mabel. Let's go see Baltimore." },
  "point-left": { note: "Claw points left and she leans that way.", say: "Try the stamp over to the left." },
  "point-right": { note: "Claw points right and she leans that way.", say: "The next neighborhood is on the right." },
  celebrate: { note: "Hops with both claws up and confetti. After a stamp.", say: "You collected a stamp. Nice one!" },
  tip: { note: "Lightbulb, raised claw, leans in. Hints and nudges.", say: "Tip: tap a pin to see what is inside." },
  sleepy: { note: `Eyes closed, floating z. After ${GUIDE_SLEEP_MS / 1000}s of no input.`, say: "Zzz..." },
};

export function GuideSection() {
  const say = useUI((s) => s.say);
  const setGuideState = useUI((s) => s.setGuideState);
  const setMinimized = useUI((s) => s.setGuideMinimized);
  const minimized = useUI((s) => s.guide.minimized);
  const live = useUI((s) => s.guide.state);

  const play = (s: GuideState) => {
    if (minimized) setMinimized(false);
    if (s === "sleepy") {
      say(null, "sleepy");
    } else if (s === "idle") {
      say(null, "idle");
    } else {
      say(BLURB[s].say, s);
    }
  };

  return (
    <Section
      id="guide"
      n="06"
      title="Mabel, the guide"
      intro="A blue crab in a flower crown. One art component draws her for any state, one controller decides when she changes. Use the buttons to drive the real guide in the corner of this page."
    >
      <ul className="m-0 grid list-none grid-cols-2 gap-4 p-0 sm:grid-cols-3 lg:grid-cols-4">
        {GUIDE_STATES.map((s, i) => (
          <li key={s} className={s === "idle" ? "col-span-2 sm:col-span-1" : ""}>
            <div
              className="flex h-full flex-col rounded-card border-2 border-ink bg-white/70 p-3 shadow-paper"
              style={{ transform: `rotate(${[-0.8, 0.6, -0.4, 0.8, -0.6, 0.4, -0.8][i]}deg)` }}
            >
              <div className={`mx-auto w-full max-w-[9.5rem] rounded-card ${s === "sleepy" ? "bg-night" : "bg-sun/35"} p-2`}>
                <GuideCharacter state={s} />
              </div>
              <h3 className="mt-2 text-lg font-bold">{GUIDE_STATE_LABEL[s]}</h3>
              <p className="mb-3 flex-1 text-sm text-ink-soft">{BLURB[s].note}</p>
              <Button
                variant={live === s ? "primary" : "secondary"}
                onClick={() => play(s)}
                aria-label={`Make Mabel ${GUIDE_STATE_LABEL[s].toLowerCase()}`}
                className="w-full"
              >
                {live === s ? "Playing" : "Try it"}
              </Button>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid items-start gap-4 lg:grid-cols-2">
        <Specimen title="Controls">
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => setMinimized(!minimized)}>
              {minimized ? "Bring Mabel back" : "Tuck Mabel away"}
            </Button>
            <Button variant="secondary" onClick={() => setGuideState("idle")}>Reset to idle</Button>
          </div>
          <p className="mt-3 text-sm text-ink-soft">
            Any scene calls <Token>useUI().say(text, state)</Token>. That is the whole API.
          </p>
        </Specimen>
        <Specimen title="How she changes state">
          <ul className="m-0 list-disc space-y-1.5 pl-5 text-ink-soft">
            <li>Greet, point, celebrate return to idle after {RETURN_TO_IDLE_MS.greet! / 1000} s. Tip after {RETURN_TO_IDLE_MS.tip! / 1000} s.</li>
            <li>No pointer, key, scroll or touch for {GUIDE_SLEEP_MS / 1000} s puts idle Mabel to sleep.</li>
            <li>Any input wakes her to idle.</li>
            <li>Her bubble tucks away after 7 s. The avatar stays, and can be hidden.</li>
            <li>Reduced motion: no loops. Poses swap with a quick change.</li>
            <li>The art sits behind one adapter, so a Rive file can replace it with no logic change.</li>
          </ul>
        </Specimen>
      </div>
    </Section>
  );
}
