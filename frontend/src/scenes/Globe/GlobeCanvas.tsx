import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { AdditiveBlending, BackSide, BufferGeometry, Color, Float32BufferAttribute, Group, Vector3 } from "three";

import type { City } from "../../types";
import { latLngToVec } from "./geo";
import { makeCloudTexture, makeEarthTexture } from "./textures";

/** Mutable interaction state. Lives in a ref so nothing re-renders per frame. */
export interface Ctl {
  ry: number;
  rx: number;
  vy: number;
  vx: number;
  dragging: boolean;
  hovering: boolean;
  lastInput: number;
  zoom: number;
  zoomTarget: number;
  /** Camera distance override while flying into a city (absolute units). */
  flyDistance: number | null;
  fly: null | { t0: number; dur: number; ry0: number; ry1: number; rx0: number; rx1: number; z0: number; z1: number };
  /** Ease toward this orientation (set when a pin takes keyboard focus). */
  focus: null | { ry: number; rx: number };
  pinFade: number;
}

export const ZOOM_MIN = 0.45;
export const ZOOM_MAX = 1.15;
export const ZOOM_START = 0.68;
/** Landscape screens have room for the whole disc, so start a little wider. */
export const ZOOM_START_WIDE = 0.82;
const FOV = 35;
const TAU = Math.PI * 2;
/**
 * Product decision: the earth holds still. It opens facing Baltimore with the pins in front, and nothing spins it
 * (no idle drift, no drag, wheel or pinch). Set to true to get the spin-and-zoom globe back. The cloud layer keeps
 * drifting either way (spec: drifting clouds).
 */
export const GLOBE_SPINS = false;

/** Browsers under automation (tests, screenshots) get no idle drift so pins hold still while being clicked. */
const AUTOMATED = typeof navigator !== "undefined" && navigator.webdriver === true;

/** Orientation (spin, tilt) that brings a lat/lng to the middle of the view. */
export function facing(lat: number, lng: number, tiltFactor = 0.75) {
  return { ry: -Math.PI / 2 - (lng * Math.PI) / 180, rx: ((lat * Math.PI) / 180) * tiltFactor };
}

/** Shortest signed angle from a to b. */
function angleDelta(a: number, b: number) {
  return ((((b - a) % TAU) + Math.PI * 3) % TAU) - Math.PI;
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const GLOBE_VERT = /* glsl */ `
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main() {
  vUv = uv;
  vN = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;

const GLOBE_FRAG = /* glsl */ `
uniform sampler2D map; uniform vec3 sunDir; uniform vec3 shade; uniform vec3 warm; uniform vec3 rim;
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main() {
  vec3 base = texture2D(map, vUv).rgb;
  vec3 n = normalize(vN);
  float l = dot(n, sunDir);
  float lit = smoothstep(-0.3, 0.5, l);
  vec3 col = mix(base * shade, base, lit);
  float term = exp(-pow((l - 0.02) / 0.2, 2.0));
  col += warm * term * 0.28;
  float f = pow(1.0 - max(dot(n, vV), 0.0), 3.0);
  col += rim * f * 0.5;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

const ATMO_VERT = /* glsl */ `
varying vec3 vN;
void main() {
  vN = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const ATMO_FRAG = /* glsl */ `
uniform vec3 glow; varying vec3 vN;
void main() {
  float i = pow(max(0.74 - dot(vN, vec3(0.0, 0.0, 1.0)), 0.0), 3.0);
  gl_FragColor = vec4(glow * i * 0.6, i * 0.6);
  #include <colorspace_fragment>
}`;

function Stars() {
  const geo = useMemo(() => {
    const g = new BufferGeometry();
    const n = 420;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const paper = new Color("#efe9f6");
    const sun = new Color("#f7b32b");
    const pink = new Color("#f2527d");
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1;
      const a = rnd() * TAU;
      const r = 22 + rnd() * 10;
      const k = Math.sqrt(1 - u * u);
      pos.set([r * k * Math.cos(a), r * u, r * k * Math.sin(a)], i * 3);
      const c = rnd() > 0.86 ? (rnd() > 0.5 ? sun : pink) : paper;
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("position", new Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new Float32BufferAttribute(col, 3));
    return g;
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <points geometry={geo}>
      <pointsMaterial size={2.2} sizeAttenuation={false} vertexColors transparent opacity={0.85} depthWrite={false} />
    </points>
  );
}

interface WorldProps {
  ctl: MutableRefObject<Ctl>;
  cities: City[];
  pinRefs: MutableRefObject<Record<string, HTMLButtonElement | null>>;
  reduced: boolean;
  lowEnd: boolean;
  onReady: () => void;
}

function World({ ctl, cities, pinRefs, reduced, lowEnd, onReady }: WorldProps) {
  const group = useRef<Group>(null);
  const clouds = useRef<Group>(null);
  const frames = useRef(0);
  const perf = useRef({ n: 0, t: 0 });
  const pos = useRef(new Float32Array(Math.max(cities.length, 1) * 3));
  if (pos.current.length < cities.length * 3) pos.current = new Float32Array(cities.length * 3);
  const { gl } = useThree();

  const earth = useMemo(() => makeEarthTexture(lowEnd ? 1024 : 2048), [lowEnd]);
  const cloudTex = useMemo(() => makeCloudTexture(lowEnd ? 512 : 1024), [lowEnd]);
  useEffect(
    () => () => {
      earth.dispose();
      cloudTex.dispose();
    },
    [earth, cloudTex],
  );

  const uniforms = useMemo(
    () => ({
      map: { value: earth },
      sunDir: { value: new Vector3(-0.62, 0.28, 0.74).normalize() },
      shade: { value: new Color("#5a3f86") },
      warm: { value: new Color("#f2527d") },
      rim: { value: new Color("#f7b32b") },
    }),
    [earth],
  );
  const atmo = useMemo(() => ({ glow: { value: new Color("#f2527d") } }), []);

  const pinVecs = useMemo(() => cities.map((c) => new Vector3(...latLngToVec(c.lat, c.lng)).multiplyScalar(1.004)), [cities]);
  const tmp = useMemo(() => ({ w: new Vector3(), v: new Vector3(), p: new Vector3(), n: new Vector3() }), []);

  useEffect(() => {
    // Release GPU memory when the scene goes away.
    return () => gl.renderLists.dispose();
  }, [gl]);

  useFrame((state, rawDt) => {
    // Real elapsed time (capped), so a slow GPU still settles on schedule instead of crawling.
    const dt = Math.min(rawDt, 0.25);
    const c = ctl.current;
    const now = performance.now();
    const aspect = state.size.width / state.size.height;
    const base = 1.2 / (Math.tan((FOV * Math.PI) / 360) * Math.min(1, aspect));

    if (c.fly) {
      const p = Math.min(1, (now - c.fly.t0) / c.fly.dur);
      const e = easeInOut(p);
      c.ry = c.fly.ry0 + angleDelta(c.fly.ry0, c.fly.ry1) * e;
      c.rx = c.fly.rx0 + (c.fly.rx1 - c.fly.rx0) * e;
      c.flyDistance = c.fly.z0 + (c.fly.z1 - c.fly.z0) * e;
      c.pinFade = 1 - Math.min(1, p * 2.5);
    } else {
      if (!c.dragging) {
        c.ry += c.vy * dt;
        c.rx += c.vx * dt;
        const damp = Math.exp(-dt * 2.6);
        c.vy *= damp;
        c.vx *= damp;
        if (Math.abs(c.vy) < 0.002) c.vy = 0;
        if (Math.abs(c.vx) < 0.002) c.vx = 0;
        if (c.focus) {
          const k = 1 - Math.exp(-dt * 7);
          c.ry += angleDelta(c.ry, c.focus.ry) * k;
          c.rx += (c.focus.rx - c.rx) * k;
          if (Math.abs(angleDelta(c.ry, c.focus.ry)) < 0.002 && Math.abs(c.focus.rx - c.rx) < 0.002) {
            c.ry = c.focus.ry;
            c.rx = c.focus.rx;
            c.focus = null;
          }
        } else if (GLOBE_SPINS && !reduced && !AUTOMATED && !c.hovering && now - c.lastInput > 5000) {
          c.ry += 0.045 * dt; // idle drift
        }
      }
      c.rx = Math.max(-1.15, Math.min(1.15, c.rx));
      c.zoom += (c.zoomTarget - c.zoom) * (1 - Math.exp(-dt * 6));
      if (Math.abs(c.zoomTarget - c.zoom) < 0.0004) c.zoom = c.zoomTarget;
    }

    const dist = c.flyDistance ?? base * c.zoom;
    state.camera.position.set(0, 0, dist);
    state.camera.lookAt(0, 0, 0);

    const g = group.current;
    if (g) {
      g.rotation.set(c.rx, c.ry, 0);
      g.updateMatrixWorld();
    }
    if (clouds.current && !reduced) clouds.current.rotation.y += dt * 0.018;

    // Project each pin onto the screen and move its HTML button there (no React involved).
    const { width, height } = state.size;
    const n = cities.length;
    if (g) {
      for (let i = 0; i < n; i++) {
        tmp.w.copy(pinVecs[i]).applyMatrix4(g.matrixWorld);
        tmp.v.copy(state.camera.position).sub(tmp.w).normalize();
        pos.current[i * 3 + 2] = tmp.n.copy(tmp.w).normalize().dot(tmp.v);
        tmp.p.copy(tmp.w).project(state.camera);
        pos.current[i * 3] = (tmp.p.x * 0.5 + 0.5) * width;
        pos.current[i * 3 + 1] = (-tmp.p.y * 0.5 + 0.5) * height;
      }
      for (let i = 0; i < n; i++) {
        const el = pinRefs.current[cities[i].slug];
        if (!el) continue;
        const x = pos.current[i * 3];
        const y = pos.current[i * 3 + 1];
        // Touch target: 44px, shrunk (round, centred) only as far as needed that a neighbour's centre is never
        // inside it, so every pin stays tappable when cities sit close together.
        let nearest = Infinity;
        for (let j = 0; j < n; j++) {
          if (j !== i && pos.current[j * 3 + 2] > 0.08) {
            nearest = Math.min(nearest, Math.hypot(x - pos.current[j * 3], y - pos.current[j * 3 + 1]));
          }
        }
        const size = Math.round(Math.max(26, Math.min(44, nearest * 1.8)));
        const vis = Math.max(0, Math.min(1, (pos.current[i * 3 + 2] - 0.08) * 6)) * c.pinFade;
        el.style.width = el.style.height = `${size}px`;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
        el.style.opacity = vis.toFixed(2);
        el.style.pointerEvents = vis > 0.5 && !c.fly ? "auto" : "none";
      }
    }

    if (frames.current < 3 && ++frames.current === 3) onReady();

    // Slow device? Drop to 1x pixel ratio once, after a short sample.
    perf.current.n++;
    perf.current.t += rawDt;
    if (perf.current.n === 40) {
      if (perf.current.t / 40 > 0.045) state.setDpr(1);
    }
  });

  return (
    <>
      <color attach="background" args={["#170d28"]} />
      <Stars />
      <group ref={group}>
        <mesh>
          <sphereGeometry args={[1, lowEnd ? 64 : 96, lowEnd ? 40 : 64]} />
          <shaderMaterial vertexShader={GLOBE_VERT} fragmentShader={GLOBE_FRAG} uniforms={uniforms} />
        </mesh>
      </group>
      <group ref={clouds}>
        <mesh scale={1.018}>
          <sphereGeometry args={[1, 48, 32]} />
          <meshBasicMaterial map={cloudTex} transparent opacity={0.34} depthWrite={false} />
        </mesh>
      </group>
      <mesh scale={1.16}>
        <sphereGeometry args={[1, 48, 32]} />
        <shaderMaterial
          vertexShader={ATMO_VERT}
          fragmentShader={ATMO_FRAG}
          uniforms={atmo}
          side={BackSide}
          blending={AdditiveBlending}
          transparent
          depthWrite={false}
        />
      </mesh>
    </>
  );
}

export interface GlobeCanvasProps extends WorldProps {
  onLost: () => void;
}

/** The r3f canvas. Rendered inside an element the scene sizes; aria-hidden because pins are real buttons. */
export default function GlobeCanvas({ onLost, ...world }: GlobeCanvasProps) {
  return (
    <Canvas
      aria-hidden
      dpr={[1, world.lowEnd ? 1.5 : 2]}
      camera={{ fov: FOV, near: 0.1, far: 80, position: [0, 0, 6] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          onLost();
        });
      }}
    >
      <World {...world} />
    </Canvas>
  );
}
