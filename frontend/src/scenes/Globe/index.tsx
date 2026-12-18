import { motion, useReducedMotion } from "framer-motion";
import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";

import { Button } from "../../components/Button";
import { Scene } from "../../components/Scene";
import { Sheet } from "../../components/Sheet";
import { SpeechBubble } from "../../components/SpeechBubble";
import { useCities, useGuideLine } from "../../hooks/data";
import { useUI } from "../../state/store";
import { duration, ease } from "../../tokens/motion";
import type { City } from "../../types";
import GlobeCanvas, { type Ctl, facing, GLOBE_SPINS, ZOOM_MAX, ZOOM_MIN, ZOOM_START, ZOOM_START_WIDE } from "./GlobeCanvas";
import { Pin, PIN_CSS } from "./Pin";
import { StaticGlobe } from "./StaticGlobe";

const shortName = (c: City) => c.name.split(",")[0];

function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Anything the 3D scene throws becomes the illustrated fallback instead of a blank screen. */
class Boundary extends Component<{ fallback: ReactNode; onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function newCtl(reduced: boolean): Ctl {
  const start = facing(39.29, -76.61);
  return {
    ry: GLOBE_SPINS ? start.ry + 0.9 : start.ry, // still globe: already facing Baltimore, nothing eases into place
    rx: start.rx,
    vy: 0,
    vx: 0,
    dragging: false,
    hovering: false,
    lastInput: performance.now(),
    zoom: reduced ? (innerWidth > innerHeight ? ZOOM_START_WIDE : ZOOM_START) : ZOOM_MAX,
    zoomTarget: innerWidth > innerHeight ? ZOOM_START_WIDE : ZOOM_START,
    flyDistance: null,
    fly: null,
    focus: reduced || !GLOBE_SPINS ? null : facing(39.29, -76.61),
    pinFade: 1,
  };
}

/** Body of the "coming soon" sheet. Mounted only while open so the guide line is fetched on demand. */
function SoonBody({ city, onClose, onVisitLive }: { city: City; onClose: () => void; onVisitLive: () => void }) {
  const line = useGuideLine("city", city.slug, {
    text: `${shortName(city)} is on my list. I'm still finding the best spots there.`,
    state: "tip",
  });
  const text = line?.text ?? `${shortName(city)} is on my list. I'm still finding the best spots there.`;
  return (
    <div>
      <h2 className="text-xl font-bold">{shortName(city)} is coming soon</h2>
      <p className="mt-2 text-ink-soft">
        We are still collecting the stories and hidden corners worth a stop. Baltimore is ready for you right now.
      </p>
      <div className="mt-5">
        <SpeechBubble tail="bottom">{text}</SpeechBubble>
      </div>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row-reverse">
        <Button size="lg" onClick={onVisitLive} className="sm:flex-1">
          Explore our first city
        </Button>
        <Button size="lg" variant="secondary" onClick={onClose} className="border-2 border-ink/25 sm:flex-1">
          Back to the globe
        </Button>
      </div>
    </div>
  );
}

export default function GlobeScene() {
  const navigate = useNavigate();
  const reduced = !!useReducedMotion();
  const citiesQ = useCities();
  const cities = useMemo(
    () => [...(citiesQ.data ?? [])].sort((a, b) => Number(b.status === "live") - Number(a.status === "live")),
    [citiesQ.data],
  );
  const globeLine = useGuideLine("city", "globe", { text: "Tap the glowing pin. Baltimore is waiting!", state: "point-right" });

  const [soon, setSoon] = useState<City | null>(null);
  const say = useUI((s) => s.say);
  const closeSoon = useCallback(() => {
    setSoon(null);
    // Hand the guide back to the globe prompt so it never keeps talking about the closed sheet.
    say(globeLine?.text ?? "Spin the globe and tap Baltimore. I'll show you around!", globeLine?.animation_state ?? "point-right");
  }, [say, globeLine]);
  const [leaving, setLeaving] = useState(false);
  const [webgl, setWebgl] = useState<boolean>(() => webglAvailable());
  const [ready, setReady] = useState(false);
  const lowEnd = useMemo(() => {
    const nav = navigator as Navigator & { deviceMemory?: number };
    return (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4;
  }, []);

  const ctl = useRef<Ctl>(newCtl(reduced));
  const pinRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const timer = useRef<number>();
  const soonOpen = useRef(false);
  soonOpen.current = !!soon;
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const live = cities.find((c) => c.status === "live");

  const flyTo = useCallback(
    (city: City) => {
      if (leaving) return;
      setSoon(null);
      setLeaving(true);
      const go = () => navigate(`/city/${city.slug}`);
      if (reduced) {
        timer.current = window.setTimeout(go, duration.quick * 1000 + 60);
        return;
      }
      const c = ctl.current;
      if (webgl) {
        const target = facing(city.lat, city.lng, 0.9);
        c.focus = null;
        c.vy = c.vx = 0;
        c.fly = {
          t0: performance.now(),
          dur: duration.fly * 1000,
          ry0: c.ry,
          ry1: target.ry,
          rx0: c.rx,
          rx1: target.rx,
          z0: 1.2 / (Math.tan((35 * Math.PI) / 360) * Math.min(1, innerWidth / innerHeight)) * c.zoom,
          z1: 1.45,
        };
      }
      timer.current = window.setTimeout(go, duration.fly * 1000);
    },
    [leaving, navigate, reduced, webgl],
  );

  const pick = useCallback(
    (city: City) => {
      if (city.status === "live") flyTo(city);
      else setSoon(city);
    },
    [flyTo],
  );

  const onPinFocus = useCallback((city: City) => {
    if (!GLOBE_SPINS) return;
    const c = ctl.current;
    c.focus = facing(city.lat, city.lng);
    c.vy = c.vx = 0;
    c.lastInput = performance.now();
  }, []);

  // ---- Input: drag with inertia, pinch and wheel zoom, arrow keys -------------------------------------
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stage.current;
    if (!el || !webgl || !GLOBE_SPINS) return; // still globe: no drag, wheel, pinch or arrow-key spinning
    const c = ctl.current;
    const pointers = new Map<number, { x: number; y: number }>();
    let last = { x: 0, y: 0, t: 0 };
    let pinch = 0;
    const clamp = (z: number) => Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z));

    const down = (e: PointerEvent) => {
      if (c.fly) return;
      el.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      c.dragging = true;
      c.focus = null;
      c.vy = c.vx = 0;
      c.lastInput = performance.now();
      last = { x: e.clientX, y: e.clientY, t: performance.now() };
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
    };
    const move = (e: PointerEvent) => {
      const p = pointers.get(e.pointerId);
      if (!p || c.fly) return;
      p.x = e.clientX;
      p.y = e.clientY;
      const now = performance.now();
      c.lastInput = now;
      if (pointers.size >= 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch > 0) c.zoomTarget = clamp(c.zoomTarget * (pinch / d));
        pinch = d;
        return;
      }
      const k = 0.0062 * c.zoom + 0.0006;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      const dt = Math.max(1, now - last.t) / 1000;
      c.ry += dx * k;
      c.rx += dy * k;
      c.vy = c.vy * 0.4 + ((dx * k) / dt) * 0.6;
      c.vx = c.vx * 0.4 + ((dy * k) / dt) * 0.6;
      last = { x: e.clientX, y: e.clientY, t: now };
    };
    const up = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size === 0) {
        c.dragging = false;
        // A pause before release means no fling.
        if (performance.now() - last.t > 90) c.vy = c.vx = 0;
        const cap = 4;
        c.vy = Math.max(-cap, Math.min(cap, c.vy));
        c.vx = Math.max(-cap, Math.min(cap, c.vx));
        c.lastInput = performance.now();
      }
      pinch = 0;
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      c.zoomTarget = clamp(c.zoomTarget * Math.exp(e.deltaY * 0.0012));
      c.lastInput = performance.now();
    };
    const enter = () => (c.hovering = true);
    const leave = () => (c.hovering = false);
    const key = (e: KeyboardEvent) => {
      if (soonOpen.current || c.fly || e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      const impulse = 1.4;
      let handled = true;
      if (e.key === "ArrowLeft") c.vy = impulse;
      else if (e.key === "ArrowRight") c.vy = -impulse;
      else if (e.key === "ArrowUp") c.vx = impulse * 0.7;
      else if (e.key === "ArrowDown") c.vx = -impulse * 0.7;
      else if (e.key === "+" || e.key === "=") c.zoomTarget = clamp(c.zoomTarget * 0.85);
      else if (e.key === "-") c.zoomTarget = clamp(c.zoomTarget / 0.85);
      else handled = false;
      if (handled) {
        e.preventDefault();
        c.focus = null;
        c.lastInput = performance.now();
      }
    };

    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    window.addEventListener("keydown", key);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      window.removeEventListener("keydown", key);
    };
  }, [webgl]);

  const onReady = useCallback(() => {
    performance.mark("globe-interactive");
    setReady(true);
  }, []);
  // The static globe is interactive immediately.
  useEffect(() => {
    if (!webgl) performance.mark("globe-interactive");
  }, [webgl]);

  const fallback = (
    <motion.div
      className="absolute inset-0 grid place-items-center"
      animate={leaving && !reduced ? { scale: 2.4 } : { scale: 1 }}
      transition={{ duration: duration.fly, ease: ease.emphasized }}
    >
      <StaticGlobe
        cities={cities}
        onPick={pick}
        lng0={-79}
        lat0={24}
        className="w-[min(132vw,90dvh)] max-w-none"
      />
    </motion.div>
  );

  return (
    <Scene transition="none" className="bg-night text-paper">
      <style>{PIN_CSS}</style>
      <h1 className="sr-only">Choose a city on the globe</h1>

      {/* Stage: the canvas draws the world; the pin buttons are laid over it. */}
      <div ref={stage} className="absolute inset-0 touch-none select-none" style={{ cursor: webgl && GLOBE_SPINS ? "grab" : undefined }}>
        {webgl ? (
          <Boundary fallback={fallback} onError={() => setWebgl(false)}>
            <div
              className="absolute inset-0 transition-opacity duration-[var(--dur-scene)]"
              style={{ opacity: ready || reduced ? 1 : 0 }}
            >
              <GlobeCanvas
                ctl={ctl}
                cities={cities}
                pinRefs={pinRefs}
                reduced={reduced}
                lowEnd={lowEnd}
                onReady={onReady}
                onLost={() => setWebgl(false)}
              />
            </div>
          </Boundary>
        ) : (
          fallback
        )}
      </div>

      {webgl && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {cities.map((c) => (
            <Pin
              key={c.slug}
              ref={(el) => {
                pinRefs.current[c.slug] = el;
              }}
              city={c}
              onPick={pick}
              onFocus={onPinFocus}
              className="left-0 top-0 opacity-0"
              style={{ zIndex: c.status === "live" ? 3 : 2 }}
            />
          ))}
        </div>
      )}

      {/* Plain-language hint. Sits under the top bar, never over the pins. */}
      <div className="pointer-events-none absolute inset-x-0 top-[72px] flex justify-center px-4 text-center sm:top-20">
        <p className="rounded-pill bg-night/70 px-4 py-2 text-sm text-paper backdrop-blur-sm">
          {webgl && GLOBE_SPINS ? "Drag to spin the globe. Tap a pin to go there." : "Tap a pin to go there."}
        </p>
      </div>

      {/* The fly-in ends in a soft wash of paper, which the city scene fades out of. */}
      <motion.div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-20 bg-paper"
        initial={false}
        animate={{ opacity: leaving ? 1 : 0 }}
        transition={
          reduced
            ? { duration: duration.quick }
            : leaving
              ? { delay: duration.fly * 0.55, duration: duration.fly * 0.45, ease: ease.standard }
              : { duration: duration.quick }
        }
      />

      <Sheet open={!!soon} label={soon ? `${shortName(soon)} is coming soon` : "Coming soon"} onClose={closeSoon}>
        {soon && <SoonBody city={soon} onClose={closeSoon} onVisitLive={() => live && flyTo(live)} />}
      </Sheet>
    </Scene>
  );
}
