import { useEffect, useId, useState } from "react";

/** Two-ink palette per category. Every value is a design token from styles.css. */
const PALETTE: Record<string, { ground: string; ink1: string; ink2: string }> = {
  Market: { ground: "--color-crab", ink1: "--color-primary", ink2: "--color-sun" },
  Museum: { ground: "--color-zone-federal", ink1: "--color-primary", ink2: "--color-sun" },
  Park: { ground: "--color-water", ink1: "--color-sun", ink2: "--color-zone-harbor" },
  Waterfront: { ground: "--color-zone-harbor", ink1: "--color-ink", ink2: "--color-sun" },
  Landmark: { ground: "--color-sun", ink1: "--color-primary", ink2: "--color-crab" },
  History: { ground: "--color-zone-vernon", ink1: "--color-ink", ink2: "--color-primary" },
  Library: { ground: "--color-zone-locust", ink1: "--color-sun", ink2: "--color-primary" },
  Attraction: { ground: "--color-primary", ink1: "--color-sun", ink2: "--color-water" },
};

function FallbackArt({ category }: { category: string }) {
  const id = useId().replace(/:/g, "");
  const p = PALETTE[category] ?? PALETTE.Attraction;
  const v = (t: string) => `var(${t})`;
  return (
    <svg
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 size-full"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <filter id={`g${id}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" />
          <feColorMatrix values="0 0 0 0 0.15  0 0 0 0 0.09  0 0 0 0 0.23  0 0 0 0.5 0" />
        </filter>
      </defs>
      <rect width="400" height="300" fill={v(p.ground)} />
      {/* sun disc, printed slightly off-register */}
      <circle cx="268" cy="104" r="62" fill={v(p.ink2)} style={{ mixBlendMode: "multiply" }} />
      <circle cx="274" cy="110" r="62" fill="none" stroke={v("--color-ink")} strokeWidth="2.5" opacity=".55" />
      {/* organic hills */}
      <path
        d="M-10 214 C 60 150, 120 176, 180 190 S 300 150, 410 196 V310 H-10 Z"
        fill={v(p.ink1)}
        style={{ mixBlendMode: "multiply" }}
      />
      <path
        d="M-10 250 C 70 214, 140 250, 210 236 S 340 214, 410 244 V310 H-10 Z"
        fill={v("--color-night")}
        opacity=".55"
      />
      {/* hand-drawn wave marks */}
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M${40 + i * 36} ${268 + (i % 2) * 8} q 9 -9 18 0 t 18 0`}
          fill="none"
          stroke={v("--color-paper")}
          strokeWidth="3"
          strokeLinecap="round"
          opacity=".8"
        />
      ))}
      <path d="M62 70 l8 -20 l8 20 l-20 -13 h24 z" fill={v("--color-paper")} opacity=".85" />
      <circle cx="120" cy="96" r="5" fill={v("--color-paper")} opacity=".8" />
      <rect width="400" height="300" filter={`url(#g${id})`} opacity=".35" />
    </svg>
  );
}

/**
 * Location hero. Shows the image when there is one and it loads; otherwise a riso-style drawn
 * fallback in the category colours, so no screen ever shows a broken image.
 */
export function LocationArt({
  src,
  category,
  className = "",
}: {
  src: string | null;
  category: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return (
    <div className={`relative overflow-hidden bg-ink ${className}`} data-testid="location-art">
      {src && !failed ? (
        <img
          src={src}
          alt=""
          className="absolute inset-0 size-full object-cover"
          onError={() => setFailed(true)}
          decoding="async"
        />
      ) : (
        <FallbackArt category={category} />
      )}
    </div>
  );
}
