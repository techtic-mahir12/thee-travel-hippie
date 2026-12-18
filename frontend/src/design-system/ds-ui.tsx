import type { ReactNode } from "react";

/** A numbered "page" of the zine. Hand-drawn blob behind the number, plain sentence-case headings. */
export function Section({
  id,
  n,
  title,
  intro,
  children,
}: {
  id: string;
  n: string;
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-20 border-t-2 border-dashed border-ink/25 py-12 sm:py-16">
      <header className="mb-8 flex items-start gap-4 sm:gap-6">
        <span aria-hidden className="relative mt-1 grid size-14 shrink-0 place-items-center sm:size-[4.5rem]">
          <svg viewBox="0 0 80 80" className="absolute inset-0 size-full">
            <path
              d="M40 5c14-2 31 8 34 24 3 15-4 33-20 41-14 7-35 4-44-10C0 46 3 26 14 15 22 8 31 6 40 5Z"
              fill="var(--color-sun)"
              stroke="var(--color-ink)"
              strokeWidth="3"
            />
          </svg>
          <span className="relative font-display text-xl font-extrabold sm:text-2xl">{n}</span>
        </span>
        <div className="min-w-0">
          <h2 id={`${id}-h`} className="text-xl font-extrabold sm:text-2xl">
            {title}
          </h2>
          <p className="mt-2 max-w-prose text-ink-soft">{intro}</p>
        </div>
      </header>
      {children}
    </section>
  );
}

/** A labelled spec box. Offset ink shadow like a print proof, never the same card twice in a row. */
export function Specimen({
  title,
  note,
  children,
  className = "",
  tilt = 0,
  dark = false,
}: {
  title: string;
  note?: string;
  children: ReactNode;
  className?: string;
  tilt?: number;
  dark?: boolean;
}) {
  return (
    <figure
      className={`min-w-0 rounded-card border-2 border-ink p-4 shadow-paper sm:p-5 ${dark ? "bg-night text-paper" : "bg-white/70"} ${className}`}
      style={tilt ? { transform: `rotate(${tilt}deg)` } : undefined}
    >
      <figcaption className="mb-3">
        <span className="font-display text-lg font-bold">{title}</span>
        {note && <span className={`mt-0.5 block text-sm ${dark ? "text-paper/75" : "text-ink-soft"}`}>{note}</span>}
      </figcaption>
      {children}
    </figure>
  );
}

/** Inline token name, monospace so it can be copied into code. */
export function Token({ children }: { children: ReactNode }) {
  return <code className="rounded-md bg-ink/10 px-1.5 py-0.5 font-mono text-[0.8125rem]">{children}</code>;
}
