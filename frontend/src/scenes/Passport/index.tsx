import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { Button, buttonClass } from "../../components/Button";
import { CoverFace, Emblem } from "../../components/passport/Cover";
import { paperStyle } from "../../components/passport/grain";
import { Spread } from "../../components/passport/Spread";
import { ProgressBar } from "../../components/ProgressBar";
import { Scene } from "../../components/Scene";
import { StampPress } from "../../components/StampPress";
import { useCity, useGuideLine, useMe, usePassport } from "../../hooks/data";
import { useUI } from "../../state/store";
import { ease } from "../../tokens/motion";
import type { LocationSummary, Passport } from "../../types";

const SEEN_KEY = "passport-seen-stamps";

function readSeen(): number[] | null {
  try {
    const raw = sessionStorage.getItem(SEEN_KEY);
    return raw ? (JSON.parse(raw) as number[]) : null;
  } catch {
    return null;
  }
}

function collectedIds(p: Passport): number[] {
  return p.neighborhoods.flatMap((n) => n.slots.filter((s) => s.collected_at).map((s) => s.location.id));
}

export default function PassportScene() {
  const me = useMe();
  const passport = usePassport();
  const openAuth = useUI((s) => s.openAuth);
  useGuideLine("stamp", "passport");

  if (me.isLoading) {
    return (
      <Scene className="bg-night text-paper" label="Passport">
        <div className="mx-auto max-w-5xl px-4 pt-24">
          <div className="h-[420px] animate-pulse rounded-[22px] bg-paper/10" aria-label="Loading your passport" role="status" />
        </div>
      </Scene>
    );
  }

  if (!me.data?.user) {
    return (
      <Scene className="bg-night text-paper" label="Passport">
        <div className="mx-auto grid min-h-[100dvh] max-w-4xl items-center gap-10 px-6 pb-32 pt-28 md:grid-cols-[minmax(0,320px)_1fr] md:gap-16">
          <div
            className="mx-auto aspect-[3/4] w-full max-w-[300px] -rotate-3 md:max-w-none"
            aria-hidden
          >
            <CoverFace />
          </div>
          <div className="text-center md:text-left">
            <h1 className="text-[clamp(2.25rem,6vw,3.5rem)] font-extrabold">Your passport is waiting</h1>
            <p className="mx-auto mt-4 max-w-[40ch] text-lg text-paper/85 md:mx-0">
              Sign in and every stamp you collect around Baltimore lands on its own page, ready to flip through any time.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 md:justify-start">
              <Button size="lg" onClick={() => openAuth("signin")}>
                Sign in
              </Button>
              <Link to="/globe" className={buttonClass("ghost", "lg", "underline decoration-2 underline-offset-4")}>
                Start exploring
              </Link>
            </div>
          </div>
        </div>
      </Scene>
    );
  }

  if (passport.isError) {
    return (
      <Scene className="bg-night text-paper" label="Passport">
        <div className="mx-auto max-w-md px-6 pt-32 text-center">
          <h1 className="text-3xl font-extrabold">The passport got stuck</h1>
          <p className="mt-3 text-paper/80">We could not open it just now. Give it another go.</p>
          <Button className="mt-6" onClick={() => passport.refetch()}>
            Try again
          </Button>
        </div>
      </Scene>
    );
  }

  if (!passport.data) {
    return (
      <Scene className="bg-night text-paper" label="Passport">
        <div className="mx-auto max-w-5xl px-4 pt-24">
          <div className="h-[420px] animate-pulse rounded-[22px] bg-paper/10" aria-label="Loading your passport" role="status" />
        </div>
      </Scene>
    );
  }

  return <PassportBook data={passport.data} />;
}

function PassportBook({ data }: { data: Passport }) {
  const reduced = !!useReducedMotion();
  const say = useUI((s) => s.say);
  const neighborhoods = useMemo(() => [...data.neighborhoods].sort((a, b) => a.order - b.order), [data]);
  const count = neighborhoods.length;
  const city = useCity("baltimore");
  const taglines = useMemo(
    () => Object.fromEntries((city.data?.neighborhoods ?? []).map((x) => [x.slug, x.tagline])),
    [city.data],
  );

  const [index, setIndex] = useState(0);
  const [opened, setOpened] = useState(false);
  const [queue, setQueue] = useState<LocationSummary[]>([]);
  const checked = useRef(false);
  const navigated = useRef(false);

  // Which stamps are new since the last visit this session? They land with the press once the cover is open.
  useEffect(() => {
    if (checked.current) return;
    checked.current = true;
    const now = collectedIds(data);
    const seen = readSeen();
    try {
      sessionStorage.setItem(SEEN_KEY, JSON.stringify(now));
    } catch {
      /* private mode: skip */
    }
    if (!seen) return;
    const fresh: LocationSummary[] = [];
    let first = -1;
    neighborhoods.forEach((n, i) =>
      n.slots.forEach((s) => {
        if (s.collected_at && !seen.includes(s.location.id)) {
          fresh.push(s.location);
          if (first < 0) first = i;
        }
      }),
    );
    if (fresh.length) {
      setQueue(fresh);
      setIndex(first);
    }
  }, [data, neighborhoods]);

  // Open the cover by itself on arrival.
  useEffect(() => {
    const t = window.setTimeout(() => setOpened(true), reduced ? 80 : 500);
    return () => window.clearTimeout(t);
  }, [reduced]);

  const go = useCallback(
    (delta: number) => {
      setOpened(true);
      setIndex((i) => Math.min(count - 1, Math.max(0, i + delta)));
    },
    [count],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  // Swipe: horizontal drags of 50px+ turn the page; vertical scroll is left alone.
  const start = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    start.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = start.current;
    start.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - s.y) * 1.5) go(dx < 0 ? 1 : -1);
  };

  // On a phone the pages are tall: bring the new page to the top when turning.
  const firstIndex = useRef(true);
  useEffect(() => {
    if (firstIndex.current) {
      firstIndex.current = false;
      return;
    }
    if (window.matchMedia("(max-width: 767px)").matches) {
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    }
  }, [index, reduced]);

  // Guide: after the screen line has had a moment, point at the next stamp in the neighborhood being viewed.
  const current = neighborhoods[index];
  useEffect(() => {
    if (!opened || !current) return;
    const next = current.slots.find((s) => !s.collected_at);
    if (!next) return;
    const t = window.setTimeout(
      () => say(`Next up in ${current.name}: ${next.location.name}.`, "point-right"),
      navigated.current ? 700 : 2400,
    );
    navigated.current = true;
    return () => window.clearTimeout(t);
  }, [opened, current, say]);

  const landingIds = useMemo(() => new Set(queue.map((l) => l.id)), [queue]);
  const pressing = opened ? queue[0] : undefined;

  if (!current) {
    return (
      <Scene className="bg-night text-paper" label="Passport">
        <h1 className="px-6 pt-32 text-center text-3xl font-extrabold">Your passport is waiting</h1>
      </Scene>
    );
  }

  return (
    <Scene className="bg-night text-paper" label="Passport">
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-[1120px] flex-col px-3 pb-36 pt-[88px] sm:px-6">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4 px-1">
          <div>
            <h1 className="text-[clamp(1.75rem,4vw,2.5rem)] font-extrabold">{data.display_name}&rsquo;s passport</h1>
            <p className="mt-1 text-paper/75">Baltimore, one stamp at a time.</p>
          </div>
          <div
            className="w-full max-w-[280px] -rotate-1 rounded-chip px-4 py-3 text-ink shadow-paper"
            style={paperStyle}
          >
            <p className="mb-2 font-display text-lg font-bold">
              {data.stamp_count} of {data.total_must_see}
              <span className="font-body text-sm font-normal text-ink-soft"> must-see stamps</span>
            </p>
            <ProgressBar value={data.stamp_count} max={data.total_must_see} label="Overall passport progress" />
          </div>
        </header>

        <div
          className="relative touch-pan-y"
          style={{ perspective: 2000 }}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (start.current = null)}
        >
          <div className="grid" style={{ transformStyle: "preserve-3d" }}>
            {neighborhoods.map((n, i) => (
              <Spread
                key={n.slug}
                n={n}
                number={i + 1}
                tagline={taglines[n.slug]}
                position={i === index ? "current" : i < index ? "before" : "after"}
                landingIds={landingIds}
                reduced={reduced}
                opened={opened}
              />
            ))}
          </div>

          {!(opened && reduced) && (
            <Cover opened={opened} reduced={reduced} name={data.display_name} count={data.stamp_count} total={data.total_must_see} />
          )}
        </div>

        <nav aria-label="Passport pages" className="mx-auto mt-7 flex w-full max-w-2xl items-center whitespace-nowrap justify-between gap-3">
          <Button variant="secondary" onClick={() => go(-1)} disabled={index === 0} aria-label="Previous page">
            <span aria-hidden>←</span>
            <span className="hidden sm:inline">Previous page</span>
          </Button>
          <div className="flex min-w-0 flex-col items-center gap-2">
            <ol className="hidden items-center gap-1 sm:flex">
              {neighborhoods.map((n, i) => (
                <li key={n.slug}>
                  <button
                    type="button"
                    onClick={() => go(i - index)}
                    aria-label={`Show ${n.name}`}
                    aria-current={i === index ? "true" : undefined}
                    className="group grid size-11 place-items-center rounded-full"
                  >
                    <span
                      className={`block rounded-full transition-all duration-[var(--dur-base)] ${
                        i === index ? "h-3 w-7 bg-sun" : "size-3 bg-paper/35 group-hover:bg-paper/70"
                      }`}
                    />
                  </button>
                </li>
              ))}
            </ol>
            <p className="text-sm text-paper/80" aria-live="polite">
              Page {index + 1} of {count}
            </p>
          </div>
          <Button variant="secondary" onClick={() => go(1)} disabled={index === count - 1} aria-label="Next page">
            <span className="hidden sm:inline">Next page</span>
            <span aria-hidden>→</span>
          </Button>
        </nav>
      </div>

      <StampPress
        open={!!pressing}
        stampArt={pressing?.stamp_art ?? ""}
        name={pressing?.name ?? ""}
        onDone={() => setQueue((q) => q.slice(1))}
      />
    </Scene>
  );
}

/** The closed passport. Turns open on its spine (transform only) to reveal the first spread. */
function Cover({
  opened,
  reduced,
  name,
  count,
  total,
}: {
  opened: boolean;
  reduced: boolean;
  name: string;
  count: number;
  total: number;
}) {
  const [gone, setGone] = useState(false);
  // The turn angle is a motion value so each face can switch on the angle itself. We cannot rely on
  // `backface-visibility`: this element also fades out (opacity < 1 flattens the 3D scene, which disables it),
  // and the cover's mirrored front used to show through mid-turn.
  const turn = useMotionValue(0);
  const frontOpacity = useTransform(turn, (v) => (v > -90 ? 1 : 0));
  const insideOpacity = useTransform(turn, (v) => (v > -90 ? 0 : 1));
  useEffect(() => {
    if (reduced) return;
    const controls = animate(turn, opened ? -172 : 0, { duration: 0.9, ease: ease.emphasized });
    return () => controls.stop();
  }, [opened, reduced, turn]);
  if (gone) return null;
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute right-0 top-0 z-20 h-[min(100%,34rem)] w-full md:h-full md:w-1/2"
      style={{ transformOrigin: "left center", transformStyle: "preserve-3d", rotateY: turn }}
      initial={{ opacity: 1 }}
      animate={{ opacity: opened ? 0 : 1 }}
      transition={reduced ? { duration: 0.2 } : { opacity: { delay: 0.6, duration: 0.3 } }}
      onAnimationComplete={() => opened && setGone(true)}
    >
      <motion.div className="absolute inset-0" style={{ backfaceVisibility: "hidden", opacity: frontOpacity }}>
        <CoverFace name={name} count={count} total={total} />
      </motion.div>
      <motion.div
        className="absolute inset-0 rounded-l-[22px] border-r border-ink/20"
        style={{
          backfaceVisibility: "hidden",
          transform: "rotateY(180deg)",
          opacity: insideOpacity,
          ...paperStyle,
          backgroundColor: "var(--color-paper-deep)",
        }}
      >
        <Emblem className="absolute bottom-8 right-8 w-24 opacity-30" />
      </motion.div>
    </motion.div>
  );
}
