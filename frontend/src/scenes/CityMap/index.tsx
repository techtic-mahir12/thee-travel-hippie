import { motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { TransformComponent, TransformWrapper, type ReactZoomPanPinchContentRef } from "react-zoom-pan-pinch";

import { BaltimoreMapArt } from "../../components/maps/BaltimoreMapArt";
import { boxCenter, pathBox, useFitScale, zoneColor, type Box } from "../../components/maps/geometry";
import { Scene } from "../../components/Scene";
import { buttonClass, Button } from "../../components/Button";
import { useCity, useGuideLine, usePassport } from "../../hooks/data";
import { duration, ease } from "../../tokens/motion";
import type { Neighborhood } from "../../types";

/** Cropped to the six zones with room for the top bar. Art keeps drawing past this, so wide screens stay filled. */
const CITY_VIEW: Box = { x: 150, y: -40, w: 780, h: 860 };
const ZOOM_IN = 2.7;

interface Progress {
  collected: number;
  total: number;
  complete: boolean;
}

export default function CityMap() {
  const { slug = "baltimore" } = useParams();
  const city = useCity(slug);
  const passport = usePassport().data;
  useGuideLine("city", slug);

  const progress = useMemo(() => {
    const m = new Map<string, Progress>();
    passport?.neighborhoods.forEach((n) =>
      m.set(n.slug, { collected: n.collected, total: n.total, complete: n.complete }),
    );
    return m;
  }, [passport]);

  if (city.isError) {
    const notFound = (city.error as { status?: number }).status === 404;
    return notFound ? (
      <Placeholder title="We can't find that city" body="Head back to the globe and pick another stop.">
        <Link to="/globe" className={buttonClass("primary")}>
          Back to the globe
        </Link>
      </Placeholder>
    ) : (
      <Placeholder title="The map didn't load" body="Check your connection and give it another go.">
        <Button onClick={() => city.refetch()}>Try again</Button>
      </Placeholder>
    );
  }

  if (city.isPending) return <MapSkeleton />;

  const data = city.data;
  if (data.status !== "live" || data.neighborhoods.length === 0) {
    return (
      <Placeholder title={`${data.name} is coming soon`} body="Mabel is still packing her bags for this one. Baltimore is ready when you are.">
        <Link to="/city/baltimore" className={buttonClass("primary")}>
          Explore Baltimore
        </Link>
        <Link to="/globe" className={buttonClass("secondary")}>
          Back to the globe
        </Link>
      </Placeholder>
    );
  }

  return <LiveMap neighborhoods={data.neighborhoods} cityName={data.name} progress={progress} signedIn={!!passport} />;
}

function LiveMap({
  neighborhoods,
  cityName,
  progress,
  signedIn,
}: {
  neighborhoods: Neighborhood[];
  cityName: string;
  progress: Map<string, Progress>;
  signedIn: boolean;
}) {
  const navigate = useNavigate();
  const reduced = !!useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const twRef = useRef<ReactZoomPanPinchContentRef>(null);
  const downRef = useRef({ x: 0, y: 0 });
  const timer = useRef<number>(0);
  const { ppu, cw, ch } = useFitScale(stageRef, CITY_VIEW);
  const unit = 1 / ppu;
  const [hover, setHover] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);

  const zones = useMemo(
    () =>
      [...neighborhoods]
        .sort((a, b) => a.order - b.order)
        .map((n) => {
          const box = pathBox(n.map_shape);
          return { n, box, c: boxCenter(box) };
        }),
    [neighborhoods],
  );

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const go = useCallback(
    (z: (typeof zones)[number]) => {
      if (leaving) return;
      setLeaving(z.n.slug);
      const to = `/n/${z.n.slug}`;
      if (reduced) return void navigate(to);
      // Zoom the camera onto the zone, then hand over to the neighborhood screen.
      const offX = (cw - CITY_VIEW.w * ppu) / 2;
      const offY = (ch - CITY_VIEW.h * ppu) / 2;
      const px = offX + (z.c.x - CITY_VIEW.x) * ppu;
      const py = offY + (z.c.y - CITY_VIEW.y) * ppu;
      twRef.current?.setTransform(cw / 2 - px * ZOOM_IN, ch / 2 - py * ZOOM_IN, ZOOM_IN, 560, "easeInOutQuad");
      timer.current = window.setTimeout(() => navigate(to), 520);
    },
    [leaving, reduced, cw, ch, ppu, navigate],
  );

  // A drag that ends on a zone must not count as a tap.
  const onDown = (e: PointerEvent) => (downRef.current = { x: e.clientX, y: e.clientY });
  const wasDrag = (e: { clientX: number; clientY: number }) =>
    Math.hypot(e.clientX - downRef.current.x, e.clientY - downRef.current.y) > 8;

  const hovered = zones.find((z) => z.n.slug === hover);
  const doneCount = [...progress.values()].filter((p) => p.complete).length;
  const fs = 14 * unit;

  return (
    <Scene className="bg-night" label={`${cityName} map`}>
      <div ref={stageRef} className="absolute inset-0" onPointerDownCapture={onDown}>
        <TransformWrapper
          ref={twRef}
          minScale={1}
          maxScale={4}
          limitToBounds
          centerOnInit
          doubleClick={{ mode: "reset", animationTime: 300 }}
          wheel={{ step: 0.12 }}
          panning={{ velocityDisabled: false }}
          onTransform={(_, s) => setZoomed(s.scale > 1.02)}
        >
          {({ resetTransform }) => (
            <>
              <TransformComponent
                wrapperStyle={{ width: "100%", height: "100%" }}
                contentStyle={{ width: "100%", height: "100%" }}
              >
                <div className="relative h-full w-full" style={{ height: ch || "100dvh", width: cw || "100%" }}>
                  <BaltimoreMapArt viewBox={CITY_VIEW} unit={unit} className="h-full w-full" label={`Map of ${cityName}`}>
                    {zones.map(({ n, c }) => {
                      const p = progress.get(n.slug);
                      const lines = n.name.split(" ");
                      const l1 = lines.length > 1 ? lines[0] : n.name;
                      const l2 = lines.length > 1 ? lines.slice(1).join(" ") : "";
                      const wch = Math.max(l1.length, l2.length);
                      const lw = wch * 0.6 * fs + 20 * unit;
                      const lh = (l2 ? 2.15 : 1.15) * fs + 12 * unit;
                      const fade = leaving && leaving !== n.slug;
                      return (
                        <motion.g
                          key={n.slug}
                          animate={{ opacity: fade ? 0.25 : 1 }}
                          transition={{ duration: duration.base }}
                          initial={false}
                        >
                          <g
                            className="bm-zone"
                            role="button"
                            tabIndex={0}
                            aria-label={n.name}
                            data-active={hover === n.slug}
                            onClick={(e) => !wasDrag(e) && go(zones.find((z) => z.n.slug === n.slug)!)}
                            onKeyDown={(e: KeyboardEvent) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                go(zones.find((z) => z.n.slug === n.slug)!);
                              }
                            }}
                            onPointerEnter={(e) => e.pointerType === "mouse" && setHover(n.slug)}
                            onPointerLeave={() => setHover((h) => (h === n.slug ? null : h))}
                            onFocus={() => setHover(n.slug)}
                            onBlur={() => setHover((h) => (h === n.slug ? null : h))}
                          >
                            <path d={n.map_shape} fill="var(--color-ink)" opacity="0.22" transform="translate(7 9)" />
                            <g className="bm-lift">
                              <path
                                className="bm-glow"
                                d={n.map_shape}
                                fill="none"
                                stroke="var(--color-sun)"
                                strokeWidth={11}
                                strokeLinejoin="round"
                                vectorEffect="non-scaling-stroke"
                              />
                              <path d={n.map_shape} fill="var(--color-primary)" opacity="0.5" transform="translate(4 3)" />
                              <path
                                d={n.map_shape}
                                fill={zoneColor(n.color_token)}
                                stroke="var(--color-ink)"
                                strokeWidth={2.5}
                                strokeLinejoin="round"
                                vectorEffect="non-scaling-stroke"
                              />
                              <path d={n.map_shape} fill="url(#bm-dots)" />
                              <path
                                className="bm-ring"
                                d={n.map_shape}
                                fill="none"
                                stroke="var(--color-paper)"
                                strokeWidth={6}
                                strokeDasharray="2 9"
                                strokeLinecap="round"
                                vectorEffect="non-scaling-stroke"
                              />
                              {/* Sticker label */}
                              <g transform={`translate(${c.x} ${c.y}) rotate(-2)`}>
                                <rect
                                  x={-lw / 2 + 3 * unit}
                                  y={-lh / 2 + 3 * unit}
                                  width={lw}
                                  height={lh}
                                  rx={8 * unit}
                                  fill="var(--color-ink)"
                                  opacity="0.85"
                                />
                                <rect
                                  x={-lw / 2}
                                  y={-lh / 2}
                                  width={lw}
                                  height={lh}
                                  rx={8 * unit}
                                  fill="var(--color-paper)"
                                  stroke="var(--color-ink)"
                                  strokeWidth={1.5}
                                  vectorEffect="non-scaling-stroke"
                                />
                                <text
                                  textAnchor="middle"
                                  fontFamily="var(--font-display)"
                                  fontWeight="700"
                                  fontSize={fs}
                                  fill="var(--color-ink)"
                                  aria-hidden="true"
                                >
                                  <tspan x="0" y={l2 ? -0.18 * fs : 0.36 * fs}>
                                    {l1}
                                  </tspan>
                                  {l2 && (
                                    <tspan x="0" dy={1.1 * fs}>
                                      {l2}
                                    </tspan>
                                  )}
                                </text>
                              </g>
                              {p?.complete && (
                                <g transform={`translate(${c.x + lw / 2 - 2 * unit} ${c.y - lh / 2 - 2 * unit}) rotate(8)`} aria-hidden="true">
                                  <circle r={13 * unit} fill="var(--color-sun)" stroke="var(--color-ink)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
                                  <path
                                    d={`M${-6 * unit} ${0.5 * unit} L${-1.5 * unit} ${5 * unit} L${7 * unit} ${-5 * unit}`}
                                    fill="none"
                                    stroke="var(--color-ink)"
                                    strokeWidth={2.6}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    vectorEffect="non-scaling-stroke"
                                  />
                                </g>
                              )}
                            </g>
                          </g>
                        </motion.g>
                      );
                    })}
                  </BaltimoreMapArt>
                </div>
              </TransformComponent>
              {zoomed && !leaving && (
                <Button variant="secondary" className="absolute bottom-5 right-4 z-20" onClick={() => resetTransform(300)}>
                  Reset view
                </Button>
              )}
            </>
          )}
        </TransformWrapper>
      </div>

      <DuskTint />

      <motion.div
        initial={reduced ? { opacity: 0 } : { opacity: 0, y: -10, rotate: -3 }}
        animate={{ opacity: leaving ? 0 : 1, y: 0, rotate: reduced ? 0 : -1.2 }}
        transition={{ duration: duration.scene, ease: ease.emphasized, delay: reduced ? 0 : 0.15 }}
        className="pointer-events-none absolute left-3 top-[76px] z-10 w-[min(21rem,calc(100%-1.5rem))] rounded-card bg-paper px-4 py-3 text-ink shadow-paper sm:left-5"
      >
        <h1 className="font-display text-xl font-bold">Pick a neighborhood</h1>
        <p className="mt-1 min-h-[2.75rem] text-sm leading-snug text-ink-soft">
          {hovered ? (
            <>
              <strong className="font-semibold text-ink">{hovered.n.name}.</strong> {hovered.n.tagline}
            </>
          ) : signedIn ? (
            `${doneCount} of ${zones.length} finished. Tap a patch to dive in.`
          ) : (
            "Tap a patch of the map to zoom in. Pinch or scroll to look around."
          )}
        </p>
      </motion.div>
    </Scene>
  );
}

/** Slow day-to-dusk wash over the map: opacity only, one loop, off for reduced motion. */
function DuskTint() {
  return (
    <>
      <style>{`
        @keyframes bm-warm{0%,100%{opacity:0}35%{opacity:.2}60%{opacity:.08}}
        @keyframes bm-dusk{0%,45%,100%{opacity:0}78%{opacity:.34}}
        @media (prefers-reduced-motion: reduce){.bm-tint{animation:none!important;opacity:0}}
      `}</style>
      <div
        aria-hidden
        className="bm-tint pointer-events-none absolute inset-0 z-[5] bg-sun mix-blend-multiply"
        style={{ animation: "bm-warm 70s ease-in-out infinite", opacity: 0 }}
      />
      <div
        aria-hidden
        className="bm-tint pointer-events-none absolute inset-0 z-[5] bg-primary-deep mix-blend-multiply"
        style={{ animation: "bm-dusk 70s ease-in-out infinite", opacity: 0 }}
      />
    </>
  );
}

function MapSkeleton() {
  return (
    <Scene className="bg-night" label="Loading map">
      <div className="absolute inset-0" aria-busy="true" role="status">
        <span className="sr-only">Loading the map</span>
        <BaltimoreMapArt viewBox={CITY_VIEW} className="h-full w-full" compass={false}>
          <g className="animate-pulse" aria-hidden="true">
            {[
              [497, 505, 120, 62],
              [750, 545, 95, 80],
              [295, 585, 80, 78],
              [440, 345, 115, 70],
              [515, 675, 80, 80],
              [470, 160, 120, 75],
            ].map(([cx, cy, rx, ry], i) => (
              <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} fill="var(--color-ink)" opacity="0.18" />
            ))}
          </g>
        </BaltimoreMapArt>
      </div>
    </Scene>
  );
}

function Placeholder({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <Scene className="bg-night text-paper">
      <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="font-display text-2xl font-bold">{title}</h1>
        <p className="text-lg text-paper/80">{body}</p>
        <div className="mt-2 flex flex-wrap justify-center gap-3">{children}</div>
      </div>
    </Scene>
  );
}
