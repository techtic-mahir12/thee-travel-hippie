import { useEffect, useRef, useState, type RefObject } from "react";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Bounding box of an absolute M/C/Z path (control points included, close enough for framing). */
export function pathBox(d: string): Box {
  const nums = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  const xs: number[] = [];
  const ys: number[] = [];
  nums.forEach((n, i) => (i % 2 === 0 ? xs : ys).push(n));
  if (!xs.length || !ys.length) return { x: 0, y: 0, w: 1000, h: 800 };
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

export function unionBox(a: Box, points: { x: number; y: number }[]): Box {
  let minX = a.x;
  let minY = a.y;
  let maxX = a.x + a.w;
  let maxY = a.y + a.h;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

export function padBox(b: Box, fx: number, fy = fx): Box {
  const px = b.w * fx;
  const py = b.h * fy;
  return { x: b.x - px, y: b.y - py, w: b.w + px * 2, h: b.h + py * 2 };
}

export const boxCenter = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
export const boxAttr = (b: Box) => `${b.x} ${b.y} ${b.w} ${b.h}`;

/** The zone colour token from the API (`zone-fells`) as a CSS colour. */
// Tailwind v4 drops theme variables nothing references, so each zone token carries its token hex as a fallback.
const ZONE_FALLBACK: Record<string, string> = {
  "zone-harbor": "#35b0a5",
  "zone-fells": "#ff8a5b",
  "zone-federal": "#8b6fd8",
  "zone-vernon": "#e9a83a",
  "zone-locust": "#4f86e0",
  "zone-charles": "#e46c9e",
};
export const zoneColor = (token: string) => `var(--color-${token}, ${ZONE_FALLBACK[token] ?? "#35b0a5"})`;

/** Cut a long name at a word boundary for a map label. */
export function shortName(name: string, max = 24): string {
  if (name.length <= max) return name;
  let cut = name.slice(0, max - 1);
  const sp = cut.lastIndexOf(" ");
  if (sp > 10) cut = cut.slice(0, sp);
  // Never end on a dangling small word ("Historic Ships in...").
  cut = cut.replace(/(\s+(in|of|the|and|at|on|for|to|a))+$/i, "");
  return `${cut.replace(/[\s–-]+$/, "")}…`;
}

export interface FitScale {
  /** Rendered pixels per SVG user unit (the SVG uses "meet" scaling). */
  ppu: number;
  cw: number;
  ch: number;
}

/** Measures the element and returns pixels-per-unit for a viewBox, so labels and pins can be sized in pixels. */
export function useFitScale(ref: RefObject<HTMLElement | null>, vb: Box): FitScale {
  const [size, setSize] = useState({ cw: 0, ch: 0 });
  const raf = useRef(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize({ cw: el.clientWidth, ch: el.clientHeight });
    read();
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(read);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf.current);
    };
  }, [ref]);
  const ppu = size.cw && size.ch ? Math.min(size.cw / vb.w, size.ch / vb.h) : 0.6;
  return { ppu, cw: size.cw, ch: size.ch };
}
