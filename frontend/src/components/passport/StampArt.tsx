import { useState } from "react";

/**
 * Stamp artwork from /art/stamps/<stampArt>.svg. If the file is missing we draw a ring with the
 * location name so a slot is never blank (the art is generated separately).
 */
export function StampArt({
  stampArt,
  name,
  color = "var(--color-primary)",
  className = "",
  decorative = true,
  label = true,
}: {
  /** Draw the name inside the fallback ring (off where the name is already printed next to the stamp). */
  label?: boolean;
  stampArt: string;
  name: string;
  color?: string;
  className?: string;
  decorative?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  if (!failed) {
    return (
      <img
        src={`/art/stamps/${stampArt}.svg`}
        alt={decorative ? "" : name}
        draggable={false}
        onError={() => setFailed(true)}
        className={`block aspect-square select-none object-contain ${className}`}
      />
    );
  }
  return (
    <svg
      viewBox="0 0 120 120"
      role={decorative ? undefined : "img"}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : name}
      className={`block aspect-square ${className}`}
    >
      <circle cx="60" cy="60" r="55" fill="none" stroke={color} strokeWidth="4" />
      <circle cx="60" cy="60" r="47" fill="none" stroke={color} strokeWidth="1.5" strokeDasharray="3 4" />
      <circle cx="60" cy="60" r="38" fill={color} opacity="0.12" />
      <path d="M60 30 l7 17 18 1 -14 12 5 18 -16 -10 -16 10 5 -18 -14 -12 18 -1z" fill={color} opacity="0.85" />
      {label && (
        <foreignObject x="14" y="82" width="92" height="30">
          <div
            style={{
              font: "700 11px/1.1 var(--font-display)",
              color,
              textAlign: "center",
              display: "grid",
              placeItems: "center",
              height: "100%",
            }}
          >
            {name}
          </div>
        </foreignObject>
      )}
    </svg>
  );
}
