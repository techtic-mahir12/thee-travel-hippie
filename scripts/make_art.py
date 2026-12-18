#!/usr/bin/env python3
"""Generate the original riso-style art for the POC (stdlib only).

Outputs (all under frontend/public):
  art/locations/<slug>.svg   1200x800 hero scene per location that has a hero_image in the seed
  art/stamps/<stamp_art>.svg 400x400 rubber stamp per location (including the planted late one)
  art/fallback-hero.svg      generic hero for missing images
  art/passport-cover.svg     600x800 passport cover emblem
  favicon.svg                crab-in-a-stamp mark

Look: a riso-printed zine. Flat ink layers with multiply blending, the colour plate printed a few pixels
off the ink plate (misregistration), halftone dots and a light paper grain.
Run: python scripts/make_art.py
"""

# ruff: noqa: E501  (long inline SVG literals)
from __future__ import annotations

import json
import math
from collections.abc import Callable
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SEED = ROOT / "data" / "seed"
PUBLIC = ROOT / "frontend" / "public"

INK, PAPER, PINK, SUN = "#25163a", "#efe9f6", "#f2527d", "#f7b32b"
TEAL, CRAB, NIGHT = "#1f8a8a", "#ff8a5b", "#170d28"
STAMP_SUN = "#e0970f"  # marigold darkened a touch so the ink reads on paper
ZONES = {
    "zone-harbor": "#35b0a5", "zone-fells": "#ff8a5b", "zone-federal": "#8b6fd8",
    "zone-vernon": "#e9a83a", "zone-locust": "#4f86e0", "zone-charles": "#e46c9e",
}
FONT = "'Bricolage Grotesque Variable', 'Arial Black', sans-serif"

Pt = tuple[float, float]


def num(v: float) -> str:
    return f"{v:.1f}".rstrip("0").rstrip(".")


def attrs(**kw: object) -> str:
    out = []
    for k, v in kw.items():
        if v is None:
            continue
        out.append(f'{k.replace("_", "-")}="{num(v) if isinstance(v, float) else v}"')
    return " ".join(out)


def el(tag: str, **kw: object) -> str:
    return f"<{tag} {attrs(**kw)}/>"


def pts(points: list[Pt]) -> str:
    return " ".join(f"{num(x)},{num(y)}" for x, y in points)


def star_pts(cx: float, cy: float, big: float, small: float, n: int = 5, rot: float = -90) -> list[Pt]:
    out: list[Pt] = []
    for i in range(n * 2):
        r = big if i % 2 == 0 else small
        a = math.radians(rot + i * 180 / n)
        out.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return out


def gear_pts(cx: float, cy: float, r: float, teeth: int = 10) -> list[Pt]:
    out: list[Pt] = []
    for i in range(teeth):
        a0 = 2 * math.pi * i / teeth
        step = 2 * math.pi / teeth
        for da, rr in ((0.0, r * 0.8), (0.18, r), (0.5, r), (0.68, r * 0.8)):
            a = a0 + da * step
            out.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return out


# --------------------------------------------------------------------------------------------------
# Scene builder: a colour plate (multiply, shifted) and an ink plate (line work and dark solids)
# --------------------------------------------------------------------------------------------------
class S:
    def __init__(self, zone: str) -> None:
        self.z = zone
        self.col: list[str] = []
        self.ink: list[str] = []

    def rect(self, x: float, y: float, w: float, h: float, fill: str | None = None, ol: bool = True,
             r: float = 0, op: float | None = None) -> None:
        if fill:
            self.col.append(el("rect", x=x, y=y, width=w, height=h, rx=r or None, fill=fill, opacity=op))
        if ol:
            self.ink.append(el("rect", x=x, y=y, width=w, height=h, rx=r or None))

    def poly(self, points: list[Pt], fill: str | None = None, ol: bool = True, op: float | None = None) -> None:
        if fill:
            self.col.append(el("polygon", points=pts(points), fill=fill, opacity=op))
        if ol:
            self.ink.append(el("polygon", points=pts(points)))

    def circ(self, cx: float, cy: float, r: float, fill: str | None = None, ol: bool = True,
             op: float | None = None) -> None:
        if fill:
            self.col.append(el("circle", cx=cx, cy=cy, r=r, fill=fill, opacity=op))
        if ol:
            self.ink.append(el("circle", cx=cx, cy=cy, r=r))

    def ell(self, cx: float, cy: float, rx: float, ry: float, fill: str | None = None, ol: bool = True,
            rot: float = 0) -> None:
        tr = f"rotate({num(rot)} {num(cx)} {num(cy)})" if rot else None
        if fill:
            self.col.append(el("ellipse", cx=cx, cy=cy, rx=rx, ry=ry, fill=fill, transform=tr))
        if ol:
            self.ink.append(el("ellipse", cx=cx, cy=cy, rx=rx, ry=ry, transform=tr))

    def path(self, d: str, fill: str | None = None, ol: bool = True) -> None:
        if fill:
            self.col.append(el("path", d=d, fill=fill))
        if ol:
            self.ink.append(el("path", d=d))

    def ln(self, d: str, sw: float = 4, op: float | None = None) -> None:
        self.ink.append(el("path", d=d, stroke_width=sw if sw != 4 else None, opacity=op))

    def dark(self, tag: str, **kw: object) -> None:
        self.ink.append(el(tag, fill=INK, stroke="none", **kw))

    def win(self, x: float, y: float, cols: int, rows: int, w: float, h: float, gx: float, gy: float) -> None:
        for r in range(rows):
            for c in range(cols):
                self.dark("rect", x=x + c * gx, y=y + r * gy, width=w, height=h, rx=2)

    def arch(self, x: float, y: float, w: float, h: float, fill: str = INK) -> None:
        d = f"M{num(x)} {num(y + h)}V{num(y + w / 2)}A{num(w / 2)} {num(w / 2)} 0 0 1 {num(x + w)} {num(y + w / 2)}V{num(y + h)}Z"
        self.ink.append(el("path", d=d, fill=fill, stroke="none"))

    def sub(self, tx: float, ty: float, scale: float, fn: Callable[[S], None], flip: int = 1) -> None:
        sub = S(self.z)
        fn(sub)
        tr = f"translate({num(tx)} {num(ty)}) scale({num(scale * flip)} {num(scale)})"
        self.col.append(f'<g transform="{tr}">{"".join(sub.col)}</g>')
        self.ink.append(f'<g transform="{tr}" stroke-width="{num(4 / scale)}">{"".join(sub.ink)}</g>')

    # --- shared scenery ---------------------------------------------------------------------
    def sun(self, cx: float, cy: float, r: float, color: str = SUN) -> None:
        self.col.append(el("circle", cx=cx, cy=cy, r=r, fill=color))
        self.col.append(el("circle", cx=cx + r * 0.28, cy=cy + r * 0.18, r=r * 0.78, fill=PINK, opacity=0.85))

    def base(self, hz: float, water: str | None = None, sun: tuple[float, float, float] | None = None,
             sky: str | None = None) -> None:
        self.hz = hz
        self.col.append(el("rect", x=-30, y=-30, width=1260, height=hz + 30, fill=sky or self.z, opacity=0.55))
        self.col.append(el("rect", x=-30, y=hz - 130, width=1260, height=130, fill=sky or self.z, opacity=0.35))
        if sun:
            self.sun(*sun)
        if water:
            self.col.append(el("rect", x=-30, y=hz, width=1260, height=830 - hz, fill=water, opacity=0.85))
            self.waves(hz + 34, 780, 5)
        else:
            self.col.append(el("rect", x=-30, y=hz, width=1260, height=830 - hz, fill=self.z, opacity=0.45))
            for i in range(6):
                self.ln(f"M{-20 + (i % 2) * 60} {num(hz + 60 + i * 52)}h1300", sw=3, op=0.18)
        self.ln(f"M-20 {num(hz)}H1220")

    def ground(self, y: float, color: str, h: float | None = None) -> None:
        self.col.append(el("rect", x=-30, y=y, width=1260, height=(h or 830 - y), fill=color))
        self.ln(f"M-20 {num(y)}H1220")

    def waves(self, y0: float, y1: float, rows: int) -> None:
        for i in range(rows):
            y = y0 + i * (y1 - y0) / max(rows - 1, 1)
            x = -40 + (i % 2) * 30
            d = f"M{x} {num(y)}" + "q20 -14 40 0t40 0" * 16
            self.ln(d, sw=3, op=0.55)

    def birds(self, spots: list[Pt]) -> None:
        for x, y in spots:
            self.ln(f"M{num(x)} {num(y)}q10 -12 20 0q10 -12 20 0", sw=3.5)

    def tree(self, x: float, y: float, r: float, color: str = TEAL) -> None:
        self.ln(f"M{num(x)} {num(y)}v{num(-r * 0.9)}", sw=5)
        self.circ(x, y - r * 1.5, r, color)
        self.ln(f"M{num(x - r * 0.45)} {num(y - r * 1.7)}q{num(r * 0.3)} {num(-r * 0.4)} {num(r * 0.6)} {num(-r * 0.2)}",
                sw=3, op=0.7)

    def flag(self, x: float, y: float, w: float, h: float) -> None:
        self.ln(f"M{num(x)} {num(y + h + 70)}V{num(y - 8)}", sw=5)
        for i in range(7):
            if i % 2 == 0:
                self.col.append(el("polygon", points=pts([(x, y + i * h / 7), (x + w, y + i * h / 7 + 8),
                                                           (x + w, y + (i + 1) * h / 7 + 8), (x, y + (i + 1) * h / 7)]),
                                   fill=PINK))
        self.ink.append(el("polygon", points=pts([(x, y), (x + w, y + 8), (x + w, y + h + 8), (x, y + h)])))
        cw, ch = w * 0.45, h * 0.55
        self.dark("polygon", points=pts([(x, y), (x + cw, y + 3), (x + cw, y + ch + 3), (x, y + ch)]))
        for i in range(3):
            for j in range(2):
                self.ink.append(el("circle", cx=x + 9 + i * 12, cy=y + 9 + j * 14 + i * 0.6, r=2.4, fill=PAPER,
                                   stroke="none"))

    def lamp(self, x: float, y: float, h: float = 130) -> None:
        self.ln(f"M{num(x)} {num(y)}v{num(-h)}", sw=5)
        self.circ(x, y - h - 12, 13, SUN)
        self.ln(f"M{num(x - 10)} {num(y - h + 2)}h20", sw=4)

    def render(self, size: tuple[int, int] = (1200, 800), seed: int = 1) -> str:
        w, h = size
        dots = (f'<pattern id="d" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(22)">'
                f'<circle cx="6" cy="6" r="2.3" fill="{INK}"/></pattern>'
                f'<linearGradient id="g" x1="0" y1="1" x2="0" y2="0"><stop offset=".15" stop-color="#fff"/>'
                f'<stop offset=".7" stop-color="#000"/></linearGradient>'
                f'<mask id="m"><rect width="{w}" height="{h}" fill="url(#g)"/></mask>'
                f'<filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" '
                f'baseFrequency=".8" numOctaves="1" seed="{seed}"/><feColorMatrix values="0 0 0 0 .15 0 0 0 0 .09 '
                f'0 0 0 0 .23 0 0 0 .5 -.12"/></filter>')
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" '
            f'preserveAspectRatio="xMidYMid slice"><defs>{dots}</defs>'
            f'<rect width="{w}" height="{h}" fill="{PAPER}"/>'
            f'<g style="mix-blend-mode:multiply" transform="translate(6 4)">{"".join(self.col)}</g>'
            f'<rect width="{w}" height="{h}" fill="url(#d)" mask="url(#m)" opacity=".16" style="mix-blend-mode:multiply"/>'
            f'<g fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">'
            f'{"".join(self.ink)}</g>'
            f'<rect width="{w}" height="{h}" filter="url(#n)" opacity=".5"/></svg>\n'
        )


# --------------------------------------------------------------------------------------------------
# Reusable motifs
# --------------------------------------------------------------------------------------------------
def fish_shape(s: S, color: str = PINK) -> None:
    """Drawn at the origin, 200 long, facing right."""
    s.path("M100 0C50 -68 -52 -68 -68 0C-52 68 50 68 100 0Z", color)
    s.path("M-64 0L-104 -48Q-86 0 -104 48Z", SUN)
    s.path("M-6 -55L-40 -88L-50 -50", color)
    s.ln("M20 -52Q40 0 20 52", sw=3.5)
    s.ln("M-12 -48Q8 0 -12 48", sw=3.5)
    s.dark("circle", cx=62, cy=-12, r=7)


def crab_shape(s: S, color: str = CRAB) -> None:
    s.ell(0, 0, 58, 40, color)
    for sx in (-1, 1):
        s.ln(f"M{sx * 42} 18l{sx * 36} 18M{sx * 30} 28l{sx * 30} 26M{sx * 22} 34l{sx * 18} 26")
        s.path(f"M{sx * 50} -12Q{sx * 90} -40 {sx * 80} -78Q{sx * 62} -60 {sx * 66} -72Q{sx * 52} -52 {sx * 40} -30Z", color)
        s.dark("circle", cx=sx * 18, cy=-46, r=5)
        s.ln(f"M{sx * 18} -34V-46")


def sailboat(s: S, x: float, y: float, sc: float, color: str = SUN) -> None:
    def draw(t: S) -> None:
        t.path("M-60 0H70L46 24H-36Z", PINK)
        t.path("M0 -4V-120L58 -14Z", color)
        t.path("M-6 -4V-96L-50 -14Z", PAPER)
        t.ln("M0 -4V-124")
    s.sub(x, y, sc, draw)


def rowhouse(s: S, x: float, y: float, w: float, h: float, color: str, roof: str) -> None:
    s.rect(x, y, w, h, color)
    s.rect(x - 4, y - 14, w + 8, 14, roof)
    s.win(x + 14, y + 22, 2, 2, 18, 30, w - 46, 56)
    s.rect(x + w / 2 - 14, y + h - 52, 28, 52, PAPER)
    s.ln(f"M{num(x + w / 2 - 22)} {num(y + h)}h44", sw=5)


# --------------------------------------------------------------------------------------------------
# Hero scenes (1200x800)
# --------------------------------------------------------------------------------------------------
def sc_aquarium(s: S) -> None:
    s.base(500, water=TEAL, sun=(230, 190, 78))
    s.poly([(540, 500), (800, 170), (1060, 500)], s.z)
    for i in range(1, 5):
        s.ln(f"M800 170L{540 + i * 104} 500", sw=3)
    for t in (0.3, 0.55, 0.8):
        s.ln(f"M{num(800 - 260 * t)} {num(170 + 330 * t)}H{num(800 + 260 * t)}", sw=3)
    s.rect(330, 400, 210, 100, PINK)
    s.win(352, 424, 5, 1, 26, 40, 36, 0)
    s.sub(300, 650, 1.0, fish_shape)
    s.sub(760, 700, 0.55, lambda t: fish_shape(t, SUN), flip=-1)
    s.sub(930, 600, 0.32, lambda t: fish_shape(t, CRAB))
    for x, y, r in ((470, 560, 12), (490, 520, 8), (452, 505, 6), (640, 640, 9), (655, 605, 6)):
        s.circ(x, y, r, PAPER, op=0.9)
    s.birds([(120, 330), (200, 290), (950, 120)])


def sc_science(s: S) -> None:
    s.base(560, sun=(1010, 170, 70))
    s.ground(560, SUN, 60)
    s.rect(290, 410, 620, 150, CRAB)
    s.path("M440 410A160 160 0 0 1 760 410Z", PAPER)
    s.ln("M520 410A80 150 0 0 1 600 258M680 410A80 150 0 0 0 600 258M600 410V258", sw=3)
    s.rect(420, 460, 360, 100, PINK, ol=True)
    s.win(440, 480, 6, 1, 38, 60, 56, 0)
    for rot in (0, 60, 120):
        s.ell(600, 150, 150, 46, None, rot=rot)
    s.circ(600, 150, 22, PINK)
    s.circ(740, 150, 9, SUN)
    s.circ(525, 76, 9, SUN)
    s.circ(525, 224, 9, SUN)
    s.path("M170 560V330Q170 270 210 230Q250 270 250 330V560Z", PAPER)
    s.poly([(170, 470), (120, 560), (170, 540)], PINK)
    s.poly([(250, 470), (300, 560), (250, 540)], PINK)
    s.circ(210, 360, 20, s.z)
    s.ln("M1000 560L1050 420M1000 560L930 430M1000 560L1010 440", sw=5)
    s.path("M900 440L1080 340L1100 380L920 480Z", TEAL)
    for x, y in ((90, 120), (380, 90), (880, 70), (1120, 330)):
        s.ln(f"M{x - 8} {y}h16M{x} {y - 8}v16", sw=3.5)


def sc_ships(s: S) -> None:
    s.base(520, water=TEAL, sun=(180, 170, 80))
    for mx, sc in ((380, 1.0), (590, 1.18), (800, 1.0)):
        top = 520 - 380 * sc
        s.ln(f"M{mx} 540V{num(top)}", sw=6)
        for k, col in enumerate((SUN, PINK, CRAB)):
            yy = top + 36 + k * 105 * sc
            ww = (62 + k * 28) * sc
            s.path(f"M{num(mx - ww * 0.8)} {num(yy)}H{num(mx + ww * 0.8)}L{num(mx + ww)} {num(yy + 88 * sc)}"
                   f"Q{mx} {num(yy + 105 * sc)} {num(mx - ww)} {num(yy + 88 * sc)}Z", col)
            s.ln(f"M{mx} {num(yy)}V{num(yy + 98 * sc)}", sw=3)
    s.ln("M380 160L240 540M590 90L240 540M590 90L930 540M800 160L930 540", sw=2.5, op=0.7)
    s.path("M230 520H960L890 640H320Q260 600 230 520Z", INK)
    s.ink.append(el("path", d="M243 548H946", stroke=PAPER, stroke_width=6))
    s.ink.append(el("path", d="M262 580H924", stroke=PINK, stroke_width=6))
    s.poly([(590, 90), (590, 60), (640, 74)], PINK)
    s.ln("M230 520L120 470", sw=5)
    for i in range(7):
        s.circ(380 + i * 80, 600, 6, PAPER, ol=False)
    s.waves(640, 780, 4)
    s.birds([(960, 180), (1030, 140), (820, 70)])


def sc_harborplace(s: S) -> None:
    s.base(470, water=TEAL, sun=(950, 150, 70))
    s.ground(470, PINK, 110)
    s.rect(110, 330, 340, 140, SUN)
    s.poly([(90, 330), (280, 230), (470, 330)], s.z)
    s.win(135, 360, 6, 1, 26, 80, 52, 0)
    s.rect(520, 360, 370, 110, CRAB)
    s.poly([(500, 360), (705, 270), (910, 360)], PAPER)
    s.win(545, 385, 7, 1, 26, 70, 48, 0)
    s.circ(280, 292, 14, PINK)
    s.ln("M60 580H1140", sw=5)
    for x in range(80, 1140, 90):
        s.ln(f"M{x} 580V540", sw=4)
    for x in (140, 560, 980):
        s.lamp(x, 580, 110)
    s.ln("M140 462Q350 560 560 462Q770 560 980 462", sw=3)
    for x, y in ((250, 520), (350, 540), (450, 520), (660, 520), (770, 540), (870, 520)):
        s.circ(x, y, 7, SUN)
    sailboat(s, 330, 720, 0.9)
    sailboat(s, 880, 700, 0.6, PINK)
    s.birds([(600, 160), (680, 120)])


def sc_broadway_square(s: S) -> None:
    s.base(470, water=TEAL, sun=(240, 180, 80))
    s.ground(540, ZONES["zone-fells"], 260)
    s.rect(430, 340, 210, 200, PINK)
    s.poly([(410, 340), (535, 235), (660, 340)], SUN)
    s.rect(505, 170, 60, 70, CRAB)
    s.poly([(495, 170), (535, 120), (575, 170)], PINK)
    s.circ(535, 410, 40, PAPER)
    s.ln("M535 410V384M535 410l20 12", sw=5)
    s.arch(500, 470, 70, 70)
    s.rect(110, 430, 300, 110, SUN)
    s.arch(140, 470, 50, 70)
    s.arch(240, 470, 50, 70)
    s.arch(335, 470, 50, 70)
    s.rect(660, 430, 330, 110, CRAB)
    s.arch(690, 470, 50, 70)
    s.arch(795, 470, 50, 70)
    s.arch(900, 470, 50, 70)
    for x in (250, 420, 650, 820, 990):
        s.rect(x, 590, 22, 50, INK, ol=False)
        s.circ(x + 11, 586, 13, INK, ol=False)
    for row in range(5):
        for c in range(14):
            s.ell(40 + c * 88 + (row % 2) * 44, 660 + row * 28, 28, 10, None)
    s.birds([(860, 150), (930, 110)])


def sc_broadway_market(s: S) -> None:
    s.base(480, sun=(1000, 150, 70))
    s.ground(480, SUN, 60)
    s.ground(540, ZONES["zone-fells"])
    s.rect(160, 270, 880, 270, PINK)
    s.rect(160, 250, 880, 28, CRAB)
    s.poly([(520, 250), (600, 150), (680, 250)], CRAB)
    s.circ(600, 214, 22, PAPER)
    s.ln("M600 214V198M600 214l12 8", sw=4)
    for i in range(7):
        s.arch(210 + i * 120, 380, 72, 160)
        s.ink.append(el("path", d=f"M{246 + i * 120} 420v120", stroke=PAPER, stroke_width=3))
    s.ln("M120 300Q280 360 440 300T760 300T1080 300", sw=3)
    for i in range(10):
        x = 150 + i * 100
        s.poly([(x, 305 + (i % 2) * 6), (x + 30, 300 + (i % 2) * 6), (x + 15, 340)], [SUN, TEAL, PAPER][i % 3])
    for i in range(7):
        s.circ(230 + i * 120, 600, 22, [PINK, SUN, TEAL, CRAB][i % 4])
        s.ell(230 + i * 120, 640, 46, 16, SUN)
    s.birds([(120, 140), (200, 100)])


def sc_maritime_park(s: S) -> None:
    s.base(500, water=TEAL, sun=(950, 170, 70))
    s.poly(star_pts(260, 190, 100, 34, 8, -90), SUN)
    s.circ(260, 190, 14, PINK)
    s.rect(100, 380, 470, 120, PINK)
    s.poly([(80, 380), (335, 300), (590, 380)], s.z)
    s.arch(150, 410, 70, 90)
    s.arch(260, 410, 70, 90)
    s.arch(370, 410, 70, 90)
    s.arch(470, 420, 50, 80)
    s.ln("M700 560L860 520V250", sw=1)
    s.ln("M780 560V210", sw=6)
    s.path("M780 230Q880 330 860 520H780Z", SUN)
    s.path("M770 270Q690 340 700 520H770Z", PINK)
    s.path("M620 540H940L900 600H660Z", INK)
    s.ln("M780 210L900 560M780 210L640 540", sw=2.5, op=0.7)
    s.poly([(780, 210), (780, 180), (815, 192)], CRAB)
    s.waves(620, 780, 4)
    s.birds([(500, 130), (580, 90)])


def sc_pier_six(s: S) -> None:
    s.base(480, water=TEAL, sun=(240, 190, 80))
    s.ground(480, CRAB, 60)
    for cx, h in ((300, 240), (600, 330), (900, 240)):
        s.path(f"M{cx - 190} 470Q{cx - 70} {470 - h * 0.15} {cx} {470 - h}Q{cx + 70} {470 - h * 0.15} {cx + 190} 470Z",
               PAPER if cx != 600 else PINK)
        s.ln(f"M{cx} {470 - h}V470M{cx - 95} 400Q{cx - 40} 380 {cx} {470 - h}M{cx + 95} 400Q{cx + 40} 380 {cx} {470 - h}",
             sw=3)
    s.rect(180, 470, 840, 30, INK, ol=False)
    s.rect(180, 470, 840, 30, SUN, ol=False)
    for i in range(14):
        s.circ(190 + i * 62, 445 + (i % 2) * 6, 7, SUN)
    s.ln("M180 440Q390 520 600 440T1020 440", sw=3)
    for r in range(4):
        s.ln(f"M{80 + r * 30} 760Q600 {590 + r * 36} {1120 - r * 30} 760", sw=4)
    s.waves(520, 560, 2)
    s.birds([(1000, 130), (1070, 90)])


def sc_federal_hill(s: S) -> None:
    s.base(430, sun=(930, 170, 76))
    for i, (x, h) in enumerate(((60, 140), (150, 90), (230, 190), (330, 120), (430, 160), (540, 100), (640, 220),
                                 (740, 130), (840, 170), (940, 100), (1040, 150))):
        s.rect(x, 430 - h, 70, h, INK if i % 3 == 0 else None, ol=True)
        s.ink.append(el("rect", x=x, y=430 - h, width=70, height=h, fill=INK, stroke="none", opacity=0.82))
    s.path("M-40 800V560Q200 380 600 380Q1000 380 1240 560V800Z", TEAL)
    s.ln("M-40 560Q200 380 600 380Q1000 380 1240 560")
    s.ln("M300 800Q520 640 640 470", sw=5)
    s.poly([(250, 610), (570, 610), (620, 720), (200, 720)], PINK)
    for i in range(1, 5):
        s.ln(f"M{250 - i * 12.5} {610 + i * 22}H{570 + i * 12.5}", sw=3)
        x = 250 + i * 64
        s.ln(f"M{x} 610L{x - 50 + i * 12} 720", sw=3)
    s.circ(660, 640, 22, SUN)
    s.ln("M650 654l-16 30M670 654l16 30", sw=3)
    s.ln("M830 520Q870 470 860 410", sw=3)
    s.poly([(860, 410), (835, 440), (875, 450)], SUN)
    s.ln("M862 440Q880 520 840 560", sw=3, op=0.7)
    s.tree(1000, 600, 60, ZONES["zone-federal"])
    s.birds([(150, 160), (230, 120)])


def sc_cross_street(s: S) -> None:
    s.base(430, sun=(1000, 150, 66))
    s.ground(430, CRAB, 40)
    s.ground(470, PAPER)
    s.rect(80, 190, 1040, 280, s.z)
    s.rect(80, 170, 1040, 30, PINK)
    s.ln("M60 480H1140", sw=5)
    for i in range(6):
        x = 100 + i * 170
        for k in range(6):
            s.path(f"M{x + k * 27} 320h27v40a13.5 13.5 0 0 1 -27 0Z", [PINK, PAPER][(k + i) % 2])
        s.rect(x - 4, 304, 168, 16, [SUN, TEAL, CRAB][i % 3])
        s.ln(f"M{x + 6} 304V240M{x + 156} 304V240", sw=5)
        s.rect(x + 8, 400, 140, 70, [SUN, PINK, TEAL][i % 3])
        for k in range(4):
            s.circ(x + 30 + k * 32, 392, 15, [PINK, SUN, TEAL, CRAB][(k + i) % 4])
    for x in (170, 520, 880):
        s.ln(f"M{x} 200V250", sw=3)
        s.circ(x, 262, 14, SUN)
    s.ell(260, 640, 70, 24, SUN)
    s.ell(620, 660, 70, 24, PINK)
    s.ell(960, 640, 70, 24, TEAL)
    s.birds([(300, 90), (380, 60)])


def sc_avam(s: S) -> None:
    s.base(520, sun=(180, 170, 70), sky=ZONES["zone-federal"])
    s.ground(520, SUN, 50)
    cols = [PINK, SUN, TEAL, CRAB, ZONES["zone-locust"]]
    s.path("M200 520V330Q200 230 330 230Q420 230 430 300Q560 220 700 300V520Z", PINK, )
    s.path("M700 520V300Q760 200 880 220Q1000 240 1000 360V520Z", TEAL)
    for r in range(11):
        for c in range(26):
            x, y = 205 + c * 31, 240 + r * 28
            if (c * 7 + r * 5) % 4 != 0 and y < 510:
                s.col.append(el("rect", x=x, y=y, width=27, height=24, fill=cols[(c * 3 + r * 2) % 5], opacity=0.8))
    s.ln("M200 520V330Q200 230 330 230Q420 230 430 300Q560 220 700 300")
    s.circ(580, 400, 70, SUN)
    s.circ(580, 400, 38, PAPER)
    s.circ(580, 400, 14, PINK)
    s.ln("M880 520V120", sw=6)
    for i in range(6):
        a = math.radians(i * 60 + 15)
        px, py = 880 + 80 * math.cos(a), 120 + 80 * math.sin(a)
        s.ell(880 + 46 * math.cos(a), 120 + 46 * math.sin(a), 46, 17, cols[i % 5], rot=math.degrees(a))
        s.circ(px, py, 3, None, ol=False)
    s.circ(880, 120, 14, INK)
    s.sub(110, 460, 0.38, crab_shape)
    s.sub(1090, 480, 0.42, lambda t: fish_shape(t, PINK), flip=-1)
    s.arch(480, 440, 60, 80, PAPER)
    s.birds([(600, 90), (670, 130)])


def sc_riverside(s: S) -> None:
    s.base(470, sun=(180, 170, 70))
    s.ground(470, TEAL, 330)
    s.col.append(el("rect", x=-30, y=470, width=1260, height=80, fill=SUN, opacity=0.5))
    s.poly([(240, 640), (760, 640), (840, 760), (160, 760)], TEAL, op=1)
    s.col.append(el("polygon", points=pts([(250, 650), (750, 650), (822, 750), (178, 750)]), fill=ZONES["zone-harbor"]))
    s.ln("M300 690q40 -14 80 0t80 0t80 0t80 0", sw=3)
    s.ln("M240 640H760M160 760H840", sw=4)
    for x, y, r in ((120, 520, 66), (330, 500, 50), (900, 520, 70), (1090, 500, 56)):
        s.tree(x, y + 60, r, [PINK, SUN, TEAL][(x // 100) % 3] if x % 2 else s.z)
    s.ln("M520 500V380M700 500V380M500 380H720", sw=6)
    s.ln("M570 380V470M650 380V470", sw=3)
    s.rect(550, 466, 40, 10, PINK)
    s.rect(630, 466, 40, 10, SUN)
    s.lamp(960, 640, 120)
    s.ln("M820 600H1060M830 600v40M1050 600v40", sw=5)
    s.rect(820, 570, 240, 24, CRAB)
    s.birds([(600, 150), (680, 110), (400, 230)])


def sc_washington(s: S) -> None:
    s.base(560, sun=(930, 170, 76))
    s.ground(560, ZONES["zone-vernon"], 60)
    s.ground(620, PAPER)
    s.rect(130, 330, 200, 230, PINK)
    s.rect(870, 330, 200, 230, CRAB)
    s.win(155, 360, 4, 3, 24, 40, 44, 62)
    s.win(895, 360, 4, 3, 24, 40, 44, 62)
    s.poly([(110, 330), (230, 280), (350, 330)], s.z)
    s.poly([(850, 330), (970, 280), (1090, 330)], s.z)
    s.poly([(560, 560), (574, 190), (626, 190), (640, 560)], PAPER)
    s.ln("M600 190V560", sw=2.5, op=0.5)
    s.rect(540, 548, 120, 22, SUN)
    s.rect(520, 570, 160, 26, SUN)
    s.rect(560, 170, 80, 24, SUN)
    s.poly([(572, 170), (600, 120), (628, 170)], PINK)
    s.ln("M600 120V96M588 108h24", sw=4)
    s.dark("circle", cx=600, cy=84, r=7)
    s.dark("path", d="M591 96h18l4 -26l-12 -10l-12 10Z")
    for fx in (400, 800):
        s.ell(fx, 640, 70, 22, TEAL)
        s.ln(f"M{fx} 640V610M{fx} 612Q{fx - 30} 580 {fx - 44} 626M{fx} 612Q{fx + 30} 580 {fx + 44} 626", sw=3.5)
    s.ell(600, 690, 130, 30, TEAL)
    s.ln("M600 690V640M600 640Q570 596 540 680M600 640Q630 596 660 680", sw=3.5)
    s.tree(60, 620, 46, TEAL)
    s.tree(1140, 620, 46, TEAL)
    s.birds([(300, 130), (370, 90)])


def sc_walters(s: S) -> None:
    s.base(540, sun=(1000, 150, 68))
    s.ground(540, ZONES["zone-vernon"], 60)
    s.rect(120, 280, 960, 260, PAPER)
    s.rect(100, 250, 1000, 34, PINK)
    s.poly([(440, 250), (600, 170), (760, 250)], SUN)
    s.circ(600, 226, 16, PINK)
    for i in range(6):
        x = 150 + i * 52
        if i < 3:
            s.rect(x, 312, 34, 228, PAPER)
    for i in range(3):
        s.rect(810 + i * 52, 312, 34, 228, PAPER)
    for x in (480, 540, 620, 680):
        s.rect(x, 312, 30, 228, PAPER)
    s.arch(560, 400, 80, 140)
    for x, col in ((150, PINK), (250, SUN), (850, TEAL), (950, CRAB)):
        s.rect(x - 4, 330, 80, 96, col, r=4)
        s.rect(x + 10, 344, 52, 68, PAPER)
        s.poly([(x + 10, 412), (x + 30, 372), (x + 42, 392), (x + 50, 380), (x + 62, 412)], col)
    for x in (130, 1060, 330, 860):
        s.path(f"M{x} 250v-18h28v18Z", SUN)
        s.ell(x + 14, 222, 16, 14, SUN)
    s.ln("M100 560H1100M80 580H1120", sw=3.5)
    s.tree(50, 620, 44, TEAL)
    s.tree(1150, 620, 44, TEAL)
    s.birds([(300, 120), (380, 90)])


def sc_peabody(s: S) -> None:
    s.col.append(el("rect", x=-30, y=-30, width=1260, height=860, fill=s.z, opacity=0.35))
    s.rect(210, 90, 780, 690, PAPER, op=None)
    s.col.append(el("rect", x=210, y=90, width=780, height=690, fill=ZONES["zone-vernon"], opacity=0.25))
    s.rect(330, 50, 540, 120, SUN)
    s.ln("M330 170L270 110M870 170L930 110M440 50V170M560 50V170M680 50V170M780 50V170", sw=3)
    s.poly([(560, 170), (640, 170), (780, 330), (420, 330)], SUN, ol=False, op=0.5)
    s.poly([(450, 170), (560, 170), (360, 360), (260, 330)], PAPER, ol=False)
    spine = [PINK, TEAL, SUN, CRAB, ZONES["zone-federal"]]
    for t in range(4):
        y = 230 + t * 128
        if t:
            s.rect(210, y + 96, 780, 12, INK)
            s.ink.append(el("path", d=f"M210 {y + 124}h780", stroke_dasharray="6 6", stroke_width=3))
        for bay in range(6):
            bx = 238 + bay * 125
            s.ln(f"M{bx - 4} {y}V{y + 96}", sw=5)
            for k in range(7):
                hh = 54 + ((bay * 5 + k * 3 + t) % 4) * 10
                s.rect(bx + k * 14, y + 96 - hh, 11, hh, spine[(bay + k * 2 + t) % 5], ol=False)
    for i in range(8):
        s.ln(f"M{210 + i * 110} 775H{250 + i * 110}", sw=5)
    s.col.append(el("rect", x=210, y=740, width=780, height=40, fill=INK, opacity=0.35))
    s.ln("M210 90V780M990 90V780", sw=6)


def sc_basilica(s: S) -> None:
    s.base(560, sun=(1020, 150, 70))
    s.ground(560, ZONES["zone-vernon"], 60)
    s.path("M440 380A160 160 0 0 1 760 380Z", PAPER)
    for k in range(-3, 4):
        s.ln(f"M600 220Q{600 + k * 60} 290 {600 + k * 54} 380", sw=3)
    s.rect(572, 190, 56, 40, SUN)
    s.poly([(570, 190), (600, 150), (630, 190)], PINK)
    s.ln("M600 150V110M582 124h36", sw=5)
    s.rect(400, 380, 400, 40, s.z)
    s.poly([(360, 440), (600, 340), (840, 440)], SUN)
    s.circ(600, 400, 16, PINK)
    s.rect(380, 440, 440, 24, PINK)
    for i in range(6):
        s.rect(400 + i * 74, 464, 38, 96, PAPER)
    s.rect(560, 500, 80, 60, INK, ol=False)
    for i in range(5):
        s.ln(f"M{340 + i * 8} {560 - i * 0}H{860 - i * 8}", sw=3)
    s.rect(340, 556, 520, 24, SUN)
    s.rect(300, 580, 600, 24, SUN)
    s.rect(130, 300, 130, 260, CRAB)
    s.poly([(120, 300), (195, 220), (270, 300)], PINK)
    s.arch(170, 350, 50, 80)
    s.rect(940, 300, 130, 260, CRAB)
    s.poly([(930, 300), (1005, 220), (1080, 300)], PINK)
    s.arch(980, 350, 50, 80)
    s.tree(70, 640, 46, TEAL)
    s.tree(1130, 640, 46, TEAL)
    s.birds([(300, 140), (370, 100)])


def sc_fort_mchenry(s: S) -> None:
    s.base(450, water=TEAL, sun=(1000, 140, 76), sky=ZONES["zone-locust"])
    s.col.append(el("rect", x=-30, y=190, width=1260, height=60, fill=CRAB, opacity=0.35))
    s.col.append(el("polygon", points=pts([(x, 450 + (y - 450) * 0.4) for x, y in
                                           star_pts(600, 450, 460, 250, 5, -90)]), fill=ZONES["zone-locust"],
                    opacity=0))
    # star fort seen from a low angle: squashed star
    star = [(x, 540 + (y - 540) * 0.34) for x, y in star_pts(600, 540, 420, 215, 5, -90)]
    s.poly(star, SUN)
    inner = [(x, 540 + (y - 540) * 0.34) for x, y in star_pts(600, 540, 300, 152, 5, -90)]
    s.poly(inner, PINK)
    s.ln("M600 540V470", sw=1)
    s.flag(600, 170, 190, 120)
    s.ln("M600 250V540", sw=6)
    for x, y in ((250, 500), (420, 585), (800, 580), (960, 500)):
        s.circ(x, y, 12, INK, ol=False)
        s.ink.append(el("path", d=f"M{x} {y}l{22 if x > 600 else -22} -12", stroke_width=9))
    for x, y in ((130, 90), (300, 140), (880, 60), (470, 60)):
        s.poly(star_pts(x, y, 24, 10, 8, -90), SUN, op=1)
        s.ln(f"M{x + 30} {y + 30}l50 40", sw=4)
    s.ln("M170 340l-40 -40M240 300l-20 -50", sw=3.5)
    s.waves(660, 790, 4)
    s.sub(150, 710, 0.4, lambda t: fish_shape(t, TEAL))


def sc_museum_industry(s: S) -> None:
    s.base(540, sun=(1010, 150, 72))
    s.ground(540, ZONES["zone-locust"], 70)
    s.ground(610, PAPER)
    for i in range(4):
        x = 160 + i * 190
        s.poly([(x, 380), (x + 190, 380), (x + 190, 300), (x, 380)], PINK)
        s.ink.append(el("polygon", points=pts([(x, 380), (x, 300), (x + 190, 380)])))
    s.rect(160, 380, 760, 160, CRAB)
    s.win(190, 410, 5, 1, 70, 56, 150, 0)
    s.rect(200, 480, 60, 60, INK, ol=False)
    s.rect(920, 330, 70, 210, PINK)
    s.rect(940, 100, 40, 230, SUN)
    s.rect(930, 90, 60, 20, PINK)
    s.rect(1010, 200, 36, 340, SUN)
    s.rect(1002, 190, 52, 18, PINK)
    for x, y, r in ((970, 60, 26), (1000, 20, 20), (1030, 150, 22), (1060, 120, 30)):
        s.circ(x, y, r, PAPER, op=1)
    s.poly(gear_pts(560, 250, 90, 12), SUN)
    s.circ(560, 250, 38, PAPER)
    s.circ(560, 250, 10, INK)
    s.poly(gear_pts(700, 330, 50, 8), PINK)
    s.circ(700, 330, 18, PAPER)
    s.poly(gear_pts(440, 330, 44, 8), TEAL)
    s.circ(440, 330, 14, PAPER)
    s.ln("M90 540V250H300", sw=6)
    s.ln("M230 250V330M230 330l-12 14h24Z", sw=4)
    s.ln("M60 540H340", sw=3)
    s.birds([(700, 120), (780, 90)])


def sc_latrobe(s: S) -> None:
    s.base(420, sun=(210, 150, 70))
    for x, h in ((520, 220), (800, 270), (1010, 200)):
        s.ln(f"M{x} 420V{420 - h}H{x + 130}V420", sw=5)
        s.ln(f"M{x + 50} {420 - h}V{420 - h - 40}H{x + 130}", sw=5)
        s.ln(f"M{x + 130} {420 - h}L{x + 100} 420", sw=3)
    s.rect(500, 330, 250, 90, s.z, ol=True)
    s.rect(860, 360, 120, 60, ZONES["zone-locust"])
    s.ground(420, TEAL, 380)
    s.col.append(el("polygon", points=pts([(600, 520), (880, 640), (600, 780), (320, 640)]), fill=CRAB, opacity=0.85))
    s.poly([(600, 520), (880, 640), (600, 780), (320, 640)], None)
    s.circ(600, 640, 40, CRAB)
    for x, y in ((600, 520), (880, 640), (600, 780), (320, 640)):
        s.rect(x - 11, y - 9, 22, 18, PAPER)
    s.ln("M600 700L600 780M460 580L320 640M740 580L880 640", sw=3, op=0.6)
    s.ln("M40 800V540H240V800M40 600H240M40 660H240M40 720H240M100 540V800M160 540V800", sw=3.5)
    s.ln("M40 540L40 500Q140 470 240 500V540", sw=5)
    s.tree(1090, 600, 64, s.z)
    s.tree(1000, 540, 40, TEAL)
    s.birds([(420, 140), (490, 100)])


def sc_bma(s: S) -> None:
    s.base(540, sun=(1010, 160, 72))
    s.ground(540, ZONES["zone-charles"], 70)
    s.rect(100, 270, 620, 270, PAPER)
    s.poly([(120, 270), (410, 170), (700, 270)], SUN)
    s.circ(410, 226, 20, PINK)
    s.rect(100, 270, 620, 24, PINK)
    for i in range(8):
        s.rect(140 + i * 70, 294, 32, 246, PAPER)
    s.rect(120, 540, 580, 20, SUN)
    s.rect(90, 560, 640, 20, SUN)
    s.ln("M780 90V210M780 210L900 270M780 210L690 300", sw=3.5)
    s.ln("M780 90L1060 90", sw=4)
    s.ln("M880 90V190M1000 90V220", sw=3)
    s.circ(780, 90, 12, INK)
    s.circ(780, 250, 46, PINK)
    s.circ(900, 290, 34, TEAL)
    s.poly([(690, 300), (730, 300), (710, 350)], SUN)
    s.circ(880, 220, 26, SUN)
    s.poly([(960, 220), (1040, 220), (1000, 290)], CRAB)
    s.ln("M830 540L830 420M830 420Q800 330 830 330M830 420Q870 330 830 330", sw=4)
    s.rect(780, 540, 120, 22, SUN)
    s.tree(1120, 640, 50, TEAL)
    s.birds([(300, 110), (370, 80)])


def sc_homewood(s: S) -> None:
    s.base(530, sun=(1010, 150, 70))
    s.ground(530, TEAL, 300)
    s.col.append(el("rect", x=-30, y=530, width=1260, height=40, fill=PAPER, opacity=0.35))
    s.rect(250, 320, 700, 210, CRAB)
    s.rect(500, 270, 200, 260, PINK)
    s.poly([(480, 270), (600, 200), (720, 270)], PAPER)
    s.circ(600, 246, 14, SUN)
    s.rect(560, 120, 80, 80, PAPER)
    s.poly([(548, 120), (600, 70), (652, 120)], PINK)
    s.arch(576, 140, 48, 60, INK)
    s.ln("M600 70V44", sw=4)
    s.win(280, 350, 3, 2, 36, 50, 70, 78)
    s.win(740, 350, 3, 2, 36, 50, 70, 78)
    s.win(540, 350, 3, 1, 28, 50, 44, 0)
    s.arch(574, 430, 52, 100, INK)
    s.rect(240, 300, 40, 30, PAPER)
    s.rect(920, 300, 40, 30, PAPER)
    s.path("M80 790Q500 560 560 530H640Q700 560 1120 790Z", PAPER)
    s.ln("M80 790Q500 560 560 530M1120 790Q700 560 640 530", sw=4)
    s.tree(150, 600, 70, s.z)
    s.tree(1060, 600, 70, s.z)
    s.tree(340, 570, 44, PINK)
    s.tree(860, 570, 44, SUN)
    s.birds([(260, 150), (330, 110)])


def sc_rowhouses(s: S) -> None:
    s.base(560, sun=(1010, 130, 66))
    s.ground(640, ZONES["zone-charles"], 160)
    pal = [PINK, SUN, TEAL, CRAB, ZONES["zone-federal"], ZONES["zone-locust"], PINK]
    roofs = [SUN, PINK, CRAB, TEAL, SUN, PINK, CRAB]
    for i in range(7):
        x = 30 + i * 164
        y = 250 + i * 8 - (i % 2) * 30
        rowhouse(s, x, y, 156, 640 - y, pal[i], roofs[i])
        s.ln(f"M{x + 20} {y - 14}V{y - 46}h26V{y - 14}", sw=4)
        s.rect(x + 14, y + 150, 44, 40, PAPER)
        s.ln(f"M{x + 14} {y + 190}h44", sw=4)
        s.rect(x + 98, y + 150, 44, 40, PAPER)
    for i in range(7):
        x = 30 + i * 164
        s.rect(x + 56, 600, 44, 40, PAPER)
        s.ln(f"M{x + 48} 640h60M{x + 52} 620h52", sw=4)
    s.ln("M0 700H1200", sw=3.5)
    s.birds([(300, 120), (370, 90)])


def sc_wyman(s: S) -> None:
    s.base(430, sun=(950, 140, 66))
    s.path("M-40 430Q300 440 600 560Q900 440 1240 430V800H-40Z", TEAL)
    for i, r in enumerate((250, 190, 130)):
        s.ell(600, 700, r * 2, r * 0.6, [s.z, SUN, CRAB][i], ol=True)
    s.ell(600, 700, 80, 24, PINK)
    s.ln("M440 700Q600 640 760 700", sw=3)
    for k in range(-4, 5):
        s.ln(f"M{600 + k * 90} 790L{600 + k * 28} 720", sw=3, op=0.7)
    s.rect(520, 630, 160, 44, PAPER)
    s.rect(536, 600, 128, 30, PINK)
    s.ln("M536 600V674M664 600V674", sw=3.5)
    for x, y, r in ((90, 430, 70), (250, 410, 52), (430, 440, 44), (800, 440, 46), (960, 410, 56), (1110, 430, 72)):
        s.tree(x, y + 40, r, [TEAL, PINK, SUN][(x // 110) % 3] if x % 2 == 0 else s.z)
    for x in (360, 840):
        s.lamp(x, 620, 80)
    s.ln("M0 560Q150 540 300 570", sw=4)
    s.birds([(550, 130), (620, 100)])


SCENES: dict[str, Callable[[S], None]] = {
    "national-aquarium": sc_aquarium,
    "maryland-science-center": sc_science,
    "historic-ships-in-baltimore": sc_ships,
    "harborplace-promenade": sc_harborplace,
    "broadway-square-waterfront": sc_broadway_square,
    "broadway-market": sc_broadway_market,
    "frederick-douglass-isaac-myers-maritime-park": sc_maritime_park,
    "pier-six-pavilion": sc_pier_six,
    "federal-hill-park": sc_federal_hill,
    "cross-street-market": sc_cross_street,
    "american-visionary-art-museum": sc_avam,
    "riverside-park": sc_riverside,
    "washington-monument": sc_washington,
    "the-walters-art-museum": sc_walters,
    "george-peabody-library": sc_peabody,
    "basilica-of-the-assumption": sc_basilica,
    "fort-mchenry-national-monument": sc_fort_mchenry,
    "baltimore-museum-of-industry": sc_museum_industry,
    "latrobe-park": sc_latrobe,
    "baltimore-museum-of-art": sc_bma,
    "johns-hopkins-homewood-campus": sc_homewood,
    "painted-rowhouses-of-charles-village": sc_rowhouses,
    "wyman-park-dell": sc_wyman,
}


def fallback_scene(s: S) -> None:
    s.base(520, water=TEAL, sun=(600, 330, 150))
    s.col.append(el("circle", cx=600, cy=330, r=96, fill=SUN, opacity=0.9))
    s.ln("M0 0")
    for i in range(5):
        s.ln(f"M-20 {560 + i * 50}q150 -50 300 0t300 0t300 0t300 0", sw=4, op=0.6)
    s.col.append(el("path", d="M-30 640Q300 560 600 640T1230 620V830H-30Z", fill=PINK, opacity=0.8))
    s.ln("M-20 640Q300 560 600 640T1220 620")
    s.ln("M120 740Q320 640 520 700T900 650", sw=4)
    s.ink.append(el("path", d="M120 740Q320 640 520 700T900 650", stroke_dasharray="2 14", stroke_width=6))
    s.ln("M890 640l24 24M914 640l-24 24", sw=6)
    s.poly(star_pts(260, 180, 40, 14, 8, -90), SUN)
    s.poly(star_pts(930, 150, 30, 11, 8, -90), PINK)
    sailboat(s, 330, 520, 0.9)
    s.sub(980, 660, 0.34, crab_shape)
    s.birds([(760, 160), (840, 200)])


# --------------------------------------------------------------------------------------------------
# Stamps (400x400, single ink, rough edge filter)
# --------------------------------------------------------------------------------------------------
LABELS: dict[str, tuple[str, str]] = {
    "national-aquarium": ("NATIONAL AQUARIUM", "fish"),
    "maryland-science-center": ("MARYLAND SCIENCE CENTER", "atom"),
    "historic-ships-in-baltimore": ("HISTORIC SHIPS", "ship"),
    "harborplace-promenade": ("HARBORPLACE PROMENADE", "lamp"),
    "broadway-square-waterfront": ("BROADWAY SQUARE", "clock"),
    "broadway-market": ("BROADWAY MARKET", "arch"),
    "frederick-douglass-isaac-myers-maritime-park": ("DOUGLASS-MYERS MARITIME PARK", "compass"),
    "pier-six-pavilion": ("PIER SIX PAVILION", "tent"),
    "federal-hill-park": ("FEDERAL HILL PARK", "hill"),
    "cross-street-market": ("CROSS STREET MARKET", "awning"),
    "american-visionary-art-museum": ("VISIONARY ART MUSEUM", "pinwheel"),
    "riverside-park": ("RIVERSIDE PARK", "tree"),
    "washington-monument": ("WASHINGTON MONUMENT", "column"),
    "the-walters-art-museum": ("THE WALTERS", "frame"),
    "george-peabody-library": ("PEABODY LIBRARY", "book"),
    "basilica-of-the-assumption": ("BASILICA OF THE ASSUMPTION", "dome"),
    "fort-mchenry-national-monument": ("FORT MCHENRY", "fort"),
    "domino-sugars-sign-view": ("DOMINO SUGARS SIGN VIEW", "domino"),
    "baltimore-museum-of-industry": ("MUSEUM OF INDUSTRY", "gear"),
    "latrobe-park": ("LATROBE PARK", "diamond"),
    "baltimore-museum-of-art": ("BALTIMORE MUSEUM OF ART", "mobile"),
    "johns-hopkins-homewood-campus": ("HOMEWOOD CAMPUS", "cupola"),
    "painted-rowhouses-of-charles-village": ("PAINTED ROWHOUSES", "rows"),
    "wyman-park-dell": ("WYMAN PARK DELL", "bowl"),
    "late-addition-test-spot": ("LATE ADDITION", "crab"),
}


def _p(d: str, fill: str = "none") -> str:
    return f'<path d="{d}" fill="{fill}"/>'


def pictogram(kind: str) -> str:
    cc = "currentColor"
    if kind == "fish":
        return (_p("M62 0C30 -44 -34 -44 -46 0C-34 44 30 44 62 0Z") + _p("M-42 0L-70 -32Q-58 0 -70 32Z", cc)
                + f'<circle cx="34" cy="-8" r="5" fill="{cc}" stroke="none"/>' + _p("M10 -34Q24 0 10 34"))
    if kind == "atom":
        rings = "".join(f'<ellipse rx="66" ry="24" transform="rotate({a})"/>' for a in (0, 60, 120))
        return rings + f'<circle r="12" fill="{cc}" stroke="none"/>'
    if kind == "ship":
        return (_p("M-62 28H62L44 52H-44Z") + _p("M0 24V-62M-6 -50L-44 18H-6M6 -56L46 18H6", "none")
                + _p("M0 -62l22 8l-22 8", cc))
    if kind == "lamp":
        return (_p("M0 60V-40") + f'<circle cx="0" cy="-54" r="14" fill="{cc}" stroke="none"/>'
                + _p("M-50 40q25 -16 50 0t50 0") + _p("M-50 62q25 -16 50 0t50 0"))
    if kind == "clock":
        return (_p("M-34 60V-12L0 -50L34 -12V60Z") + '<circle cx="0" cy="10" r="19"/>' + _p("M0 10V-2M0 10l10 6")
                + _p("M0 -50V-70"))
    if kind == "arch":
        return (_p("M-64 60V-10H64V60") + _p("M-64 -10L-48 -40H48L64 -10") + _p("M-40 60V20a16 16 0 0 1 32 0V60")
                + _p("M8 60V20a16 16 0 0 1 32 0V60"))
    if kind == "compass":
        return (f'<polygon points="{pts(star_pts(0, 0, 66, 18, 4, -90))}" fill="{cc}"/>'
                + '<circle r="46"/>' + _p("M-66 0H-52M52 0H66M0 -66V-52M0 52V66"))
    if kind == "tent":
        return (_p("M-70 40Q-48 28 -30 -50Q-10 20 10 40Z") + _p("M-20 40Q0 10 20 -64Q40 10 70 40Z")
                + _p("M-76 52H76"))
    if kind == "hill":
        return (_p("M-70 50Q0 -50 70 50Z") + f'<circle cx="44" cy="-40" r="14" fill="{cc}" stroke="none"/>'
                + _p("M-30 4l22 -30l22 30M-8 -26V-50"))
    if kind == "awning":
        return (_p("M-62 -30H62L50 -2Q37 12 25 -2Q12 12 0 -2Q-12 12 -25 -2Q-37 12 -50 -2Z", cc)
                + _p("M-50 12V58H50V12") + _p("M-34 58V30H-8V58M10 36h28"))
    if kind == "pinwheel":
        petals = "".join(f'<ellipse cx="0" cy="-34" rx="14" ry="30" transform="rotate({a})" fill="{cc}"/>'
                         for a in (0, 120, 240))
        return petals + '<circle r="8" fill="#fff" stroke="none"/>' + _p("M0 0V70")
    if kind == "tree":
        return '<circle cx="0" cy="-20" r="44"/>' + _p("M0 24V66M-30 66H30") + _p("M-18 -30q12 -14 28 -8")
    if kind == "column":
        return (_p("M-14 56L-10 -48H10L14 56Z") + _p("M-34 56H34M-24 -48H24") + f'<circle cx="0" cy="-62" r="8" fill="{cc}"/>'
                + _p("M-44 70H44"))
    if kind == "frame":
        return ('<rect x="-56" y="-48" width="112" height="96" rx="6"/><rect x="-40" y="-32" width="80" height="64"/>'
                + _p("M-40 32L-14 -6L6 16L18 2L40 32Z", cc) + f'<circle cx="22" cy="-16" r="6" fill="{cc}" stroke="none"/>')
    if kind == "book":
        return (_p("M0 -34Q-34 -52 -68 -38V44Q-34 30 0 48Q34 30 68 44V-38Q34 -52 0 -34Z") + _p("M0 -34V48")
                + _p("M-50 -16Q-30 -22 -14 -14M-50 4Q-30 -2 -14 6M14 -14Q30 -22 50 -16M14 6Q30 -2 50 4"))
    if kind == "dome":
        return (_p("M-52 20A52 52 0 0 1 52 20Z") + _p("M0 -32V-60M-10 -48H10") + _p("M-64 20H64V34H-64Z")
                + _p("M-46 34V62M-16 34V62M16 34V62M46 34V62"))
    if kind == "fort":
        return (f'<polygon points="{pts(star_pts(0, 14, 70, 32, 5, -90))}"/>'
                + _p("M0 14V-64") + _p("M0 -64h34l-6 14l6 14H0", cc))
    if kind == "domino":
        dots = "".join(f'<circle cx="{x}" cy="{y}" r="6" fill="{cc}" stroke="none"/>' for x, y in
                       ((-20, -50), (20, -20), (0, -35), (-20, 20), (20, 50), (-20, 50), (20, 20), (0, 35)))
        return '<rect x="-38" y="-70" width="76" height="140" rx="14"/>' + _p("M-38 0H38") + dots
    if kind == "gear":
        return (f'<polygon points="{pts(gear_pts(0, 0, 68, 10))}"/>' + '<circle r="26"/>'
                + f'<circle r="7" fill="{cc}" stroke="none"/>')
    if kind == "diamond":
        return (_p("M0 -62L62 0L0 62L-62 0Z") + '<circle r="14" fill="currentColor"/>'
                + f'<rect x="-8" y="-72" width="16" height="12" fill="{cc}" stroke="none"/>'
                + f'<rect x="-8" y="60" width="16" height="12" fill="{cc}" stroke="none"/>')
    if kind == "mobile":
        return (_p("M0 -62V-34M-48 -34H48M-48 -34V-8M48 -34V-14M0 -34V6") + '<circle cx="-48" cy="6" r="16" fill="currentColor"/>'
                + '<circle cx="0" cy="22" r="14"/>' + _p("M48 -14l16 30h-32Z", cc))
    if kind == "cupola":
        return (_p("M-62 62V0H62V62Z") + _p("M-18 0V-34H18V0M-26 -34L0 -62L26 -34") + _p("M0 62V30M-40 20h14M26 20h14")
                + _p("M0 -62V-74"))
    if kind == "rows":
        return (_p("M-66 62V0H-26V62Z") + _p("M-26 62V-26H14V62Z") + _p("M14 62V-50H54V62Z")
                + _p("M-54 22h16M-14 -6h16M26 -30h16M-14 22h16M26 6h16"))
    if kind == "bowl":
        return (_p("M-68 -10Q0 90 68 -10") + _p("M-48 -10Q0 62 48 -10") + _p("M-26 -10Q0 30 26 -10")
                + '<circle cx="-50" cy="-40" r="14"/><circle cx="52" cy="-44" r="10"/>')
    # crab
    return ('<ellipse rx="40" ry="28"/>' + f'<circle cx="-14" cy="-6" r="5" fill="{cc}" stroke="none"/><circle cx="14" cy="-6" r="5" fill="{cc}" stroke="none"/>' + _p("M-34 -12Q-70 -30 -56 -58Q-44 -40 -34 -40")
            + _p("M34 -12Q70 -30 56 -58Q44 -40 34 -40") + _p("M-30 18l-26 14M-22 26l-20 20M30 18l26 14M22 26l20 20"))


def scallop(n: int = 30, big: float = 172) -> str:
    chord = 2 * big * math.sin(math.pi / n)
    r = chord / 2 * 1.02
    pt = [(200 + big * math.cos(2 * math.pi * i / n), 200 + big * math.sin(2 * math.pi * i / n)) for i in range(n)]
    d = f"M{num(pt[0][0])} {num(pt[0][1])}"
    for x, y in pt[1:] + pt[:1]:
        d += f"A{num(r)} {num(r)} 0 0 1 {num(x)} {num(y)}"
    return d + "Z"


def stamp(key: str, index: int) -> str:
    top, pic = LABELS[key]
    hood = {0: "INNER HARBOR", 1: "FELLS POINT", 2: "FEDERAL HILL", 3: "MOUNT VERNON", 4: "LOCUST POINT",
            5: "CHARLES VILLAGE"}
    ink_cols = [TEAL, PINK, INK, STAMP_SUN, TEAL, PINK]
    ghost_cols = [PINK, SUN, PINK, PINK, SUN, SUN]
    zi = HOOD_INDEX.get(key, 2)
    color, ghost = ink_cols[zi], ghost_cols[zi]
    bottom = hood[zi]
    shape = index % 3
    rot = ((index * 37) % 11) - 5
    if shape == 0:
        frame = '<circle cx="200" cy="200" r="186" stroke-width="9"/><circle cx="200" cy="200" r="174" stroke-width="2.5"/>'
    elif shape == 1:
        frame = f'<path d="{scallop()}" stroke-width="7"/><circle cx="200" cy="200" r="168" stroke-width="2.5"/>'
    else:
        frame = ('<rect x="14" y="14" width="372" height="372" rx="92" stroke-width="9"/>'
                 '<rect x="27" y="27" width="346" height="346" rx="80" stroke-width="2.5"/>'
                 '<circle cx="200" cy="200" r="168" stroke-width="2" stroke-dasharray="2 7"/>')
    fs = min(40.0, 560 / (len(top) * 0.74))
    tl = min(len(top) * fs * 0.74, 430)
    bl = min(len(bottom) * 26 * 0.7, 300)
    r1, r2 = 134, 166
    a = math.radians(20)
    lx, ly = 200 - r1 * math.cos(a), 200 + r1 * math.sin(a)
    rx_, ry_ = 200 + r1 * math.cos(a), 200 + r1 * math.sin(a)
    blx, bly = 200 - r2 * math.cos(a), 200 + r2 * math.sin(a)
    brx, bry = 200 + r2 * math.cos(a), 200 + r2 * math.sin(a)
    stars = ""
    for sx in (-1, 1):
        ca = math.radians(12)
        stars += f'<polygon points="{pts(star_pts(200 + sx * 150 * math.cos(ca), 200 + 150 * math.sin(ca), 10, 4))}" ' \
                 f'fill="currentColor" stroke="none"/>'
    body = (
        f'<g id="b" fill="none" stroke="currentColor" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round">'
        f'{frame}<circle cx="200" cy="200" r="116" stroke-width="4"/>'
        f'<circle cx="200" cy="200" r="108" fill="url(#h)" stroke="none"/>{stars}'
        f'<g font-family="{FONT}" font-weight="800" fill="currentColor" stroke="none">'
        f'<text font-size="{num(fs)}" letter-spacing="1"><textPath href="#t" startOffset="50%" text-anchor="middle" '
        f'textLength="{num(tl)}" lengthAdjust="spacingAndGlyphs">{top}</textPath></text>'
        f'<text font-size="26" letter-spacing="2"><textPath href="#u" startOffset="50%" text-anchor="middle" '
        f'textLength="{num(bl)}" lengthAdjust="spacing">{bottom}</textPath></text></g>'
        f'<g transform="translate(200 202) scale(1.05)">{pictogram(pic)}</g></g>'
    )
    defs = (
        f'<path id="t" d="M{num(lx)} {num(ly)}A{r1} {r1} 0 1 1 {num(rx_)} {num(ry_)}" fill="none"/>'
        f'<path id="u" d="M{num(blx)} {num(bly)}A{r2} {r2} 0 0 0 {num(brx)} {num(bry)}" fill="none"/>'
        f'<pattern id="h" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">'
        f'<circle cx="5" cy="5" r="1.6" fill="currentColor" opacity=".28"/></pattern>'
        f'<filter id="r" x="-5%" y="-5%" width="110%" height="110%">'
        f'<feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="{index + 3}" result="w"/>'
        f'<feDisplacementMap in="SourceGraphic" in2="w" scale="3.5" result="d"/>'
        f'<feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="{index + 11}" result="n"/>'
        f'<feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 3.2 0 0 0 -.5" result="m"/>'
        f'<feComposite in="d" in2="m" operator="in"/></filter>'
        f'{body}'
    )
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 400 400" '
        f'width="400" height="400"><defs>{defs}</defs>'
        f'<g filter="url(#r)" style="mix-blend-mode:multiply" transform="rotate({rot} 200 200)">'
        f'<use href="#b" color="{ghost}" transform="translate(4 3)" opacity=".38"/>'
        f'<use href="#b" color="{color}"/></g></svg>\n'
    )


HOOD_INDEX: dict[str, int] = {}


# --------------------------------------------------------------------------------------------------
# Fallback, favicon, passport cover
# --------------------------------------------------------------------------------------------------
def passport_cover() -> str:
    cols = [PINK, SUN, CRAB, TEAL]
    petals = ""
    for i in range(9):
        ang = math.radians(-160 + i * 17.5)
        cx, cy = 300 + 205 * math.cos(ang), 330 + 205 * math.sin(ang)
        col = cols[i % 4]
        for k in range(6):
            pa = k * 60
            petals += (f'<ellipse cx="{num(cx)}" cy="{num(cy - 17)}" rx="9" ry="17" fill="{col}" '
                       f'transform="rotate({pa} {num(cx)} {num(cy)})"/>')
        petals += f'<circle cx="{num(cx)}" cy="{num(cy)}" r="7" fill="{SUN if col != SUN else PINK}"/>'
    merid = "".join(f'<ellipse cx="300" cy="330" rx="{rx}" ry="130" fill="none"/>' for rx in (50, 100))
    lat = "".join(f'<path d="M{300 - w} {330 + y}H{300 + w}"/>' for y, w in ((-70, 108), (0, 130), (70, 108)))
    pincer = ("M0 0C-30 -20 -34 -70 -10 -96C-6 -70 -2 -50 6 -42C14 -66 30 -78 40 -70C44 -40 30 -10 0 0Z")

    def claw(sx: int) -> str:
        return (f'<g transform="translate({300 + sx * 120} 705) rotate({sx * 14}) scale({sx * 1.1} 1.1)">'
                f'<path d="M0 0V-24" fill="none"/><path d="{pincer}" fill="{CRAB}"/></g>')

    stars = "".join(f'<polygon points="{pts(star_pts(x, y, 11, 4, 4))}" fill="{SUN}" stroke="none"/>'
                    for x, y in ((70, 90), (530, 90), (70, 710), (530, 710), (300, 70)))
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">'
        f'<defs><pattern id="d" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(22)">'
        f'<circle cx="6" cy="6" r="2.2" fill="{PAPER}" opacity=".16"/></pattern>'
        '<filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" '
        'numOctaves="1" seed="4"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 .95 0 0 0 0 1 0 0 0 .35 -.1"/></filter></defs>'
        f'<rect width="600" height="800" rx="26" fill="{INK}"/><rect width="600" height="800" rx="26" fill="url(#d)"/>'
        f'<rect x="28" y="28" width="544" height="744" rx="12" fill="none" stroke="{SUN}" stroke-width="4"/>'
        f'<rect x="40" y="40" width="520" height="720" rx="6" fill="none" stroke="{PINK}" stroke-width="2" '
        'stroke-dasharray="2 9" stroke-linecap="round"/>'
        '<g style="mix-blend-mode:screen" transform="translate(5 3)" opacity=".9">'
        f'<circle cx="300" cy="330" r="130" fill="{TEAL}"/>'
        f'<path d="M230 270Q260 230 300 250Q330 230 360 270Q350 310 320 300Q300 340 270 330Q240 320 230 270Z" fill="{SUN}"/>'
        f'<path d="M270 380Q300 360 330 390Q320 430 290 430Q270 420 270 380Z" fill="{SUN}"/></g>'
        f'<g fill="none" stroke="{PAPER}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">'
        f'<circle cx="300" cy="330" r="130"/>{merid}{lat}</g>'
        f'<g stroke="{PAPER}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">{petals}</g>'
        f'<g stroke="{PAPER}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">{claw(-1)}{claw(1)}</g>'
        f'<path d="M300 520V560M236 640Q270 700 300 620M364 640Q330 700 300 620" fill="none" stroke="{PAPER}" stroke-width="4"/>'
        f'<circle cx="300" cy="590" r="30" fill="{PINK}" stroke="{PAPER}" stroke-width="4"/>'
        f'<polygon points="{pts(star_pts(300, 590, 18, 7, 8))}" fill="{SUN}"/>{stars}'
        '<rect width="600" height="800" rx="26" filter="url(#n)"/></svg>\n'
    )


def favicon() -> str:
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">'
        f'<circle cx="32" cy="32" r="30" fill="{NIGHT}"/><circle cx="32" cy="32" r="27" fill="none" stroke="{SUN}" '
        'stroke-width="3"/>'
        f'<g fill="{CRAB}" stroke="{PAPER}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'
        '<path d="M20 38l-9 8M23 43l-6 9M44 38l9 8M41 43l6 9" fill="none"/>'
        '<path d="M22 36L14 28M42 36L50 28" fill="none"/>'
        '<ellipse cx="11" cy="20" rx="4.2" ry="8.5" transform="rotate(-18 11 20)"/>'
        '<ellipse cx="18" cy="20" rx="4.2" ry="8.5" transform="rotate(22 18 20)"/>'
        '<ellipse cx="53" cy="20" rx="4.2" ry="8.5" transform="rotate(18 53 20)"/>'
        '<ellipse cx="46" cy="20" rx="4.2" ry="8.5" transform="rotate(-22 46 20)"/>'
        '<ellipse cx="32" cy="40" rx="16" ry="11"/></g>'
        f'<path d="M26 31V25M38 31V25" stroke="{PAPER}" stroke-width="2" stroke-linecap="round"/>'
        f'<circle cx="26" cy="23" r="3.2" fill="{PAPER}"/><circle cx="38" cy="23" r="3.2" fill="{PAPER}"/>'
        f'<circle cx="26" cy="23" r="1.4" fill="{INK}"/><circle cx="38" cy="23" r="1.4" fill="{INK}"/></svg>\n'
    )


# --------------------------------------------------------------------------------------------------
def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def main() -> None:
    locs = json.loads((SEED / "locations.json").read_text(encoding="utf-8"))
    late = json.loads((SEED / "planted" / "late_location.json").read_text(encoding="utf-8"))
    hoods = json.loads((SEED / "neighborhoods.json").read_text(encoding="utf-8"))
    zone_by_hood = {h["slug"]: h["color_token"] for h in hoods}
    order = [h["slug"] for h in hoods]
    allocs = [*locs, *late]
    for i, loc in enumerate(allocs):
        HOOD_INDEX[loc["slug"]] = order.index(loc["neighborhood"])
        hero = loc.get("hero_image")
        if hero:
            s = S(ZONES[zone_by_hood[loc["neighborhood"]]])
            SCENES[loc["slug"]](s)
            write(PUBLIC / hero.lstrip("/"), s.render(seed=i + 1))
    for i, loc in enumerate(allocs):
        write(PUBLIC / "art" / "stamps" / f"{loc['stamp_art']}.svg", stamp(loc["slug"], i))
    fb = S(ZONES["zone-harbor"])
    fallback_scene(fb)
    write(PUBLIC / "art" / "fallback-hero.svg", fb.render(seed=99))
    write(PUBLIC / "art" / "passport-cover.svg", passport_cover())
    write(PUBLIC / "favicon.svg", favicon())
    print(f"wrote art for {len(allocs)} locations")


if __name__ == "__main__":
    main()
