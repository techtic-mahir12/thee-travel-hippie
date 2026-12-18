import { Link, useParams } from "react-router-dom";

import { buttonClass, Button } from "../../components/Button";
import { Chip } from "../../components/Chip";
import { LocationArt } from "../../components/LocationArt";
import { Scene } from "../../components/Scene";
import { SpeechBubble } from "../../components/SpeechBubble";
import { StampPress } from "../../components/StampPress";
import { useGuideLine, useLocation } from "../../hooks/data";
import { useCollectStamp } from "../../hooks/useCollectStamp";
import { usePassportStore } from "../../state/passportStore";
import { useUI } from "../../state/store";
import type { Location } from "../../types";

const CATEGORY_TONE: Record<string, "sun" | "water" | "ink" | "paper"> = {
  Market: "sun",
  Park: "water",
  Waterfront: "water",
  History: "ink",
  Museum: "ink",
};

const grain =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 .15 0 0 0 0 .09 0 0 0 0 .23 0 0 0 .07 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E\")";

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
}

function Mark() {
  // A small hand-cut star used as the highlight bullet.
  return (
    <svg viewBox="0 0 20 20" className="mt-1 size-5 shrink-0" aria-hidden="true">
      <path d="M10 1.5l2.3 5.6 6 .5-4.6 3.9 1.4 5.9L10 14.2l-5.1 3.2 1.4-5.9L1.7 7.6l6-.5z" fill="var(--color-sun)" stroke="var(--color-ink)" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

function Content({ loc }: { loc: Location }) {
  const { collect, busy } = useCollectStamp();
  const stamp = usePassportStore((st) => st.stamps[loc.slug]);
  const collected = !!stamp;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc.address)}`;
  const hoursHasNote = /check hours/i.test(loc.hours_text);

  // The tip itself is in the panel's speech bubble; the guide adds the category line from guide_lines
  // instead of repeating it.
  useGuideLine("location", loc.category, { text: "Have a look, then collect your stamp!", state: "point-left" });

  return (
    <div className="px-5 pb-48 pt-7 sm:px-8 lg:pb-32 lg:pt-28">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Chip tone={CATEGORY_TONE[loc.category] ?? "paper"}>{loc.category}</Chip>
        {loc.source === "placeholder" && (
          <span className="rounded-chip border border-ink/30 px-2 py-0.5 text-sm text-ink-soft">Sample content</span>
        )}
      </div>

      <h1 className="mt-3 text-balance break-words text-[clamp(1.75rem,6.4vw,2.5rem)] font-bold [overflow-wrap:anywhere]">
        {loc.name}
      </h1>

      <Link
        to={`/n/${loc.neighborhood.slug}`}
        className="mt-3 inline-flex min-h-11 items-center gap-2 font-display text-base font-semibold underline decoration-2 underline-offset-4"
      >
        <span
          aria-hidden="true"
          className="size-3.5 rounded-full border-2 border-ink"
          style={{ background: `var(--color-${loc.neighborhood.color_token}, var(--color-sun))` }}
        />
        {loc.neighborhood.name}
      </Link>

      <div className="mt-4">
        {collected ? (
          <div className="flex items-center gap-3 rounded-card border-2 border-dashed border-ink/40 px-4 py-3">
            <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-water text-white">
              <svg viewBox="0 0 20 20" className="size-5"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
            <div className="min-w-0">
              <p className="font-display text-lg font-semibold">Collected</p>
              <p className="text-base text-ink-soft">Collected on {formatDate(stamp!.collected_at)}</p>
            </div>
          </div>
        ) : (
          <Button size="lg" className="w-full sm:w-auto" onClick={() => collect(loc)} disabled={busy}>
            Collect stamp
          </Button>
        )}
      </div>

      <div className="mt-7">
        <SpeechBubble tail="bottom" className="!max-w-none">
          <p className="font-display text-lg font-semibold">Mabel&rsquo;s tip</p>
          <p className="mt-1">{loc.guide_tip}</p>
        </SpeechBubble>
      </div>

      <p className="mt-8 max-w-prose text-lg leading-relaxed">{loc.description}</p>

      <h2 className="mt-8 text-lg font-semibold">What to look for</h2>
      <ul className="mt-3 space-y-3">
        {loc.highlights.map((h) => (
          <li key={h} className="flex gap-3 text-base">
            <Mark />
            <span>{h}</span>
          </li>
        ))}
      </ul>

      <h2 className="mt-9 text-lg font-semibold">Plan your visit</h2>
      <dl className="mt-3 space-y-4">
        <div>
          <dt className="text-sm font-semibold text-ink-soft">Address</dt>
          <dd className="mt-0.5 text-base">{loc.address}</dd>
        </div>
        <div>
          <dt className="text-sm font-semibold text-ink-soft">Hours</dt>
          <dd className="mt-0.5 text-base">
            {loc.hours_text}
            {!hoursHasNote && <span className="block text-ink-soft">Check hours before you go</span>}
          </dd>
        </div>
      </dl>
      <div className="mt-4 flex flex-wrap gap-3">
        <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "md")}>
          Open in Maps
        </a>
        {loc.website_url && (
          <a href={loc.website_url} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "md")}>
            Official site
          </a>
        )}
      </div>

      {loc.nearby.length > 0 && (
        <>
          <h2 className="mt-9 text-lg font-semibold">Nearby</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {loc.nearby.slice(0, 2).map((n) => (
              <li key={n.id}>
                <Link
                  to={`/l/${n.slug}`}
                  className="flex min-h-14 flex-col justify-center rounded-card border-2 border-ink px-4 py-2 transition-transform hover:-translate-y-0.5 hover:shadow-paper"
                >
                  <span className="font-display text-base font-semibold [overflow-wrap:anywhere]">{n.name}</span>
                  <span className="text-sm text-ink-soft">{n.category}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export default function LocationScene() {
  const { slug = "" } = useParams();
  const q = useLocation(slug);
  const celebration = useUI((s) => s.celebration);
  const setCelebration = useUI((s) => s.setCelebration);
  const loc = q.data;

  return (
    <Scene className="bg-night text-ink" label={loc ? undefined : "Location"}>
      {loc ? (
        <div>
          <div className="relative h-[40dvh] min-h-64 lg:fixed lg:inset-y-0 lg:left-0 lg:h-auto lg:w-[calc(100%-34rem)]">
            <LocationArt src={loc.hero_image} category={loc.category} className="size-full" />
            <div aria-hidden="true" className="absolute inset-x-0 top-0 h-28 bg-night/55" />
          </div>
          <div
            className="relative -mt-8 rounded-t-sheet bg-paper shadow-sheet lg:ml-auto lg:mt-0 lg:min-h-[100dvh] lg:w-[34rem] lg:rounded-none"
            style={{ backgroundImage: grain }}
          >
            <Content loc={loc} />
          </div>
        </div>
      ) : q.isError ? (
        <div className="mx-auto grid min-h-[100dvh] max-w-md place-content-center gap-4 px-6 text-center text-paper">
          <h1 className="text-xl font-semibold">We can&rsquo;t find that place</h1>
          <p>It may have moved, or the link is off. Head back to the map and pick another spot.</p>
          <Link to="/city/baltimore" className={buttonClass("primary", "lg", "mx-auto")}>
            Back to Baltimore
          </Link>
        </div>
      ) : (
        <div className="grid min-h-[100dvh] place-items-center" role="status">
          <span className="sr-only">Loading place</span>
          <span aria-hidden="true" className="size-10 animate-pulse rounded-full bg-crab" />
        </div>
      )}
      {celebration && (
        <StampPress open stampArt={celebration.stampArt} name={celebration.name} onDone={() => setCelebration(null)} />
      )}
    </Scene>
  );
}
