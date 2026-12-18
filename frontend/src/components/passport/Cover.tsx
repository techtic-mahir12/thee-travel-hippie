import { GRAIN } from "./grain";

/** Riso emblem: two overprinted discs (pink and marigold, multiplied), a globe in ink, a little compass star. */
export function Emblem({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden className={className} style={{ isolation: "isolate" }}>
      <circle cx="102" cy="101" r="92" fill="var(--color-paper)" />
      <circle cx="92" cy="96" r="70" fill="var(--color-primary)" style={{ mixBlendMode: "multiply" }} />
      <circle cx="112" cy="106" r="70" fill="var(--color-sun)" style={{ mixBlendMode: "multiply" }} />
      <g fill="none" stroke="var(--color-ink)" strokeWidth="3" strokeLinecap="round">
        <circle cx="102" cy="101" r="52" />
        <ellipse cx="102" cy="101" rx="22" ry="52" />
        <path d="M50 101h104M58 76h88M58 126h88" />
      </g>
      <path
        d="M158 22l5 14 15 1-12 9 4 15-12-9-12 9 4-15-12-9 15-1z"
        fill="var(--color-ink)"
      />
    </svg>
  );
}

/** Front of the closed passport. `name` is the traveler's display name. */
export function CoverFace({ name, count, total }: { name?: string; count?: number; total?: number }) {
  return (
    <div
      className="relative flex size-full flex-col items-center justify-between overflow-hidden rounded-r-[22px] rounded-l-[6px] p-7 text-center text-paper"
      style={{
        backgroundColor: "var(--color-ink)",
        backgroundImage: GRAIN,
        boxShadow: "inset 0 0 0 3px var(--color-ink), inset 0 0 0 5px rgb(247 179 43 / 0.7), var(--shadow-lift)",
      }}
    >
      <span className="absolute inset-y-0 left-0 w-3 bg-night/60" aria-hidden />
      <p className="font-display text-sm font-medium text-sun">Thee Travel Hippie</p>
      <div className="grid justify-items-center gap-3">
        <Emblem className="w-[58%] max-w-[190px]" />
        <p className="font-display text-[clamp(2rem,6vw,2.75rem)] font-extrabold leading-none">Passport</p>
        <p className="font-display text-lg text-paper/90">Baltimore edition</p>
      </div>
      <div className="grid gap-1">
        {name && <p className="font-display text-xl font-semibold">{name}</p>}
        {count !== undefined && total !== undefined && (
          <p className="text-sm text-paper/80">
            {count} of {total} stamps
          </p>
        )}
      </div>
    </div>
  );
}
