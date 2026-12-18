import { useUI } from "../state/store";
import { AA_LARGE, AA_TEXT, COLORS, PAIRS, ZONES, contrast } from "./contrast";
import { Section, Specimen, Token } from "./ds-ui";

function readable(hex: string): string {
  return contrast("#25163a", hex) >= contrast("#ffffff", hex) ? "#25163a" : "#ffffff";
}

function Swatch({ token, hex, role }: { token: string; hex: string; role: string }) {
  const toast = useUI((s) => s.toast);
  const copy = () => {
    void navigator.clipboard?.writeText(hex).catch(() => undefined);
    toast(`Copied ${hex}`, "info");
  };
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy ${hex}, ${token}`}
      className="group flex w-full min-w-0 flex-col overflow-hidden rounded-card border-2 border-ink bg-white/70 text-left shadow-paper transition-transform duration-[var(--dur-quick)] hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
    >
      <span
        className="flex h-24 flex-col justify-between px-3 py-2"
        style={{ background: hex, color: readable(hex) }}
      >
        <span className="font-display text-2xl font-extrabold leading-none">Aa</span>
        <span className="font-mono text-sm font-semibold">{hex}</span>
      </span>
      <span className="p-3">
        <span className="block font-display font-bold">{token}</span>
        <span className="block text-sm text-ink-soft">{role}</span>
      </span>
    </button>
  );
}

function Verdict({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-chip px-2 py-0.5 text-sm font-semibold ${ok ? "bg-water text-white" : "bg-ink text-paper"}`}
    >
      <span aria-hidden>{ok ? "✓" : "✕"}</span>
      {label} {ok ? "pass" : "fail"}
    </span>
  );
}

export function ColorSection() {
  return (
    <Section
      id="colour"
      n="01"
      title="Colour"
      intro="Two inks and a few spot colours, printed on lilac paper. Tap a swatch to copy its hex. Ratios below are computed from these exact values."
    >
      <ul className="grid list-none grid-cols-2 gap-4 p-0 sm:grid-cols-3 lg:grid-cols-5">
        {COLORS.map((c) => (
          <li key={c.token} className="flex">
            <Swatch {...c} />
          </li>
        ))}
      </ul>

      <h3 className="mb-3 mt-10 text-lg font-bold">Neighborhood zones</h3>
      <ul className="grid list-none grid-cols-2 gap-4 p-0 sm:grid-cols-3 lg:grid-cols-6">
        {ZONES.map((z) => (
          <li key={z.token} className="flex">
            <Swatch token={z.token} hex={z.hex} role={z.name} />
          </li>
        ))}
      </ul>

      <h3 className="mb-1 mt-10 text-lg font-bold">Contrast check</h3>
      <p className="mb-4 max-w-prose text-ink-soft">
        WCAG AA wants {AA_TEXT}:1 for normal text and {AA_LARGE}:1 for large text (about 24px, or 19px bold) and
        interface shapes. Failing pairs are listed on purpose so nobody uses them for small text.
      </p>
      <ul className="grid list-none gap-3 p-0 md:grid-cols-2">
        {PAIRS.map((p) => {
          const r = contrast(p.fg, p.bg);
          return (
            <li key={p.label} className="flex items-center gap-3 rounded-card border-2 border-ink bg-white/70 p-3">
              <span
                className="grid size-14 shrink-0 place-items-center rounded-chip border-2 border-ink font-display text-xl font-extrabold"
                style={{ color: p.fg, background: p.bg }}
                aria-hidden
              >
                Aa
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-display font-bold">{p.label}</span>
                  <span className="font-mono text-sm">{r.toFixed(2)}:1</span>
                </span>
                <span className="block text-sm text-ink-soft">{p.use}</span>
                <span className="mt-1.5 flex flex-wrap gap-1.5">
                  <Verdict ok={r >= AA_TEXT} label="AA text" />
                  <Verdict ok={r >= AA_LARGE} label="AA large" />
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

const SCALE = [
  { token: "text-hero", px: "40 to 64", sample: "Find your Baltimore", cls: "text-hero font-extrabold", fam: "display" },
  { token: "text-2xl", px: "40", sample: "Collect a stamp", cls: "text-2xl font-extrabold", fam: "display" },
  { token: "text-xl", px: "28", sample: "Fells Point at dusk", cls: "text-xl font-bold", fam: "display" },
  { token: "text-lg", px: "20", sample: "Two of three stamps found", cls: "text-lg font-semibold", fam: "display" },
  { token: "text-base", px: "16", sample: "Walk down to the water and look for the red awning.", cls: "text-base", fam: "body" },
  { token: "text-sm", px: "14", sample: "Open Tuesday to Sunday, closes at 6", cls: "text-sm", fam: "body" },
  { token: "text-xs", px: "12", sample: "Photo by a local guide", cls: "text-xs", fam: "body" },
] as const;

export function TypeSection() {
  return (
    <Section
      id="type"
      n="02"
      title="Type"
      intro="Bricolage Grotesque has the hand-cut character for headings and numbers. Hanken Grotesk stays quiet and readable for everything you read at length."
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Specimen title="Bricolage Grotesque" note="Display. Weights 600 to 800 for headings.">
          <p className="font-display text-[clamp(2.75rem,12vw,5rem)] font-extrabold leading-none">Aa Gg</p>
          <p className="mt-3 break-words font-display text-lg font-semibold">
            ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789
          </p>
        </Specimen>
        <Specimen title="Hanken Grotesk" note="Body. Weights 400 to 600.">
          <p className="text-[clamp(2.75rem,12vw,5rem)] font-medium leading-none">Aa Gg</p>
          <p className="mt-3 break-words text-lg">ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789</p>
        </Specimen>
      </div>
      <ul className="mt-6 list-none divide-y-2 divide-dashed divide-ink/20 rounded-card border-2 border-ink bg-white/70 p-0">
        {SCALE.map((s) => (
          <li key={s.token} className="grid gap-1 px-4 py-4 sm:grid-cols-[11rem_1fr] sm:items-baseline sm:gap-6">
            <span className="text-sm text-ink-soft">
              <Token>{s.token}</Token> <span className="ml-1">{s.px}px</span>
            </span>
            <span className={`min-w-0 break-words ${s.cls} ${s.fam === "display" ? "font-display" : "font-body"}`}>{s.sample}</span>
          </li>
        ))}
      </ul>
    </Section>
  );
}

const SPACING = [
  { n: 1, px: 4 },
  { n: 2, px: 8 },
  { n: 3, px: 12 },
  { n: 4, px: 16 },
  { n: 6, px: 24 },
  { n: 8, px: 32 },
  { n: 12, px: 48 },
  { n: 16, px: 64 },
];

export function ShapeSection() {
  return (
    <Section
      id="shape"
      n="03"
      title="Space, radius and shadow"
      intro="Spacing is a 4px base. Radii vary by role on purpose: pills act, cards hold, sheets slide up, chips label. Shadows are hard offsets in tinted ink, like a misregistered print."
    >
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Specimen title="Spacing scale" note="Tailwind steps, 1 unit = 4px. Use these and nothing in between.">
          <ul className="m-0 grid list-none gap-2 p-0">
            {SPACING.map((s) => (
              <li key={s.n} className="grid grid-cols-[5.5rem_1fr] items-center gap-3">
                <span className="text-sm">
                  <Token>{s.n}</Token> {s.px}px
                </span>
                <span className="block h-4 rounded-sm bg-primary" style={{ width: s.px * 2 }} />
              </li>
            ))}
          </ul>
        </Specimen>

        <Specimen title="Radius" note="One per role.">
          <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0">
            {[
              { t: "radius-pill", v: "999px", use: "Buttons", r: "999px" },
              { t: "radius-card", v: "18px", use: "Cards, bubbles", r: "18px" },
              { t: "radius-sheet", v: "28px", use: "Sheets, big panels", r: "28px" },
              { t: "radius-chip", v: "10px", use: "Chips, labels", r: "10px" },
            ].map((r) => (
              <li key={r.t} className="flex flex-col gap-2">
                <span className="grid h-20 place-items-center border-2 border-ink bg-sun text-sm font-semibold" style={{ borderRadius: r.r }}>
                  {r.v}
                </span>
                <span className="text-sm">
                  <Token>{r.t}</Token>
                  <span className="block text-ink-soft">{r.use}</span>
                </span>
              </li>
            ))}
          </ul>
        </Specimen>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {[
          { t: "shadow-paper", cls: "shadow-paper", use: "Resting cards and buttons" },
          { t: "shadow-lift", cls: "shadow-lift", use: "Picked up, hovered" },
          { t: "shadow-sheet", cls: "shadow-sheet", use: "Bottom sheets (casts upward)" },
        ].map((s) => (
          <div key={s.t} className="flex flex-col gap-3">
            <div className={`h-24 rounded-card border-2 border-ink bg-paper ${s.cls}`} />
            <span className="text-sm">
              <Token>{s.t}</Token>
              <span className="block text-ink-soft">{s.use}</span>
            </span>
          </div>
        ))}
      </div>
    </Section>
  );
}
