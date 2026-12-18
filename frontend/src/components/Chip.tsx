import type { ReactNode } from "react";

/** Small label (category, status). Sentence case, never all-caps. */
export function Chip({ children, tone = "paper" }: { children: ReactNode; tone?: "paper" | "sun" | "water" | "ink" }) {
  const tones = {
    paper: "bg-paper text-ink",
    sun: "bg-sun text-ink",
    water: "bg-water text-white",
    ink: "bg-ink text-paper",
  };
  return (
    <span className={`inline-flex items-center rounded-chip px-2.5 py-1 text-sm font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}
