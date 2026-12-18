/**
 * Motion tokens (JS mirror of the --dur-* / --ease-* CSS variables in styles.css).
 * The motion designer edits THIS file; every animation reads from it. Each token has a reduced variant.
 */
export const duration = {
  instant: 0.09,
  quick: 0.18,
  base: 0.32,
  scene: 0.7,
  fly: 1.5,
} as const;

type Bezier = [number, number, number, number];

export const ease: { standard: Bezier; emphasized: Bezier } = {
  standard: [0.2, 0, 0, 1],
  emphasized: [0.05, 0.7, 0.1, 1],
};

export const spring = {
  /** Stamp press: quick drop, a little squash and settle. */
  stamp: { type: "spring", stiffness: 520, damping: 22, mass: 0.9 },
  /** Pins dropping in. */
  pin: { type: "spring", stiffness: 380, damping: 20 },
  /** Bottom sheets and panels. */
  sheet: { type: "spring", stiffness: 300, damping: 34 },
} as const;

/** Stagger between siblings in one orchestrated entrance (e.g. neighborhood pins). */
export const stagger = 0.09;

/** Every transition collapses to this when the OS asks for reduced motion (spec: fall back to a fade). */
export const reducedTransition = { duration: duration.quick, ease: ease.standard } as const;

/** Idle time before the guide falls asleep (config value; spec says 60 s). */
export const GUIDE_SLEEP_MS = 60_000;
