/** Labelled progress bar (neighborhood "2 of 3", overall passport). */
export function ProgressBar({
  value,
  max,
  label,
  color = "var(--color-sun)",
}: {
  value: number;
  max: number;
  label: string;
  color?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <div className="h-2.5 w-full overflow-hidden rounded-pill bg-ink/15">
        <div
          className="h-full rounded-pill transition-[width] duration-[var(--dur-scene)] ease-[var(--ease-emphasized)]"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  );
}
