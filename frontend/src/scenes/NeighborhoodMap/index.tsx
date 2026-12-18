import { motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { mapAdapter } from "../../adapters/map";
import { BaltimoreMapArt } from "../../components/maps/BaltimoreMapArt";
import {
  padBox,
  pathBox,
  shortName,
  unionBox,
  useFitScale,
  zoneColor,
  type Box,
} from "../../components/maps/geometry";
import { Button, buttonClass } from "../../components/Button";
import { Chip } from "../../components/Chip";
import { ProgressBar } from "../../components/ProgressBar";
import { Scene } from "../../components/Scene";
import { useCity, useCollectedIds, useGuideLine, useNeighborhood } from "../../hooks/data";
import { duration, ease, reducedTransition, spring, stagger } from "../../tokens/motion";
import type { LocationSummary, Neighborhood } from "../../types";

export default function NeighborhoodMap() {
  const { slug = "" } = useParams();
  const q = useNeighborhood(slug);

  if (q.isError) {
    const notFound = (q.error as { status?: number }).status === 404;
    return (
      <Scene className="bg-night text-paper">
        <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
          <h1 className="font-display text-2xl font-bold">
            {notFound ? "We can't find that neighborhood" : "The neighborhood didn't load"}
          </h1>
          <p className="text-lg text-paper/80">
            {notFound ? "Back to the city map to pick another one." : "Check your connection and give it another go."}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {!notFound && <Button onClick={() => q.refetch()}>Try again</Button>}
            <Link to="/city/baltimore" className={buttonClass(notFound ? "primary" : "secondary")}>
              Back to the city map
            </Link>
          </div>
        </div>
      </Scene>
    );
  }
  if (q.isPending) return <HoodSkeleton />;
  return <Hood n={q.data} />;
}

function Hood({ n }: { n: Neighborhood }) {
  const reduced = !!useReducedMotion();
  const navigate = useNavigate();
  const collected = useCollectedIds();
  const city = useCity(n.city_slug || "baltimore").data;
  const mapRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);

  const mustSee = useMemo(() => n.locations.filter((l) => l.is_must_see), [n.locations]);
  const nearby = useMemo(() => n.locations.filter((l) => !l.is_must_see), [n.locations]);
  const done = mustSee.filter((l) => collected.has(l.id)).length;
  const complete = mustSee.length > 0 && done === mustSee.length;

  // One guide line for this screen; when every must-see is stamped it switches to the celebration line.
  useGuideLine(
    "neighborhood",
    complete ? `${n.slug}:complete` : n.slug,
    complete ? { text: "That's every must-see here. Nicely done!", state: "celebrate" } : undefined,
  );

  const view: Box = useMemo(() => {
    const zone = pathBox(n.map_shape);
    return padBox(unionBox(zone, n.locations.map((l) => mapAdapter.project(l))), 0.26, 0.3);
  }, [n.map_shape, n.locations]);
  const { ppu, cw, ch } = useFitScale(mapRef, view);
  // Pins and labels are sized in screen pixels (a little larger on big screens).
  const unit = (1 / ppu) * (cw >= 900 ? 1.2 : 1);

  const [activeId, setActiveId] = useState<number | null>(mustSee[0]?.id ?? null);
  useEffect(() => setActiveId(mustSee[0]?.id ?? null), [n.slug]); // eslint-disable-line react-hooks/exhaustive-deps

  // Mobile carousel: the card at the left edge is the "active" one and its pin shows a label.
  const onScroll = useCallback(() => {
    const el = trackRef.current;
    if (!el || el.scrollWidth <= el.clientWidth + 4) return;
    const items = Array.from(el.children) as HTMLElement[];
    const left = el.scrollLeft + 8;
    let best = 0;
    items.forEach((it, i) => {
      if (it.offsetLeft - 16 <= left) best = i;
    });
    if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) best = items.length - 1;
    const id = mustSee[best]?.id;
    if (id != null) setActiveId(id);
  }, [mustSee]);

  const others = useMemo(
    () => (city?.neighborhoods ?? []).filter((z) => z.slug !== n.slug),
    [city, n.slug],
  );

  // The pin px position, used to keep its label inside the map frame.
  const offX = (cw - view.w * ppu) / 2;
  const toPx = (x: number) => offX + (x - view.x) * ppu;

  const pinTransition = reduced ? reducedTransition : spring.pin;

  return (
    <Scene className="bg-night text-paper" label={`${n.name} map`}>
      <div className="grid min-h-[100dvh] grid-cols-1 grid-rows-[auto_minmax(250px,1fr)_auto] lg:h-[100dvh] lg:grid-cols-[1fr_26rem] lg:grid-rows-[auto_auto_1fr] xl:grid-cols-[1fr_29rem]">
        {/* Header and teaser cards come before the map in the DOM, so reading order is the list first */}
        <div className="px-4 pt-[76px] sm:px-6 lg:col-start-2 lg:row-start-1 lg:px-8 lg:pt-24">
          <header>
            <h1 className="font-display text-[clamp(1.9rem,6vw,2.75rem)] font-extrabold leading-none">{n.name}</h1>
            <p className="mt-1.5 text-base text-paper/80 sm:text-lg">{n.tagline}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
              <div className="w-full min-w-[7rem] max-w-[12rem] flex-1 rounded-pill bg-paper p-1.5 shadow-paper">
                <ProgressBar
                  value={done}
                  max={mustSee.length}
                  label={`${n.name} stamps`}
                  color={zoneColor(n.color_token)}
                />
              </div>
              <p className="shrink-0 text-sm font-semibold" aria-live="polite">
                {done} of {mustSee.length} stamped
              </p>
              {complete && <Chip tone="sun">Neighborhood complete</Chip>}
            </div>
          </header>
        </div>

        <div className="row-start-3 min-w-0 px-4 pb-[116px] pt-4 sm:px-6 lg:col-start-2 lg:row-start-2 lg:min-h-0 lg:overflow-y-auto lg:px-8 lg:pb-10 lg:pt-6">
            <h2 className="sr-only">Must-see spots</h2>
            <ul
              ref={trackRef}
              onScroll={onScroll}
              className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 pt-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0 [&::-webkit-scrollbar]:hidden"
            >
              {mustSee.map((l, i) => (
                <motion.li
                  key={l.id}
                  className="w-[min(78vw,19rem)] shrink-0 snap-start scroll-ml-4 lg:w-auto lg:scroll-ml-0"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={reduced ? reducedTransition : { duration: duration.scene, ease: ease.emphasized, delay: 0.25 + i * stagger }}
                >
                  <TeaserCard
                    loc={l}
                    index={i + 1}
                    color={zoneColor(n.color_token)}
                    collected={collected.has(l.id)}
                    active={activeId === l.id}
                    onActive={() => setActiveId(l.id)}
                  />
                </motion.li>
              ))}
            </ul>
            {nearby.length > 0 && (
              <div className="mt-5 hidden lg:block">
                <h2 className="font-display text-lg font-bold">Also nearby</h2>
                <ul className="mt-2 space-y-1">
                  {nearby.map((l) => (
                    <li key={l.id}>
                      <Link
                        to={`/l/${l.slug}`}
                        className="flex min-h-11 items-center gap-2 rounded-chip text-base text-paper/85 underline-offset-4 hover:text-paper hover:underline"
                      >
                        <span aria-hidden className="size-2.5 rounded-full border-2 border-paper/70" />
                        {l.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
        </div>

        {/* Map */}
        <div className="relative row-start-2 mx-2 mt-3 min-h-[250px] overflow-hidden rounded-[28px] shadow-paper sm:mx-4 lg:col-start-1 lg:row-span-3 lg:row-start-1 lg:m-0 lg:rounded-none lg:shadow-none">
          <div ref={mapRef} className="absolute inset-0">
            <motion.div
              className="h-full w-full"
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.12 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={reduced ? reducedTransition : { duration: duration.scene, ease: ease.emphasized }}
            >
              <BaltimoreMapArt viewBox={view} unit={unit} className="h-full w-full" label={`Map of ${n.name}`}>
                <g aria-hidden="true" pointerEvents="none">
                  {others.map((z) => (
                    <path
                      key={z.slug}
                      d={z.map_shape}
                      fill={zoneColor(z.color_token)}
                      fillOpacity="0.28"
                      stroke="var(--color-ink)"
                      strokeOpacity="0.35"
                      strokeWidth="1.5"
                      strokeDasharray="5 5"
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                </g>
                <path d={n.map_shape} fill="var(--color-ink)" opacity="0.2" transform="translate(7 9)" pointerEvents="none" />
                <path d={n.map_shape} fill="var(--color-primary)" opacity="0.45" transform="translate(4 3)" pointerEvents="none" />
                <path
                  d={n.map_shape}
                  fill={zoneColor(n.color_token)}
                  stroke="var(--color-ink)"
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                  pointerEvents="none"
                />
                <path d={n.map_shape} fill="url(#bm-dots)" pointerEvents="none" />

                {nearby.map((l, i) => (
                  <Pin
                    key={l.id}
                    loc={l}
                    unit={unit}
                    kind="nearby"
                    active={activeId === l.id}
                    collected={false}
                    transition={pinTransition}
                    delay={0.2 + (mustSee.length + i) * stagger * 0.6}
                    reduced={reduced}
                    labelShift={0}
                    onActive={() => setActiveId(l.id)}
                    onGo={() => navigate(`/l/${l.slug}`)}
                  />
                ))}
                {mustSee.map((l, i) => (
                  <Pin
                    key={l.id}
                    loc={l}
                    unit={unit}
                    kind="must"
                    index={i + 1}
                    active={activeId === l.id}
                    collected={collected.has(l.id)}
                    transition={pinTransition}
                    delay={0.2 + i * stagger}
                    reduced={reduced}
                    labelShift={labelShift(toPx(mapAdapter.project(l).x), cw, l.name)}
                    onActive={() => setActiveId(l.id)}
                    onGo={() => navigate(`/l/${l.slug}`)}
                  />
                ))}
              </BaltimoreMapArt>
            </motion.div>
          </div>
        </div>
      </div>
    </Scene>
  );
}

/** Keep a pin's label inside the map frame (px offset, converted by the pin). */
function labelShift(pinPx: number, cw: number, name: string): number {
  if (!cw) return 0;
  const half = (Math.min(shortName(name).length, 24) * 0.58 * 14 + 22) / 2 + 8;
  if (pinPx - half < 0) return half - pinPx;
  if (pinPx + half > cw) return cw - half - pinPx;
  return 0;
}

function Pin({
  loc,
  unit,
  kind,
  index,
  active,
  collected,
  transition,
  delay,
  reduced,
  labelShift,
  onActive,
  onGo,
}: {
  loc: LocationSummary;
  unit: number;
  kind: "must" | "nearby";
  index?: number;
  active: boolean;
  collected: boolean;
  transition: object;
  delay: number;
  reduced: boolean;
  labelShift: number;
  onActive: () => void;
  onGo: () => void;
}) {
  const must = kind === "must";
  const label = shortName(loc.name);
  const lw = label.length * 0.58 * 14 + 22;
  const ly = must ? -64 : -34;
  return (
    <g transform={`translate(${mapAdapter.project(loc).x} ${mapAdapter.project(loc).y}) scale(${unit})`}>
      <motion.g
        initial={reduced ? { opacity: 0 } : { opacity: 0, y: -46 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...transition, delay }}
      >
        <a
          href={`/l/${loc.slug}`}
          aria-label={loc.name}
          className="bm-pin"
          onClick={(e) => {
            e.preventDefault();
            onGo();
          }}
          // SVG <a> does not reliably turn Enter into a click in Chromium: handle the keyboard ourselves (S8).
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onGo();
            }
          }}
          onPointerEnter={onActive}
          onFocus={onActive}
          style={{ cursor: "pointer", outline: "none" }}
        >
          <style>{`.bm-pin:focus-visible .bm-pin-ring{opacity:1}.bm-pin-ring{opacity:0}.bm-pin .bm-pin-body{transition:transform var(--dur-quick) var(--ease-standard);transform-box:fill-box;transform-origin:50% 100%}.bm-pin:hover .bm-pin-body{transform:scale(1.12)}`}</style>
          {/* Touch target: at least 48px */}
          <circle cx="0" cy={must ? -26 : -9} r={must ? 26 : 24} fill="transparent" />
          <ellipse cx="0" cy="1" rx={must ? 11 : 6} ry={must ? 4 : 2.5} fill="var(--color-ink)" opacity="0.3" />
          <circle className="bm-pin-ring" cx="0" cy={must ? -30 : -9} r={must ? 24 : 15} fill="none" stroke="var(--color-paper)" strokeWidth="4" strokeDasharray="3 6" strokeLinecap="round" />
          <circle className="bm-pin-ring" cx="0" cy={must ? -30 : -9} r={must ? 27 : 18} fill="none" stroke="var(--color-ink)" strokeWidth="2" />
          <g className="bm-pin-body" style={{ transform: active ? "scale(1.18)" : undefined, transformOrigin: "50% 100%", transformBox: "fill-box" }}>
            {must ? (
              <>
                <path
                  d="M0 0 C-5 -10 -19 -18 -19 -31 A19 19 0 1 1 19 -31 C19 -18 5 -10 0 0 Z"
                  fill={collected ? "var(--color-sun)" : "var(--color-primary)"}
                  stroke="var(--color-ink)"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <circle cx="0" cy="-31" r="11.5" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="1.5" />
                {collected ? (
                  <path d="M-6 -31 L-1.5 -26 L7 -37" fill="none" stroke="var(--color-ink)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                ) : (
                  <text
                    x="0"
                    y="-25.5"
                    textAnchor="middle"
                    fontFamily="var(--font-display)"
                    fontWeight="800"
                    fontSize="16"
                    fill="var(--color-ink)"
                    aria-hidden="true"
                  >
                    {index}
                  </text>
                )}
              </>
            ) : (
              <>
                <circle cx="0" cy="-9" r="8" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="2.5" />
                <circle cx="0" cy="-9" r="2.6" fill="var(--color-ink)" />
              </>
            )}
          </g>
          {active && (
            <g transform={`translate(${labelShift} ${ly})`} pointerEvents="none" aria-hidden="true">
              <rect x={-lw / 2 + 2.5} y="-14.5" width={lw} height="29" rx="9" fill="var(--color-ink)" opacity="0.85" />
              <rect x={-lw / 2} y="-17" width={lw} height="29" rx="9" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="1.8" />
              <text x="0" y="3" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="700" fontSize="14" fill="var(--color-ink)">
                {label}
              </text>
            </g>
          )}
        </a>
      </motion.g>
    </g>
  );
}

function TeaserCard({
  loc,
  index,
  color,
  collected,
  active,
  onActive,
}: {
  loc: LocationSummary;
  index: number;
  color: string;
  collected: boolean;
  active: boolean;
  onActive: () => void;
}) {
  return (
    <Link
      to={`/l/${loc.slug}`}
      onPointerEnter={onActive}
      onFocus={onActive}
      className="group relative flex h-full gap-3 rounded-card bg-paper p-3.5 text-ink shadow-paper transition-[transform,box-shadow] duration-[var(--dur-quick)] ease-[var(--ease-standard)] hover:-translate-y-0.5 hover:shadow-lift active:translate-x-0.5 active:translate-y-0.5 active:shadow-none lg:min-h-0"
      style={{ borderLeft: `8px solid ${color}`, outlineOffset: 3 }}
      data-active={active}
    >
      <span
        aria-hidden
        className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-full border-2 border-ink font-display text-base font-extrabold ${
          collected ? "bg-sun" : "bg-primary/15"
        }`}
      >
        {collected ? (
          <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 10.5 8.5 15 16 5" />
          </svg>
        ) : (
          index
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="font-display text-lg font-bold leading-tight line-clamp-2 lg:line-clamp-none">
          {loc.name}
        </span>
        <span className="mt-1 text-sm leading-snug text-ink-soft line-clamp-2 lg:line-clamp-3">
          {loc.teaser}
        </span>
        <span className="mt-2 flex items-center gap-2 text-sm font-medium text-ink">
          {loc.category}
          {collected && <span className="rounded-chip bg-sun px-2 py-0.5 text-xs font-semibold">Stamped</span>}
        </span>
      </span>
    </Link>
  );
}

function HoodSkeleton() {
  return (
    <Scene className="bg-night text-paper" label="Loading neighborhood">
      <div className="flex min-h-[100dvh] flex-col gap-4 px-4 pb-24 pt-[84px]" role="status" aria-busy="true">
        <span className="sr-only">Loading the neighborhood</span>
        <div className="animate-pulse space-y-3">
          <div className="h-10 w-2/3 rounded-chip bg-paper/15" />
          <div className="h-4 w-1/2 rounded-chip bg-paper/10" />
        </div>
        <div className="min-h-[250px] flex-1 animate-pulse rounded-[28px] bg-paper/10" />
        <div className="flex gap-3 overflow-hidden">
          <div className="h-32 w-[75vw] shrink-0 animate-pulse rounded-card bg-paper/10" />
          <div className="h-32 w-[75vw] shrink-0 animate-pulse rounded-card bg-paper/10" />
        </div>
      </div>
    </Scene>
  );
}
