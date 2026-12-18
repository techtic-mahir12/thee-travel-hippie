import { motion } from "framer-motion";

import type { PassportNeighborhood } from "../../types";
import { ease } from "../../tokens/motion";
import { ProgressBar } from "../ProgressBar";
import { paperStyle } from "./grain";
import { StampArt } from "./StampArt";

const TILT = [-4, 3, -2, 4, -3, 2];

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function zoneColor(token: string): string {
  return `var(--color-${token})`;
}

/** One must-see location: stamp art when collected, a faint dashed ring plus the name as a hint when not. */
export function StampSlot({
  slot,
  index,
  color,
  landing,
}: {
  slot: PassportNeighborhood["slots"][number];
  index: number;
  color: string;
  /** The stamp press is about to land here: keep the slot empty until it does. */
  landing: boolean;
}) {
  const collected = !!slot.collected_at && !landing;
  const tilt = TILT[index % TILT.length];
  return (
    <li
      data-collected={collected}
      data-location={slot.location.slug}
      className="flex min-w-0 flex-col items-center gap-2 text-center"
    >
      <div
        className="relative grid aspect-square w-full max-w-[148px] place-items-center rounded-full"
        style={{ border: collected ? "2px solid transparent" : "2px dashed rgb(37 22 58 / 0.28)" }}
      >
        {collected ? (
          <motion.div
            className="size-full"
            initial={false}
            animate={{ opacity: 1, scale: 1, rotate: tilt }}
            transition={{ duration: 0.5, ease: ease.emphasized }}
          >
            <StampArt stampArt={slot.location.stamp_art} name={slot.location.name} color={color} label={false} className="size-full" />
          </motion.div>
        ) : (
          <>
            <svg viewBox="0 0 24 24" aria-hidden className="size-8 text-ink/20">
              <path
                fill="currentColor"
                d="M12 3l2.1 5.4 5.9.4-4.5 3.7 1.5 5.7L12 15l-5 3.2 1.5-5.7L4 8.8l5.9-.4z"
              />
            </svg>
          </>
        )}
      </div>
      <div className="min-w-0">
        <p className={`font-display text-base font-semibold leading-tight ${collected ? "text-ink" : "text-ink-soft"}`}>
          {slot.location.name}
        </p>
        <p className="mt-0.5 text-sm text-ink-soft">
          {collected && slot.collected_at ? `Stamped ${formatDate(slot.collected_at)}` : "Waiting for you"}
        </p>
      </div>
    </li>
  );
}

/** A neighborhood spread. Mobile: one page, left content then right. Desktop: two pages around a spine. */
export function Spread({
  n,
  position,
  landingIds,
  reduced,
  opened,
  number,
  tagline,
}: {
  n: PassportNeighborhood;
  position: "current" | "before" | "after";
  landingIds: Set<number>;
  reduced: boolean;
  /** The cover has been opened. */
  opened: boolean;
  number: number;
  tagline?: string;
}) {
  const color = zoneColor(n.color_token);
  const variants = reduced
    ? { current: { opacity: 1 }, before: { opacity: 0 }, after: { opacity: 0 } }
    : {
        current: { opacity: 1, rotateY: 0, x: 0 },
        before: { opacity: 0, rotateY: -38, x: -70 },
        after: { opacity: 0, rotateY: 38, x: 70 },
      };
  const shown = position === "current" && opened;
  const inertProps = (shown ? {} : { inert: "" }) as Record<string, string>;
  return (
    <motion.section
      aria-label={`${n.name} spread`}
      aria-hidden={!shown}
      {...inertProps}
      variants={variants}
      initial={false}
      animate={position === "current" && !opened ? "after" : position}
      transition={{
        duration: reduced ? 0.2 : 0.9,
        ease: ease.emphasized,
        opacity: { duration: reduced ? 0.2 : 0.45, delay: position === "current" && !reduced ? 0.2 : 0 },
      }}
      style={{ ...paperStyle, transformOrigin: "50% 50%", boxShadow: "var(--shadow-lift)" }}
      className={`relative col-start-1 row-start-1 grid rounded-[22px] md:grid-cols-2 ${
        shown ? "" : "pointer-events-none"
      }`}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-4 left-1/2 hidden w-px -translate-x-1/2 bg-ink/25 md:block"
        style={{ boxShadow: "-8px 0 0 rgb(37 22 58 / 0.05), 8px 0 0 rgb(37 22 58 / 0.04)" }}
      />

      {/* Left page: the neighborhood */}
      <div className="relative flex flex-col gap-5 p-6 pb-4 sm:p-9 md:pb-9">
        <div className="relative h-16">
          <span
            aria-hidden
            className="absolute left-0 top-0 grid size-16 place-items-center rounded-full font-display text-2xl font-extrabold text-ink"
            style={{ background: color, mixBlendMode: "multiply" }}
          >
            {number}
          </span>
          <span
            aria-hidden
            className="absolute left-3 top-1 size-16 rounded-full border-2 border-dashed"
            style={{ borderColor: color }}
          />
          {n.complete && (
            <span className="absolute right-0 top-1 -rotate-6 rounded-chip bg-sun px-3 py-1.5 font-display text-sm font-bold text-ink shadow-paper">
              Neighborhood complete
            </span>
          )}
        </div>
        <div>
          <h2 className="text-[clamp(2rem,5vw,3rem)] font-extrabold leading-[0.98] text-ink">{n.name}</h2>
          <p className="mt-2 max-w-[34ch] text-ink-soft">{tagline}</p>
        </div>
        <div aria-hidden className="relative my-1 min-h-28 flex-1">
          <svg viewBox="0 0 320 140" preserveAspectRatio="xMidYMid meet" className="absolute inset-0 size-full">
            <circle cx="120" cy="72" r="56" style={{ fill: color, mixBlendMode: "multiply" }} />
            <circle cx="172" cy="80" r="56" style={{ fill: "var(--color-sun)", mixBlendMode: "multiply" }} />
            <circle cx="146" cy="76" r="62" fill="none" stroke="var(--color-ink)" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
            <path d="M20 118c30-16 50 14 80 0s50 14 80 0 50 14 80 0 40 8 40 8" fill="none" stroke="var(--color-ink)" strokeOpacity="0.55" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </div>
        <div>
          <p className="mb-2 font-display text-lg font-semibold text-ink">
            {n.collected} of {n.total}
            <span className="font-body text-base font-normal text-ink-soft"> stamps in {n.name}</span>
          </p>
          <ProgressBar value={n.collected} max={n.total} label={`${n.name} progress`} color={color} />
        </div>
      </div>

      {/* Right page: stamp slots */}
      <div className="p-6 pt-3 sm:p-9 md:pt-9">
        <ul className="grid grid-cols-2 gap-x-4 gap-y-7 [&>li:last-child:nth-child(odd)]:col-span-2 [&>li:last-child:nth-child(odd)]:mx-auto [&>li:last-child:nth-child(odd)]:w-1/2">
          {n.slots.map((s, i) => (
            <StampSlot key={s.location.id} slot={s} index={i} color={color} landing={landingIds.has(s.location.id)} />
          ))}
        </ul>
      </div>
    </motion.section>
  );
}
