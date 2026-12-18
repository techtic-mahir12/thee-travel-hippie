/**
 * Tiny geography kit shared by the Welcome globe, the static fallback globe and the 3D texture.
 * Continents are hand-simplified outlines (lng, lat): this is an illustration, not a map.
 * No dependencies, so Welcome can import it without pulling in three.js.
 */
export type Pt = [number, number]; // [lng, lat] in degrees

export const CONTINENTS: Pt[][] = [
  // North America
  [[-165, 62], [-166, 68], [-156, 71], [-141, 70], [-128, 70], [-115, 68], [-95, 68], [-85, 70], [-82, 66], [-90, 63],
    [-94, 58], [-85, 55], [-80, 52], [-78, 58], [-72, 61], [-65, 60], [-60, 55], [-56, 52], [-65, 47], [-67, 44],
    [-70, 42], [-74, 40], [-76, 37], [-76, 35], [-81, 31], [-80, 26], [-82, 26], [-84, 30], [-89, 30], [-94, 29],
    [-97, 26], [-97, 21], [-95, 18], [-91, 19], [-90, 21], [-87, 21], [-88, 16], [-84, 15], [-83, 10], [-78, 9],
    [-80, 7], [-86, 11], [-92, 14], [-98, 16], [-105, 20], [-109, 25], [-113, 31], [-117, 32], [-120, 34], [-124, 40],
    [-124, 47], [-130, 54], [-135, 58], [-145, 60], [-152, 59], [-158, 56]],
  // South America
  [[-78, 9], [-72, 12], [-62, 10], [-52, 5], [-50, 0], [-44, -2], [-35, -6], [-39, -14], [-41, -22], [-48, -26],
    [-53, -34], [-58, -38], [-65, -41], [-66, -47], [-69, -52], [-72, -54], [-75, -48], [-73, -40], [-71, -30],
    [-70, -18], [-76, -14], [-81, -5], [-80, 0], [-78, 5]],
  // Greenland
  [[-55, 60], [-45, 60], [-20, 70], [-20, 80], [-40, 83], [-65, 80], [-72, 76], [-58, 70]],
  // Eurasia
  [[-9, 37], [-9, 43], [-1, 46], [-4, 48], [2, 51], [8, 54], [9, 57], [11, 55], [14, 54], [21, 55], [23, 59], [30, 60],
    [25, 65], [21, 63], [17, 61], [12, 56], [5, 59], [5, 62], [14, 68], [25, 71], [33, 70], [41, 67], [44, 68],
    [60, 69], [70, 73], [80, 73], [100, 77], [113, 74], [130, 72], [142, 72], [160, 70], [170, 70], [180, 67],
    [180, 65], [163, 60], [156, 51], [143, 59], [135, 55], [140, 48], [131, 42], [129, 36], [126, 38], [122, 40],
    [119, 37], [122, 31], [120, 25], [110, 20], [108, 21], [106, 17], [109, 12], [105, 9], [101, 13], [100, 7],
    [103, 1], [98, 8], [98, 16], [94, 18], [92, 22], [87, 21], [80, 15], [77, 8], [73, 17], [72, 21], [67, 25],
    [57, 25], [56, 27], [50, 30], [48, 29], [51, 25], [56, 26], [59, 22], [52, 16], [43, 13], [39, 21], [35, 28],
    [34, 31], [36, 36], [30, 37], [26, 38], [26, 41], [23, 37], [21, 40], [19, 42], [13, 45], [16, 41], [18, 40],
    [16, 38], [12, 42], [8, 44], [3, 43], [0, 39], [-5, 36]],
  // Africa
  [[-17, 21], [-16, 28], [-9, 33], [-6, 36], [10, 37], [11, 33], [20, 31], [32, 31], [34, 28], [38, 20], [43, 12],
    [51, 12], [48, 5], [40, -3], [39, -10], [41, -15], [35, -24], [33, -28], [27, -34], [20, -35], [17, -30],
    [12, -17], [14, -10], [9, -1], [9, 4], [5, 6], [-3, 5], [-8, 4], [-13, 8], [-17, 14]],
  // Australia
  [[114, -22], [122, -18], [130, -12], [137, -12], [142, -11], [146, -19], [153, -26], [150, -37], [141, -38],
    [135, -34], [129, -32], [115, -34], [113, -26]],
  // Britain, Japan, Borneo, Madagascar, New Zealand, Iceland
  [[-5, 50], [1, 51], [-2, 57], [-6, 58], [-4, 54]],
  [[130, 32], [135, 34], [141, 38], [142, 44], [140, 40], [133, 36]],
  [[109, 1], [117, 7], [119, 1], [116, -4], [110, -3]],
  [[44, -25], [48, -14], [50, -15], [47, -25]],
  [[172, -41], [175, -37], [178, -38], [174, -42]],
  [[-24, 65], [-14, 66], [-14, 64], [-22, 63]],
  // Antarctica, as a band
  [[-180, -78], [-90, -75], [0, -77], [90, -74], [180, -78], [180, -90], [-180, -90]],
];

const RAD = Math.PI / 180;

/** Unit vector on the sphere for the 3D globe (matches three's SphereGeometry u/v layout). */
export function latLngToVec(lat: number, lng: number): [number, number, number] {
  const la = lat * RAD;
  const lo = lng * RAD;
  return [Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)];
}

/** Add points along long edges so the orthographic curve bends instead of cutting corners. */
function densify(poly: Pt[], step = 4): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / step));
    for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
}

export interface Ortho {
  x: number;
  y: number;
  /** cosine of the angular distance from the view centre: > 0 means the point faces the viewer. */
  facing: number;
}

/** Orthographic projection of a lng/lat around a view centre. Result in the range [-1, 1] (y points down). */
export function ortho(lng: number, lat: number, lng0: number, lat0: number): Ortho {
  const la = lat * RAD;
  const dl = (lng - lng0) * RAD;
  const la0 = lat0 * RAD;
  const x = Math.cos(la) * Math.sin(dl);
  const y = Math.cos(la0) * Math.sin(la) - Math.sin(la0) * Math.cos(la) * Math.cos(dl);
  const facing = Math.sin(la0) * Math.sin(la) + Math.cos(la0) * Math.cos(la) * Math.cos(dl);
  return { x, y: -y, facing };
}

/** SVG path data for every continent, seen from (lng0, lat0), on a disc of radius r centred on (cx, cy). */
export function landPath(lng0: number, lat0: number, r: number, cx: number, cy: number): string {
  let d = "";
  for (const poly of CONTINENTS) {
    const pts = densify(poly);
    const proj = pts.map(([lng, lat]) => ortho(lng, lat, lng0, lat0));
    if (!proj.some((p) => p.facing > 0)) continue;
    d += proj
      .map((p, i) => {
        let { x, y } = p;
        if (p.facing <= 0) {
          // Far side: slide the point to the limb so the shape closes along the edge of the disc.
          const len = Math.hypot(x, y) || 1;
          x /= len;
          y /= len;
        }
        return `${i === 0 ? "M" : "L"}${(cx + x * r).toFixed(1)} ${(cy + y * r).toFixed(1)}`;
      })
      .join("") + "Z";
  }
  return d;
}
