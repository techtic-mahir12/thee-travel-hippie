import { useId, useState } from "react";

import { Button, buttonClass } from "../components/Button";
import { Chip } from "../components/Chip";
import { ProgressBar } from "../components/ProgressBar";
import { Sheet } from "../components/Sheet";
import { SpeechBubble } from "../components/SpeechBubble";
import { useUI } from "../state/store";
import { Section, Specimen, Token } from "./ds-ui";

/** Round ink stamp drawn in SVG: ring, name on a curve, a marigold star. `locked` shows the empty slot. */
function StampArt({ name, color, locked = false, rotate = -8 }: { name: string; color: string; locked?: boolean; rotate?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg viewBox="0 0 120 120" role="img" aria-label={locked ? `Empty stamp slot for ${name}` : `Stamp: ${name}`} className="size-full" style={{ transform: `rotate(${rotate}deg)` }}>
      <defs>
        <path id={`arc-${id}`} d="M 60 60 m -40 0 a 40 40 0 1 1 80 0 a 40 40 0 1 1 -80 0" />
      </defs>
      {locked ? (
        <circle cx="60" cy="60" r="50" fill="none" stroke="var(--color-ink)" strokeOpacity="0.35" strokeWidth="3" strokeDasharray="4 7" strokeLinecap="round" />
      ) : (
        <g>
          <circle cx="62" cy="62" r="50" fill="none" stroke="var(--color-primary)" strokeOpacity="0.55" strokeWidth="5" />
          <circle cx="60" cy="60" r="50" fill="none" stroke={color} strokeWidth="5" />
          <circle cx="60" cy="60" r="41" fill="none" stroke={color} strokeWidth="1.8" />
          <text fontFamily="var(--font-display)" fontWeight="800" fontSize="11.5" fill={color} letterSpacing="0.5">
            <textPath href={`#arc-${id}`} startOffset="2%">
              {name} · Baltimore ·
            </textPath>
          </text>
          <path d="M60 36l6.6 14.4 15.7 1.8-11.7 10.7 3.2 15.5L60 70.5 46.2 78.4l3.2-15.5-11.7-10.7 15.7-1.8Z" fill="var(--color-sun)" stroke={color} strokeWidth="2.4" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
}

function TeaserCard() {
  return (
    <article className="relative overflow-hidden rounded-card border-2 border-ink bg-paper shadow-paper">
      <span aria-hidden className="absolute inset-y-0 left-0 w-3 bg-zone-fells" />
      <div className="py-4 pl-7 pr-4">
        <div className="mb-2 flex items-center gap-2">
          <Chip tone="sun">Harbor walk</Chip>
          <span className="text-sm text-ink-soft">12 min from the water taxi</span>
        </div>
        <h3 className="text-xl font-bold">Fells Point</h3>
        <p className="mb-3 mt-1 text-ink-soft">Cobblestones, tiny pubs and the best view of the harbor lights.</p>
        <ProgressBar value={2} max={3} label="Fells Point stamps" color="var(--color-zone-fells)" />
        <p className="mb-3 mt-1.5 text-sm">2 of 3 stamps</p>
        <Button size="md">Explore</Button>
      </div>
    </article>
  );
}

function LocationHero() {
  return (
    <div className="relative overflow-hidden rounded-card border-2 border-ink bg-night text-paper">
      <svg viewBox="0 0 400 190" className="block h-44 w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <rect width="400" height="190" fill="var(--color-night)" />
        <circle cx="290" cy="100" r="46" fill="var(--color-sun)" />
        <circle cx="296" cy="104" r="46" fill="var(--color-primary)" opacity="0.55" />
        <path d="M0 120 Q50 108 100 120 T200 120 T300 120 T400 120 V190 H0Z" fill="var(--color-water)" />
        <path d="M0 140 Q60 128 120 140 T240 140 T360 140 T480 140 V190 H0Z" fill="var(--color-ink)" opacity="0.5" />
        <path d="M60 120 V82 h22 V120 M92 120 V70 h18 V120 M120 120 V90 h26 V120" fill="var(--color-ink)" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-night/85 p-4">
        <div className="min-w-0">
          <h3 className="text-xl font-bold">Broadway Market</h3>
          <p className="text-sm text-paper/85">Fells Point</p>
        </div>
        <span className="shrink-0 whitespace-nowrap"><Chip tone="sun">Open now</Chip></span>
      </div>
    </div>
  );
}

function PassportSample() {
  const stamps = [
    { name: "Market", color: "var(--color-zone-fells)", rotate: -9 },
    { name: "Harbor", color: "var(--color-zone-harbor)", rotate: 7 },
    { name: "Hill", color: "var(--color-zone-federal)", rotate: -4 },
    { name: "Locked", color: "", rotate: 0, locked: true },
    { name: "Locked", color: "", rotate: 0, locked: true },
    { name: "Locked", color: "", rotate: 0, locked: true },
  ];
  return (
    <div className="rounded-sheet border-2 border-ink bg-paper-deep p-4 shadow-paper">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-lg font-bold">Passport, page 1</h3>
        <Chip tone="ink">3 of 6</Chip>
      </div>
      <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0">
        {stamps.map((s, i) => (
          <li key={i} className="aspect-square rounded-chip bg-paper/70 p-1">
            <StampArt name={s.name} color={s.color} locked={s.locked} rotate={s.rotate} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ComponentSection() {
  const toast = useUI((s) => s.toast);
  const [sheet, setSheet] = useState(false);
  return (
    <Section
      id="components"
      n="04"
      title="Components"
      intro="Everything below is the real component, not a picture of it. Buttons are pills, cards are paper with a hard shadow, and the stamp is the hero."
    >
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Specimen title="Button" note="Variants by size. Minimum 44px tall. Press moves 2px into its shadow.">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button size="lg">Large primary</Button>
            <Button variant="secondary" size="lg">Large secondary</Button>
            <Button disabled>Disabled</Button>
            <a href="#components" className={buttonClass("secondary")}>Link as button</a>
          </div>
          <div className="mt-4 rounded-card bg-night p-3 text-paper">
            <p className="mb-2 text-sm text-paper/80">Ghost, for dark scenes</p>
            <Button variant="ghost" className="ring-2 ring-paper/40">Ghost</Button>
          </div>
        </Specimen>

        <Specimen title="Chip" note="Labels and status. Sentence case.">
          <div className="flex flex-wrap gap-2">
            <Chip>Paper</Chip>
            <Chip tone="sun">Sun</Chip>
            <Chip tone="water">Water</Chip>
            <Chip tone="ink">Ink</Chip>
          </div>
          <h4 className="mb-2 mt-5 font-display font-bold">Progress bar</h4>
          <div className="grid gap-3">
            <div>
              <ProgressBar value={0} max={6} label="Empty example" />
              <p className="mt-1 text-sm text-ink-soft">0 of 6</p>
            </div>
            <div>
              <ProgressBar value={3} max={6} label="Half example" />
              <p className="mt-1 text-sm text-ink-soft">3 of 6</p>
            </div>
            <div>
              <ProgressBar value={6} max={6} label="Full example" color="var(--color-water)" />
              <p className="mt-1 text-sm text-ink-soft">6 of 6, in water teal when complete</p>
            </div>
          </div>
        </Specimen>

        <Specimen title="Teaser card" note="Neighborhood on the city map. Zone colour on the spine.">
          <TeaserCard />
        </Specimen>

        <Specimen title="Location hero" note="Simple version. Real photos replace the drawing.">
          <LocationHero />
        </Specimen>

        <Specimen title="Stamp" note="Ink ring, name on a curve, marigold star. Slightly off-register.">
          <div className="flex flex-wrap items-center gap-4">
            <div className="size-24 sm:size-28"><StampArt name="Broadway" color="var(--color-zone-fells)" /></div>
            <div className="size-24 sm:size-28"><StampArt name="Harbor" color="var(--color-zone-harbor)" rotate={10} /></div>
            <div className="size-24 sm:size-28"><StampArt name="Next" color="" locked /></div>
          </div>
        </Specimen>

        <Specimen title="Passport page" note="Collected stamps and empty slots.">
          <PassportSample />
        </Specimen>

        <Specimen title="Sheet" note="Bottom sheet on phones, centered card on larger screens. Esc and backdrop close it; focus returns.">
          <Button onClick={() => setSheet(true)}>Open demo sheet</Button>
          <Sheet open={sheet} label="Demo sheet" onClose={() => setSheet(false)}>
            <h3 className="text-xl font-bold">Savannah is coming soon</h3>
            <p className="mb-5 mt-2 text-ink-soft">We are still collecting the stories worth a stop. Baltimore is ready for you now.</p>
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => setSheet(false)}>Explore Baltimore</Button>
              <Button variant="secondary" onClick={() => setSheet(false)}>Back to the globe</Button>
            </div>
          </Sheet>
        </Specimen>

        <Specimen title="Toast" note="Short confirmation at the top of the screen. Polite live region.">
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => toast("Stamp collected", "success")}>Success</Button>
            <Button variant="secondary" onClick={() => toast("Saved for later", "info")}>Info</Button>
            <Button variant="secondary" onClick={() => toast("Could not reach the server", "error")}>Error</Button>
          </div>
        </Specimen>

        <Specimen title="Speech bubble" note="Mabel's voice. Tail points to whoever is talking." dark>
          <div className="grid gap-5 pl-3 text-ink">
            <SpeechBubble tail="left">Tail on the left, for Mabel at bottom-left.</SpeechBubble>
            <div className="flex justify-end pr-3">
              <SpeechBubble tail="right">Tail on the right.</SpeechBubble>
            </div>
            <div className="pb-3">
              <SpeechBubble tail="bottom">Tail underneath.</SpeechBubble>
            </div>
          </div>
        </Specimen>

        <Specimen title="Top bar" note="Fixed at the top of every screen (the back button is hidden on the home globe), and visible on this page.">
          <p className="text-ink-soft">
            Back button, breadcrumb and the passport button with the stamp count. It sits on night at 70% so maps and
            photos show through. Spec: <Token>TopBar.tsx</Token>. Scroll up to see it live.
          </p>
        </Specimen>
      </div>
    </Section>
  );
}
