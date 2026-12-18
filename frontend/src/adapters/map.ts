/**
 * MapAdapter (spec, architecture): how a location becomes a spot on a map.
 *
 * Today: the illustrated SVG city map, where every location carries hand-placed `map_x` / `map_y` in a shared
 * 1000x800 viewBox. Later: MapLibre GL street tiles, if the client wants real streets; that adapter would
 * project `lat` / `lng` instead. Screens place pins only through `mapAdapter.project`, so the swap is one file.
 */
export interface MapPoint {
  map_x: number;
  map_y: number;
  lat: number;
  lng: number;
}

export interface MapAdapter {
  kind: "illustrated-svg" | "tiles";
  /** Size of the coordinate space `project` returns values in. */
  viewBox: { width: number; height: number };
  project(point: Pick<MapPoint, "map_x" | "map_y"> & Partial<MapPoint>): { x: number; y: number };
}

export const illustratedMapAdapter: MapAdapter = {
  kind: "illustrated-svg",
  viewBox: { width: 1000, height: 800 },
  project: (p) => ({ x: p.map_x, y: p.map_y }),
};

/** The adapter in use. Change this one line to switch map styles. */
export const mapAdapter: MapAdapter = illustratedMapAdapter;
