/** WCAG 2.x relative luminance and contrast ratio, computed from hex so the page can never drift from the tokens. */
function channel(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string): number {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? [...h].map((c) => c + c).join("") : h, 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

export function contrast(fg: string, bg: string): number {
  const a = luminance(fg);
  const b = luminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export const AA_TEXT = 4.5;
export const AA_LARGE = 3;

/** Token palette mirrored from styles.css (@theme). Hex values here are display copies; keep them in step. */
export const COLORS = [
  { token: "ink", hex: "#25163a", role: "Text, outlines, the dark ink of the print" },
  { token: "ink-soft", hex: "#4a3a63", role: "Secondary text" },
  { token: "paper", hex: "#efe9f6", role: "Page and card surface" },
  { token: "paper-deep", hex: "#e1d7ee", role: "Pressed and hover surface" },
  { token: "primary", hex: "#f2527d", role: "Main action, stamps" },
  { token: "primary-deep", hex: "#c93560", role: "Hover for primary" },
  { token: "sun", hex: "#f7b32b", role: "Highlights, counts, confetti" },
  { token: "water", hex: "#1f8a8a", role: "Water, calm accents" },
  { token: "crab", hex: "#ff8a5b", role: "Mabel's claws, warm accent" },
  { token: "night", hex: "#170d28", role: "Globe night, top bar" },
] as const;

export const ZONES = [
  { token: "zone-harbor", hex: "#35b0a5", name: "Inner Harbor" },
  { token: "zone-fells", hex: "#ff8a5b", name: "Fells Point" },
  { token: "zone-federal", hex: "#8b6fd8", name: "Federal Hill" },
  { token: "zone-vernon", hex: "#e9a83a", name: "Mount Vernon" },
  { token: "zone-locust", hex: "#4f86e0", name: "Locust Point" },
  { token: "zone-charles", hex: "#e46c9e", name: "Charles Village" },
] as const;

/** Text and background pairs actually used by components. */
export const PAIRS: { label: string; fg: string; bg: string; use: string }[] = [
  { label: "ink on paper", fg: "#25163a", bg: "#efe9f6", use: "Body text on cards and pages" },
  { label: "ink-soft on paper", fg: "#4a3a63", bg: "#efe9f6", use: "Secondary text" },
  { label: "ink on paper-deep", fg: "#25163a", bg: "#e1d7ee", use: "Secondary button hover" },
  { label: "paper on night", fg: "#efe9f6", bg: "#170d28", use: "Top bar, globe screens" },
  { label: "paper on ink", fg: "#efe9f6", bg: "#25163a", use: "Ink chip, toast" },
  { label: "ink on sun", fg: "#25163a", bg: "#f7b32b", use: "Sun chip, stamp count" },
  { label: "ink on crab", fg: "#25163a", bg: "#ff8a5b", use: "Crab-colored panels" },
  { label: "white on water", fg: "#ffffff", bg: "#1f8a8a", use: "Water chip" },
  { label: "white on primary-deep", fg: "#ffffff", bg: "#c93560", use: "Primary button hover" },
  { label: "white on primary", fg: "#ffffff", bg: "#f2527d", use: "Primary button" },
  { label: "ink on primary", fg: "#25163a", bg: "#f2527d", use: "Alternative for primary button text" },
];
