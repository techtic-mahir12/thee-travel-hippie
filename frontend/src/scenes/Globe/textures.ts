import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from "three";

import { CONTINENTS } from "./geo";

function token(name: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d") as CanvasRenderingContext2D];
}

function tracePolys(ctx: CanvasRenderingContext2D, w: number, h: number, dx = 0, dy = 0) {
  ctx.beginPath();
  for (const poly of CONTINENTS) {
    poly.forEach(([lng, lat], i) => {
      const x = ((lng + 180) / 360) * w + dx;
      const y = ((90 - lat) / 180) * h + dy;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
  }
}

/**
 * Riso-style earth: teal ocean with a halftone dot pass, pink land plate printed slightly off-register under a
 * marigold plate, hairline graticule, then paper grain. Generated at runtime so no image has to ship.
 */
export function makeEarthTexture(width: number): CanvasTexture {
  const w = width;
  const h = width / 2;
  const [c, ctx] = canvas(w, h);
  const rand = seeded(11);
  const water = token("--color-water", "#1f8a8a");
  const pink = token("--color-primary", "#f2527d");
  const sun = token("--color-sun", "#f7b32b");
  const ink = token("--color-ink", "#25163a");
  const paper = token("--color-paper", "#efe9f6");

  ctx.fillStyle = water;
  ctx.fillRect(0, 0, w, h);

  // Halftone dots in the ocean (second teal pass).
  ctx.fillStyle = "rgba(239,233,246,0.10)";
  const step = w / 190;
  for (let y = step / 2, row = 0; y < h; y += step * 0.866, row++) {
    for (let x = (row % 2) * (step / 2); x < w; x += step) {
      ctx.beginPath();
      ctx.arc(x, y, step * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Graticule.
  ctx.strokeStyle = "rgba(239,233,246,0.16)";
  ctx.lineWidth = Math.max(1, w / 1400);
  for (let lng = -180; lng <= 180; lng += 30) {
    const x = ((lng + 180) / 360) * w;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = ((90 - lat) / 180) * h;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Land: pink plate off-register, marigold plate on top.
  const off = w / 260;
  ctx.fillStyle = pink;
  tracePolys(ctx, w, h, off, off * 0.8);
  ctx.fill();
  ctx.fillStyle = sun;
  tracePolys(ctx, w, h);
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = Math.max(1.2, w / 1100);
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Stipple on the land: clip to land, scatter ink specks.
  ctx.save();
  tracePolys(ctx, w, h);
  ctx.clip();
  ctx.fillStyle = "rgba(37,22,58,0.22)";
  for (let i = 0; i < w * 5; i++) {
    ctx.fillRect(rand() * w, rand() * h, 1.4, 1.4);
  }
  ctx.fillStyle = "rgba(242,82,125,0.32)";
  for (let i = 0; i < w * 2; i++) {
    ctx.fillRect(rand() * w, rand() * h, 2, 2);
  }
  ctx.restore();

  // Paper grain: a small noise tile repeated over everything.
  const [g, gctx] = canvas(256, 256);
  const img = gctx.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const dark = rand() > 0.5;
    const v = dark ? 20 : 255;
    img.data[i] = v;
    img.data[i + 1] = dark ? 10 : 250;
    img.data[i + 2] = dark ? 35 : 255;
    img.data[i + 3] = rand() * (dark ? 34 : 26);
  }
  gctx.putImageData(img, 0, 0);
  ctx.fillStyle = ctx.createPattern(g, "repeat") as CanvasPattern;
  ctx.fillRect(0, 0, w, h);
  void paper;

  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  return tex;
}

/** Soft white puffs on a transparent background, wrapped horizontally so the seam is invisible. */
export function makeCloudTexture(width: number): CanvasTexture {
  const w = width;
  const h = width / 2;
  const [c, ctx] = canvas(w, h);
  const rand = seeded(29);
  ctx.fillStyle = "rgba(239,233,246,0.9)";
  const puffs = 46;
  for (let i = 0; i < puffs; i++) {
    const cx = rand() * w;
    // Keep clouds away from the poles, where the texture is pinched.
    const cy = h * (0.15 + rand() * 0.7);
    const len = (0.03 + rand() * 0.06) * w;
    const n = 4 + Math.floor(rand() * 4);
    for (let k = 0; k < n; k++) {
      const px = cx + (k - n / 2) * len * 0.35;
      const py = cy + (rand() - 0.5) * len * 0.12;
      const rr = len * (0.18 + rand() * 0.16);
      for (const wrap of [-w, 0, w]) {
        ctx.beginPath();
        ctx.ellipse(px + wrap, py, rr * 1.6, rr, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  return tex;
}
