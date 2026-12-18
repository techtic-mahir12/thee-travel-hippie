import { useId } from "react";

import type { GuideArtProps } from "./GuideArt";
import "./mabel.css";

const INK = "var(--color-ink)";
const SHELL = "var(--color-zone-locust)";
const PAPER = "var(--color-paper)";

/** Shell outline reused for the body, the print-offset layer and the clip. */
const SHELL_PATH =
  "M40 122 C40 90 66 78 100 78 C134 78 160 90 160 122 C160 148 132 162 100 162 C68 162 40 148 40 122 Z";
/** A pincer pointing up, centered on its own origin. */
const CLAW_PATH = "M-12 7 C-18 -8 -10 -25 0 -12 C10 -25 18 -8 12 7 C9 17 -9 17 -12 7 Z";

function Flower({ x, y, r, petal, heart }: { x: number; y: number; r: number; petal: string; heart: string }) {
  const petals = [0, 72, 144, 216, 288];
  return (
    <g>
      {petals.map((a) => {
        const rad = (a * Math.PI) / 180;
        return (
          <circle
            key={a}
            cx={x + Math.sin(rad) * r * 0.62}
            cy={y - Math.cos(rad) * r * 0.62}
            r={r * 0.5}
            fill={petal}
            stroke={INK}
            strokeWidth={1.8}
          />
        );
      })}
      <circle cx={x} cy={y} r={r * 0.36} fill={heart} stroke={INK} strokeWidth={1.6} />
    </g>
  );
}

function Arm({ side }: { side: "l" | "r" }) {
  const x = side === "l" ? 46 : 154;
  return (
    <g className={`arm-${side}`}>
      <g className={`arm-${side}-wave`}>
        <g transform={`translate(${x} 122)`}>
          <g className="arm-seg">
            <path d="M0 0 L0 -22" stroke={INK} strokeWidth={12} strokeLinecap="round" />
            <path d="M0 0 L0 -22" stroke={SHELL} strokeWidth={6.5} strokeLinecap="round" />
          </g>
          <g className="claw-ext"><g transform="translate(0 -36)">
            <path d={CLAW_PATH} fill="var(--color-primary)" transform="translate(2.5 2.5)" />
            <path d={CLAW_PATH} fill="var(--color-crab)" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
            <path d="M-6 6 Q0 10 6 6" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" opacity={0.5} />
          </g></g>
        </g>
      </g>
    </g>
  );
}

function Eye({ cx }: { cx: number }) {
  return (
    <g>
      <circle cx={cx} cy={104} r={11} fill="#fff" stroke={INK} strokeWidth={3} />
      <g className="pupils">
        <circle cx={cx} cy={105} r={5.2} fill={INK} />
        <circle cx={cx + 1.8} cy={102.6} r={1.7} fill="#fff" />
      </g>
      <g className="lid">
        <circle cx={cx} cy={104} r={11.4} fill={SHELL} />
        <path d={`M${cx - 10} ${104 + 1} Q${cx} ${104 + 9} ${cx + 10} ${104 + 1}`} stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />
      </g>
    </g>
  );
}

const CONFETTI: { x: number; y: number; dx: number; dy: number; rot: number; c: string; w: number }[] = [
  { x: 100, y: 60, dx: -2, dy: -34, rot: 160, c: "var(--color-sun)", w: 6 },
  { x: 70, y: 70, dx: -34, dy: -26, rot: -140, c: "var(--color-primary)", w: 5 },
  { x: 130, y: 70, dx: 34, dy: -28, rot: 200, c: "var(--color-water)", w: 6 },
  { x: 50, y: 100, dx: -40, dy: -4, rot: 90, c: "var(--color-sun)", w: 5 },
  { x: 150, y: 100, dx: 42, dy: -6, rot: -120, c: "var(--color-primary)", w: 6 },
  { x: 84, y: 64, dx: -14, dy: -44, rot: 240, c: "var(--color-paper)", w: 4 },
  { x: 118, y: 62, dx: 16, dy: -46, rot: -200, c: "var(--color-sun)", w: 5 },
  { x: 40, y: 80, dx: -26, dy: -36, rot: 70, c: "var(--color-water)", w: 5 },
  { x: 160, y: 80, dx: 28, dy: -38, rot: -60, c: "var(--color-primary)", w: 4 },
];

/**
 * Mabel: an original blue crab with a flower crown, drawn as layered SVG in a two-ink riso style
 * (ink line + one flat fill per shape, a pink print layer slightly out of register).
 * Poses live in mabel.css, keyed on `data-state`.
 */
export function MabelSvg({ state, crop = "full", className = "" }: GuideArtProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const viewBox = crop === "face" ? "34 56 132 118" : "0 0 200 190";
  return (
    <svg
      className={`mabel ${className}`}
      data-state={state}
      viewBox={viewBox}
      role="img"
      aria-label={`Mabel the crab, ${state.replace("-", " ")}`}
      focusable="false"
    >
      <defs>
        <clipPath id={`shell-${uid}`}>
          <path d={SHELL_PATH} />
        </clipPath>
        <pattern id={`dots-${uid}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
          <circle cx="3" cy="3" r="1.35" fill={INK} />
        </pattern>
      </defs>

      <ellipse cx="100" cy="176" rx="54" ry="6" fill={INK} opacity="0.18" />

      <g className="m-hop">
        <g className="m-bob">
          <g className="m-lean">
            {/* legs */}
            {[-1, 1].map((s) => (
              <g key={s} transform={s === 1 ? "translate(200 0) scale(-1 1)" : undefined}>
                <path d="M60 144 Q44 150 38 170" stroke={INK} strokeWidth={5.5} strokeLinecap="round" fill="none" />
                <path d="M72 153 Q60 162 56 177" stroke={INK} strokeWidth={5.5} strokeLinecap="round" fill="none" />
                <path d="M86 159 Q80 168 79 180" stroke={INK} strokeWidth={5.5} strokeLinecap="round" fill="none" />
              </g>
            ))}

            <Arm side="l" />
            <Arm side="r" />

            {/* body: print-offset layer, main fill, halftone, outline */}
            <path d={SHELL_PATH} fill="var(--color-primary)" transform="translate(3.5 3.5)" />
            <path d="M46 110 L26 104 L44 126 Z" fill="var(--color-primary)" transform="translate(3.5 3.5)" />
            <path d="M154 110 L174 104 L156 126 Z" fill="var(--color-primary)" transform="translate(3.5 3.5)" />
            <path d="M46 110 L26 104 L44 126 Z" fill={SHELL} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
            <path d="M154 110 L174 104 L156 126 Z" fill={SHELL} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
            <path d={SHELL_PATH} fill={SHELL} />
            <g clipPath={`url(#shell-${uid})`}>
              <rect x="30" y="132" width="140" height="34" fill={`url(#dots-${uid})`} opacity="0.3" />
            </g>
            <path d={SHELL_PATH} fill="none" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
            <path d="M60 104 Q68 90 88 86" stroke={PAPER} strokeWidth={4.5} strokeLinecap="round" fill="none" opacity="0.55" />

            {/* face */}
            <circle cx="65" cy="125" r="6.5" fill="var(--color-primary)" opacity="0.75" />
            <circle cx="135" cy="125" r="6.5" fill="var(--color-primary)" opacity="0.75" />
            <Eye cx={80} />
            <Eye cx={120} />
            <path className="mouth-smile" d="M91 126 Q100 135 109 126" stroke={INK} strokeWidth={3.4} strokeLinecap="round" fill="none" />
            <g className="mouth-open">
              <path d="M89 124 Q100 148 111 124 Z" fill={INK} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
              <path d="M94 135 Q100 130 106 135 Q100 142 94 135 Z" fill="var(--color-crab)" />
            </g>

            {/* flower crown */}
            <path d="M58 94 Q100 62 142 94" stroke="var(--color-water)" strokeWidth={4} strokeLinecap="round" fill="none" />
            <ellipse cx="72" cy="85" rx="7" ry="3.4" transform="rotate(-38 72 85)" fill="var(--color-water)" stroke={INK} strokeWidth={1.6} />
            <ellipse cx="128" cy="85" rx="7" ry="3.4" transform="rotate(38 128 85)" fill="var(--color-water)" stroke={INK} strokeWidth={1.6} />
            <Flower x={63} y={92} r={9} petal="var(--color-sun)" heart={PAPER} />
            <Flower x={82} y={78} r={8} petal={PAPER} heart="var(--color-sun)" />
            <Flower x={100} y={73} r={11} petal="var(--color-primary)" heart="var(--color-sun)" />
            <Flower x={118} y={78} r={8} petal={PAPER} heart="var(--color-sun)" />
            <Flower x={137} y={92} r={9} petal="var(--color-primary)" heart={PAPER} />
          </g>
        </g>
      </g>

      {/* tip: lightbulb */}
      <g className="bulb">
        <circle className="bulb-glow" cx="152" cy="40" r="26" fill="var(--color-sun)" opacity="0.4" />
        <path d="M152 25 a13 13 0 0 1 7 24 v6 h-14 v-6 a13 13 0 0 1 7 -24 Z" fill="var(--color-sun)" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <path d="M146 60 h12" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <path d="M148 40 q4 -6 8 0" stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round" />
        <path d="M152 12 v-6 M170 18 l5 -4 M134 18 l-5 -4" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      </g>

      {/* celebrate: confetti specks */}
      <g className="confetti">
        {CONFETTI.map((c, i) => (
          <rect
            key={i}
            x={c.x - c.w / 2}
            y={c.y - c.w / 2}
            width={c.w}
            height={c.w * (i % 2 ? 1 : 1.7)}
            rx={1}
            fill={c.c}
            stroke={INK}
            strokeWidth={0.9}
            style={{ "--dx": `${c.dx}px`, "--dy": `${c.dy}px`, "--rot": `${c.rot}deg`, animationDelay: `${i * 0.11}s` } as React.CSSProperties}
          />
        ))}
      </g>

      {/* sleepy: floating z */}
      <g className="zzz" fill={INK} fontFamily="var(--font-display)" fontWeight={800}>
        <text x="142" y="70" fontSize="22">z</text>
        <text x="150" y="56" fontSize="17">z</text>
        <text x="158" y="44" fontSize="13">z</text>
      </g>
    </svg>
  );
}
