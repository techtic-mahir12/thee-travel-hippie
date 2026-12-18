import type { ReactNode } from "react";

import { boxAttr, type Box } from "./geometry";

/** Harbor and river water. Seed geometry: Inner Harbor sits on the north shore, Locust Point south of it. */
const WATER =
  "M1900 585 C1400 590 1040 630 905 660 C820 678 735 676 692 648 C660 626 652 600 630 582 " +
  "C592 566 520 564 470 572 C430 578 400 574 378 584 C388 640 394 690 380 706 " +
  "C320 712 240 700 160 700 C0 705 -400 700 -900 700 L-900 1500 L1900 1500 Z";

const WAVES = [
  "M700 700 q20 -8 40 0 t40 0 t40 0",
  "M860 735 q20 -8 40 0 t40 0 t40 0 t40 0",
  "M560 835 q20 -8 40 0 t40 0 t40 0",
  "M1010 700 q20 -8 40 0 t40 0 t40 0",
  "M300 800 q20 -8 40 0 t40 0 t40 0 t40 0",
  "M760 880 q20 -8 40 0 t40 0 t40 0",
  "M1120 790 q20 -8 40 0 t40 0 t40 0 t40 0",
  "M480 640 q14 -6 28 0 t28 0 t28 0",
  "M1200 650 q20 -8 40 0 t40 0 t40 0",
];

const STREETS = [
  "M-700 330 C-300 300 100 360 300 330 S 900 260 1700 300",
  "M-700 150 C -200 160 200 100 480 90 S 1000 160 1700 120",
  "M-700 480 C -300 470 -50 520 200 500",
  "M930 -400 C 900 0 960 300 940 600",
  "M470 -400 C 480 -100 460 100 480 300",
  "M120 -400 C 140 -100 100 250 130 520",
  "M1300 -400 C 1280 0 1330 300 1300 600",
  "M-300 -400 C -280 0 -330 300 -300 700",
  "M700 -400 L 705 250",
  "M-700 20 C -300 40 100 0 300 20 S 900 -20 1700 20",
];

/**
 * ONE illustrated map shared by the city and neighborhood screens (viewBox 0 0 1000 800 coordinate space).
 * Zones and pins come in as children (zones are drawn from the API, never hard-coded here).
 * `unit` = SVG user units per screen pixel, so fine details stay readable at any crop.
 */
export function BaltimoreMapArt({
  viewBox,
  children,
  className = "",
  unit = 1,
  label = "Map of Baltimore",
  compass = true,
  svgRef,
}: {
  viewBox: Box;
  children?: ReactNode;
  className?: string;
  unit?: number;
  label?: string;
  compass?: boolean;
  svgRef?: React.Ref<SVGSVGElement>;
}) {
  const u = unit;
  return (
    <svg
      ref={svgRef}
      viewBox={boxAttr(viewBox)}
      preserveAspectRatio="xMidYMid meet"
      role="group"
      aria-label={label}
      className={`block overflow-visible ${className}`}
    >
      <style>{`
        .bm-wave{animation:bm-drift 9s ease-in-out infinite alternate;opacity:.55}
        .bm-wave:nth-child(2n){animation-duration:11s;animation-delay:-3s}
        .bm-wave:nth-child(3n){animation-duration:13s;animation-delay:-6s;opacity:.4}
        .bm-boat{animation:bm-bob 5s ease-in-out infinite alternate}
        @keyframes bm-bob{from{transform:translateY(-3px) rotate(-2deg)}to{transform:translateY(3px) rotate(2deg)}}
        .bm-sheen{opacity:.06;animation:bm-sheen 7s ease-in-out infinite alternate}
        @keyframes bm-drift{from{transform:translateX(-18px)}to{transform:translateX(22px)}}
        @keyframes bm-sheen{from{opacity:0}to{opacity:.12}}
        .bm-zone{cursor:pointer;outline:none;-webkit-tap-highlight-color:transparent}
        .bm-zone .bm-lift{transition:transform var(--dur-quick) var(--ease-standard);transform-box:fill-box;transform-origin:center}
        .bm-zone:hover .bm-lift,.bm-zone:focus-visible .bm-lift,.bm-zone[data-active="true"] .bm-lift{transform:translate(-5px,-7px) scale(1.03)}
        .bm-zone .bm-glow,.bm-zone .bm-ring{opacity:0;transition:opacity var(--dur-quick) var(--ease-standard)}
        .bm-zone:hover .bm-glow,.bm-zone:focus-visible .bm-glow,.bm-zone[data-active="true"] .bm-glow{opacity:.95}
        .bm-zone:focus-visible .bm-ring{opacity:1}
        @media (prefers-reduced-motion: reduce){.bm-wave,.bm-sheen,.bm-boat{animation:none}}
      `}</style>
      <defs>
        <filter id="bm-grain-filter" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.145  0 0 0 0 0.086  0 0 0 0 0.227  0 0 0 0.55 -0.12" />
        </filter>
        <pattern id="bm-grain" width="160" height="160" patternUnits="userSpaceOnUse">
          <rect width="160" height="160" filter="url(#bm-grain-filter)" opacity="0.5" />
        </pattern>
        <pattern id="bm-dots" width={7 * u} height={7 * u} patternUnits="userSpaceOnUse" patternTransform="rotate(22)">
          <circle cx={3.5 * u} cy={3.5 * u} r={1.15 * u} fill="#25163a" opacity="0.2" />
        </pattern>
        <pattern id="bm-hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
          <line x1="0" y1="0" x2="0" y2="9" stroke="#25163a" strokeWidth="1.4" opacity="0.1" />
        </pattern>
      </defs>

      <g aria-hidden="true" pointerEvents="none">
        {/* Land */}
        <rect x="-900" y="-600" width="2800" height="2100" fill="var(--color-paper)" />
        <rect x="-900" y="-600" width="2800" height="2100" fill="url(#bm-hatch)" opacity="0.6" />

        {/* Parks: soft blobs in the harbor teal, a hint of green space */}
        <g fill="var(--color-zone-harbor)" opacity="0.22">
          <path d="M-70 120 C0 60 140 70 210 130 C250 190 220 270 140 290 C60 300 -40 270 -80 210 C-100 170 -95 140 -70 120 Z" />
          <path d="M915 360 C960 330 1040 345 1060 400 C1070 450 1020 490 965 485 C915 475 890 400 915 360 Z" />
          <path d="M150 800 C230 770 300 790 310 840 C300 890 210 900 160 870 C130 850 130 820 150 800 Z" />
        </g>

        {/* Streets */}
        <g fill="none" stroke="var(--color-ink)" strokeLinecap="round">
          {STREETS.map((d, i) => (
            <path key={i} d={d} strokeWidth={i === 3 ? 7 : 3} opacity={i === 3 ? 0.08 : 0.11} />
          ))}
          <path d="M-700 560 L 160 590 L 340 640" strokeWidth="3" strokeDasharray="14 10" opacity="0.18" />
        </g>
        <g
          fontFamily="var(--font-body)"
          fontStyle="italic"
          fontWeight="600"
          fill="var(--color-ink-soft)"
          opacity="0.75"
          fontSize={12 * u}
          textAnchor="middle"
        >
          <text x="70" y="330">
            Druid Hill Park
          </text>
          <text x="990" y="560" transform={`rotate(-90 990 560)`} fontSize={11 * u}>
            Patterson Park
          </text>
        </g>

        {/* Water: misregistered overprint first, then the teal body */}
        <path d={WATER} fill="var(--color-primary)" opacity="0.28" transform="translate(7 5)" />
        <path d={WATER} fill="var(--color-water)" />
        <path d={WATER} fill="url(#bm-dots)" opacity="0.55" />
        <path className="bm-sheen" d={WATER} fill="#fff" />
        <g fill="none" stroke="var(--color-paper)" strokeWidth={2.4} strokeLinecap="round">
          {WAVES.map((d, i) => (
            <path key={i} d={d} className="bm-wave" />
          ))}
        </g>
        {[
          [790, 760, 1],
          [1190, 710, 0.8],
          [260, 760, 0.7],
        ].map(([x, y, s], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
            <g className="bm-boat" style={{ animationDelay: `${-i * 2.3}s` }}>
              <path d="M-14 0 L14 0 L9 8 L-9 8 Z" fill="var(--color-ink)" />
              <path d="M0 -30 L0 -3 L-15 -3 Z" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M2 -24 L2 -3 L14 -3 Z" fill="var(--color-sun)" stroke="var(--color-ink)" strokeWidth="1.6" strokeLinejoin="round" />
            </g>
          </g>
        ))}
        <path d={WATER} fill="none" stroke="var(--color-primary)" strokeWidth="2.5" opacity="0.5" transform="translate(4 3)" />
        <path d={WATER} fill="none" stroke="var(--color-ink)" strokeWidth="3" strokeLinejoin="round" />
        <g fontFamily="var(--font-display)" fontStyle="italic" fontWeight="600" fill="var(--color-paper)" opacity="0.85" textAnchor="middle">
          <text x="1010" y="830" fontSize={15 * u}>
            Patapsco River
          </text>
          <text x="290" y="790" fontSize={13 * u} opacity="0.8">
            Middle Branch
          </text>
        </g>
      </g>

      {children}

      <g aria-hidden="true" pointerEvents="none">
        <rect x="-900" y="-600" width="2800" height="2100" fill="url(#bm-grain)" style={{ mixBlendMode: "multiply" }} />
        {compass && (
          <g transform={`translate(${viewBox.x + viewBox.w - 46 * u} ${viewBox.y + viewBox.h - 58 * u}) scale(${u})`}>
            <circle r="26" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="2" />
            <path d="M0 -21 L5 0 L0 21 L-5 0 Z" fill="var(--color-ink)" />
            <path d="M-21 0 L0 -4 L21 0 L0 4 Z" fill="var(--color-primary)" opacity="0.85" />
            <path d="M0 -21 L5 0 L-5 0 Z" fill="var(--color-primary)" />
            <text y="-30" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="800" fontSize="13" fill="var(--color-ink)">
              N
            </text>
          </g>
        )}
      </g>
    </svg>
  );
}
