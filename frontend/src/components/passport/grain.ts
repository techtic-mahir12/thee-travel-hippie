/** Paper grain: a tiny SVG noise tile used as a background image over solid paper colour (riso feel). */
const svg =
  "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'>" +
  "<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/>" +
  "<feColorMatrix values='0 0 0 0 0.145  0 0 0 0 0.086  0 0 0 0 0.227  0 0 0 0.09 0'/></filter>" +
  "<rect width='100%' height='100%' filter='url(%23n)'/></svg>";

export const GRAIN = `url("data:image/svg+xml;utf8,${svg}")`;

export const paperStyle = { backgroundColor: "var(--color-paper)", backgroundImage: GRAIN } as const;
