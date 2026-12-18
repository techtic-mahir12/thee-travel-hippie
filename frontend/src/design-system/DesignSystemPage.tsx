import { Scene } from "../components/Scene";
import { GuideCharacter } from "../guide";
import { ComponentSection } from "./Components";
import { ColorSection, ShapeSection, TypeSection } from "./Foundations";
import { GuideSection, MotionSection } from "./MotionGuide";

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .15 0 0 0 0 .09 0 0 0 0 .23 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E\")";

const INDEX = [
  ["colour", "Colour"],
  ["type", "Type"],
  ["shape", "Space and shape"],
  ["components", "Components"],
  ["motion", "Motion"],
  ["guide", "Mabel"],
] as const;

/** Route /design-system: the shared reference for design, development and motion. Rendered from real tokens. */
export default function DesignSystemPage() {
  return (
    <Scene className="bg-paper text-ink" label="Design system">
      <div aria-hidden className="pointer-events-none absolute inset-0 z-0 opacity-[0.07]" style={{ backgroundImage: GRAIN }} />
      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-40 pt-24 sm:px-8">
        <header className="grid items-center gap-6 pb-10 sm:grid-cols-[1fr_auto]">
          <div className="min-w-0">
            <p className="mb-3 inline-block -rotate-2 rounded-chip bg-sun px-3 py-1 font-display text-sm font-bold shadow-paper">
              Thee Travel Hippie, proof of concept
            </p>
            <h1 className="text-hero font-extrabold">Design system</h1>
            <p className="mt-4 max-w-xl text-lg text-ink-soft">
              One sheet for the designer, the developer and the motion designer. A riso-printed zine meets a sunset
              globe: two inks, lilac paper, hard little shadows. Nothing here is a screenshot.
            </p>
            <nav aria-label="Sections" className="mt-6">
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {INDEX.map(([id, label], i) => (
                  <li key={id}>
                    <a
                      href={`#${id}`}
                      className="inline-flex min-h-11 items-center gap-2 rounded-pill border-2 border-ink bg-white/70 px-4 font-display font-semibold shadow-paper transition-transform duration-[var(--dur-quick)] hover:-translate-y-0.5"
                    >
                      <span className="text-ink-soft">{String(i + 1).padStart(2, "0")}</span>
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <div className="mx-auto w-40 sm:w-56" aria-hidden>
            <GuideCharacter state="greet" />
          </div>
        </header>

        <ColorSection />
        <TypeSection />
        <ShapeSection />
        <ComponentSection />
        <MotionSection />
        <GuideSection />
      </div>
    </Scene>
  );
}
