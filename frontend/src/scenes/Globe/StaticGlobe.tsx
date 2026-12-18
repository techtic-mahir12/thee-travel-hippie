import { useId, useMemo } from "react";

import type { City } from "../../types";
import { landPath, ortho } from "./geo";
import { Pin, PIN_CSS } from "./Pin";

const CLOUDS = [
  "M40 120c10-18 38-22 52-8 14-10 38-4 40 14 18 2 24 22 6 28H52c-20 0-26-26-12-34z",
  "M250 70c8-14 30-16 40-4 12-6 30 2 30 14 14 2 18 18 4 22h-62c-16 0-22-22-12-32z",
  "M150 250c10-16 34-18 46-6 14-8 34 0 36 14 16 2 20 20 4 26h-72c-18-2-24-22-14-34z",
  "M290 200c8-12 26-14 36-4 10-4 24 2 24 12 12 2 14 14 2 18h-52c-14-2-18-18-10-26z",
  "M20 300c8-12 26-14 36-4 10-4 24 2 24 12 12 2 14 14 2 18H30c-14-2-18-18-10-26z",
];

interface Props {
  /** View centre. Default faces the US east coast. */
  lng0?: number;
  lat0?: number;
  /** 1 fits the whole disc in the box; larger values crop in (the fallback uses this to separate the pins). */
  zoom?: number;
  /** When given, each city is a real button placed on the globe (fallback mode). Otherwise purely decorative. */
  cities?: City[];
  onPick?: (city: City) => void;
  /** Draw a pulsing marker on Baltimore without making it a control (unused now that the globe is the home page). */
  marker?: boolean;
  className?: string;
}

/**
 * Illustrated globe in plain SVG: two-ink overprint land, a flat terminator shadow, paper grain and drifting
 * clouds. Used as the no-WebGL fallback for the home globe.
 */
export function StaticGlobe({ lng0 = -70, lat0 = 22, zoom = 1, cities, onPick, marker, className = "" }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const r = 186 * zoom;
  const land = useMemo(() => landPath(lng0, lat0, r, 200, 200), [lng0, lat0, r]);
  const bal = ortho(-76.6, 39.3, lng0, lat0);

  return (
    <div className={`relative aspect-square ${className}`}>
      <style>{`${PIN_CSS}
@keyframes gglobe-drift { from { transform: translateX(-26px) } to { transform: translateX(26px) } }
.gglobe-clouds { animation: gglobe-drift 40s ease-in-out infinite alternate; }
.gglobe-clouds2 { animation: gglobe-drift 55s ease-in-out infinite alternate-reverse; }`}</style>
      <svg viewBox="0 0 400 400" className="absolute inset-0 size-full overflow-visible" aria-hidden focusable="false">
        <defs>
          <clipPath id={`${uid}c`}>
            <circle cx="200" cy="200" r={r} />
          </clipPath>
          <mask id={`${uid}m`}>
            <rect width="400" height="400" fill="#fff" />
            <circle cx={200 - r * 0.22} cy={200 - r * 0.14} r={r * 1.02} fill="#000" />
          </mask>
          <filter id={`${uid}g`} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" />
            <feColorMatrix values="0 0 0 0 0.15  0 0 0 0 0.09  0 0 0 0 0.23  0 0 0 -1.6 1.0" />
          </filter>
        </defs>
        {/* Outer glow ring, flat like a second ink pass */}
        <circle cx="200" cy="200" r={r + 9} fill="none" stroke="var(--color-primary)" strokeWidth="6" opacity="0.5" />
        <circle cx="200" cy="200" r={r + 20} fill="none" stroke="var(--color-sun)" strokeWidth="3" opacity="0.35" />
        <g clipPath={`url(#${uid}c)`}>
          <rect width="400" height="400" fill="var(--color-water)" />
          <path d={land} transform="translate(5 4)" fill="var(--color-primary)" />
          <path d={land} fill="var(--color-sun)" />
          <g className="gglobe-clouds" fill="var(--color-paper)" opacity="0.85">
            {CLOUDS.slice(0, 3).map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
          <g className="gglobe-clouds2" fill="var(--color-paper)" opacity="0.7">
            {CLOUDS.slice(3).map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
          <rect width="400" height="400" fill="var(--color-night)" opacity="0.26" mask={`url(#${uid}m)`} />
          <rect width="400" height="400" filter={`url(#${uid}g)`} opacity="0.35" />
        </g>
        <circle cx="200" cy="200" r={r} fill="none" stroke="var(--color-ink)" strokeWidth="3" />
        {marker && bal.facing > 0 && (
          <g transform={`translate(${200 + bal.x * r} ${200 + bal.y * r})`}>
            <circle r="7" fill="var(--color-primary)" opacity="0.5" className="gpin-ring" style={{ transformBox: "fill-box", transformOrigin: "center" }} />
            <circle r="6" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="3" />
          </g>
        )}
      </svg>
      {cities?.map((c, i, all) => {
        const place = (city: City) => {
          const p = ortho(city.lng, city.lat, lng0, lat0);
          const k = p.facing > 0 ? 1 : 1 / (Math.hypot(p.x, p.y) || 1);
          return { x: 200 + p.x * k * r, y: 200 + p.y * k * r, facing: p.facing };
        };
        const me = place(c);
        // Same touch-target rule as the 3D globe: 44px, shrunk only enough that no neighbour's centre is inside.
        const nearest = Math.min(...all.filter((o) => o !== c).map((o) => Math.hypot(me.x - place(o).x, me.y - place(o).y)), 999);
        const box = `clamp(26px, ${((nearest * 1.8) / 400) * 100}%, 44px)`;
        return (
          <Pin
            key={c.slug}
            city={c}
            onPick={onPick ?? (() => undefined)}
            style={{
              left: `${(me.x / 400) * 100}%`,
              top: `${(me.y / 400) * 100}%`,
              width: box,
              height: box,
              transform: "translate(-50%, -50%)",
              zIndex: c.status === "live" ? 3 : 2,
              opacity: me.facing > 0 ? 1 : 0.4,
            }}
          />
        );
      })}
    </div>
  );
}
