/**
 * The OpenWard 3D world, as one cloud of glowing points. Everything is drawn from formulas in this file
 * (no model files, no textures, no libraries), so the whole world is a few kilobytes and works offline.
 *
 * Each "station" is one chapter of the landing page. The camera flies from station to station as the
 * reader scrolls. The look is a clinical one: points sampled on surfaces, like a 3D scan on a dark
 * monitor, in white and clinical blue, with arteries in muted red and veins in blue by the usual
 * anatomical teaching convention. The shapes are simplified teaching illustrations, not exact anatomy.
 * The ECG trace is the one exact part: it comes from the app's own tested ECG generator.
 */

/** Per point: x, y, z, r, g, b, a, size, kind, seed. */
export const STRIDE = 10;

/** How the vertex shader moves a point. */
export const KIND = { still: 0, beat: 1, sweep: 2, twinkle: 3, drip: 4, orbit: 5, turn: 6 } as const;

export interface Station { id: string; center: [number, number, number]; camera: [number, number, number] }

/** Station order matches the chapters on the page, top to bottom. */
export const STATIONS: Station[] = [
  { id: "hero", center: [0, 0, 0], camera: [0, 0.3, 9] },
  { id: "ecg", center: [0, 0, -34], camera: [-2.5, 1.2, -21] },
  { id: "calculators", center: [0, 0, -70], camera: [3, 1.2, -57] },
  { id: "cases", center: [0, 0, -104], camera: [-2.5, 0.8, -95] },
  { id: "antibiotics", center: [0, 0, -138], camera: [2, 2.2, -128] },
  { id: "fluids", center: [0, 0, -172], camera: [-1.5, 0.8, -162] },
  { id: "study", center: [0, 0, -206], camera: [-3, 1.8, -196] },
  { id: "ai", center: [0, 0, -240], camera: [0, 1, -230] },
];

export const ECG_SPAN = 28; // the trace runs x = -14 .. 14 around the ECG station
export const ECG_POINTS = 1400;

type RGB = [number, number, number];
type V3 = [number, number, number];
/** A restrained clinical palette: no pinks, no purples. */
export const COLORS: Record<string, RGB> = {
  white: [0.86, 0.92, 1.0],
  blue: [0.32, 0.56, 1.0],
  steel: [0.52, 0.64, 0.82],
  artery: [0.9, 0.36, 0.34],
  vein: [0.36, 0.5, 1.0],
  monitor: [0.36, 0.96, 0.56],
  agar: [0.92, 0.82, 0.58],
};

/** Small seeded generator so the world is the same on every load (and in tests). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const add3 = (a: number[], b: number[]): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub3 = (a: number[], b: number[]): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul3 = (a: number[], k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const len3 = (a: number[]) => Math.hypot(a[0], a[1], a[2]);
const norm3 = (a: number[]): V3 => mul3(a, 1 / (len3(a) || 1));
const cross3 = (a: number[], b: number[]): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Two unit vectors at right angles to d (and to each other). */
function frame(d: V3): [V3, V3] {
  const ref: V3 = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = norm3(cross3(d, ref));
  return [u, cross3(d, u)];
}

class Cloud {
  data: number[] = [];
  constructor(private r: () => number) {}
  get count() { return this.data.length / STRIDE; }
  add(x: number, y: number, z: number, c: RGB, a: number, size: number, kind: number) {
    this.data.push(x, y, z, c[0], c[1], c[2], Math.min(1, Math.max(0.01, a)), size, kind, this.r());
  }
  addP(p: number[], c: RGB, a: number, size: number, kind: number) { this.add(p[0], p[1], p[2], c, a, size, kind); }
  line(p: number[], q: number[], n: number, c: RGB, a: number, size: number, kind: number) {
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      this.add(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t, c, a, size, kind);
    }
  }
}

/**
 * A tapered body along an axis from base to apex, like a ventricle: round at the base, narrowing to a
 * blunt point. `flat` squashes it front to back. Returns a surface sampler and an inside test.
 */
export function taperedBody(base: V3, apex: V3, radius: number, flat = 1) {
  const axis = sub3(apex, base), L = len3(axis), d = norm3(axis);
  const [u, v] = frame(d);
  const prof = (s: number) => radius * Math.sqrt(Math.max(0, 1 - s ** 2.4)) * (1 + 0.18 * (1 - s) * s);
  const at = (s: number, ang: number, k = 1): V3 => {
    const rr = prof(s) * k;
    const off = add3(mul3(u, Math.cos(ang) * rr), mul3(v, Math.sin(ang) * rr * flat));
    return add3(add3(base, mul3(d, s * L)), off);
  };
  const inside = (p: number[]) => {
    const w = sub3(p, base), s = dot3(w, d) / L;
    if (s < 0 || s > 1) return false;
    const a = dot3(w, u), b = dot3(w, v) / flat;
    return Math.hypot(a, b) < prof(s) * 0.97;
  };
  return { at, inside, prof, d, u, v, L };
}

/** Points around a tube that follows a polyline (vessels, tubing). */
function tube(c: Cloud, r: () => number, path: number[][], radius: number | ((t: number) => number), n: number, col: RGB, a: number, size: number, kind: number, skip?: (p: V3) => boolean) {
  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i < path.length; i++) { total += len3(sub3(path[i], path[i - 1])); seg.push(total); }
  for (let k = 0; k < n; k++) {
    const t = r() * total;
    let i = seg.findIndex((s) => s >= t);
    if (i < 0) i = seg.length - 1;
    const s0 = i ? seg[i - 1] : 0, f = (t - s0) / (seg[i] - s0 || 1);
    const p0 = path[i], p1 = path[i + 1];
    const centre = add3(p0, mul3(sub3(p1, p0), f));
    const [u, v] = frame(norm3(sub3(p1, p0)));
    const ang = r() * Math.PI * 2, rad = typeof radius === "number" ? radius : radius(t / total);
    const p = add3(centre, add3(mul3(u, Math.cos(ang) * rad), mul3(v, Math.sin(ang) * rad)));
    if (skip?.(p)) continue;
    c.addP(p, col, a, size, kind);
  }
}

/** A smooth path through control points (Catmull-Rom), as a polyline of `n` segments. */
export function smoothPath(pts: number[][], n: number): V3[] {
  const out: V3[] = [];
  const k = pts.length - 1;
  for (let i = 0; i <= n; i++) {
    const f = (i / n) * k, j = Math.min(Math.floor(f), k - 1), t = f - j;
    const P = (m: number) => pts[Math.min(Math.max(m, 0), k)];
    out.push([0, 1, 2].map((d) => {
      const p0 = P(j - 1)[d], p1 = P(j)[d], p2 = P(j + 1)[d], p3 = P(j + 2)[d];
      return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
    }) as V3);
  }
  return out;
}

type Paint<T> = T | ((p: V3, nrm: V3) => T);
/** Points on an ellipsoid surface, optionally culled. */
function ellipsoid(c: Cloud, r: () => number, centre: number[], ax: V3, n: number, col: Paint<RGB>, a: Paint<number>, size: number, kind: number, keep?: (p: V3, nrm: V3) => boolean) {
  for (let i = 0; i < n; i++) {
    const uu = r() * Math.PI * 2, vv = Math.acos(2 * r() - 1);
    const nrm: V3 = [Math.sin(vv) * Math.cos(uu), Math.cos(vv), Math.sin(vv) * Math.sin(uu)];
    const p: V3 = [centre[0] + nrm[0] * ax[0], centre[1] + nrm[1] * ax[1], centre[2] + nrm[2] * ax[2]];
    if (keep && !keep(p, nrm)) continue;
    c.addP(p, typeof col === "function" ? col(p, nrm) : col, typeof a === "function" ? a(p, nrm) : a, size, kind);
  }
}

/**
 * The hero: an anterior view of the heart and great vessels, as a scan-style point surface.
 * Patient's left is the viewer's right, so the apex points down and to the right.
 * Exported so a test can check the layout (apex low and to the right, great vessels on top).
 */
export function heartParts(o: number[]) {
  const P = (x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y - 0.4, o[2] + z];
  return {
    apex: P(1.05, -1.95, 0.25),
    lv: taperedBody(P(0.25, 0.35, -0.35), P(1.05, -1.95, 0.25), 1.15, 0.92),
    rv: taperedBody(P(-0.45, 0.3, 0.35), P(0.55, -1.55, 0.62), 0.98, 0.72),
    ra: { c: P(-1.1, 0.7, 0.05), ax: [0.5, 0.62, 0.46] as V3 },
    la: { c: P(0.35, 0.95, -0.75), ax: [0.7, 0.5, 0.55] as V3 },
    auricle: { c: P(0.95, 0.95, 0.25), ax: [0.32, 0.2, 0.26] as V3 },
    aorta: smoothPath([P(-0.1, 0.55, 0.05), P(-0.25, 1.55, 0.25), P(-0.1, 2.35, 0.05), P(0.45, 2.55, -0.45), P(0.95, 2.2, -0.9), P(1.0, 1.0, -1.1), P(0.95, -1.2, -1.15)], 60),
    branches: [
      [P(-0.05, 2.45, -0.05), P(-0.35, 3.25, 0.0)],
      [P(0.32, 2.62, -0.35), P(0.3, 3.35, -0.35)],
      [P(0.68, 2.5, -0.62), P(0.95, 3.25, -0.7)],
    ],
    pulmonary: smoothPath([P(0.15, 0.75, 0.55), P(0.35, 1.5, 0.45), P(0.45, 1.95, 0.05)], 30),
    pulmonaryLeft: smoothPath([P(0.45, 1.95, 0.05), P(0.95, 2.0, -0.15), P(1.6, 1.85, -0.4)], 20),
    pulmonaryRight: smoothPath([P(0.45, 1.95, 0.05), P(-0.3, 1.95, -0.55), P(-1.3, 1.8, -0.6)], 24),
    svc: [P(-1.05, 1.1, 0.0), P(-1.05, 3.0, -0.05)] as V3[],
    ivc: [P(-0.95, 0.25, -0.25), P(-0.95, -0.8, -0.35)] as V3[],
  };
}

/**
 * Lead II samples (mV) for the ECG station, or a flat line before a rhythm is chosen.
 * Returned as ECG_POINTS heights spread evenly over ECG_SPAN.
 */
export function resampleTrace(mv: ArrayLike<number> | null): Float32Array {
  const out = new Float32Array(ECG_POINTS);
  if (!mv || mv.length < 2) return out;
  for (let i = 0; i < ECG_POINTS; i++) {
    const f = (i / (ECG_POINTS - 1)) * (mv.length - 1);
    const j = Math.floor(f), k = Math.min(j + 1, mv.length - 1);
    out[i] = mv[j] + (mv[k] - mv[j]) * (f - j);
  }
  return out;
}

export interface Built { data: Float32Array; count: number; ecgStart: number }

/**
 * Builds the world. `detail` scales the point counts (1 on a laptop, about 0.5 on a phone).
 * `calculators` is the number of calculator cards to draw in the helix.
 */
export function buildWorld(detail: number, calculators: number, trace: Float32Array): Built {
  const r = rng(20261215);
  const c = new Cloud(r);
  const n = (k: number) => Math.max(8, Math.round(k * detail));
  const [S0, S1, S2, S3, S4, S5, S6, S7] = STATIONS.map((s) => s.center);

  // ---- faint dust along the whole flight path, for depth ----
  for (let i = 0; i < n(2600); i++) {
    const z = 14 - r() * 270, ang = r() * Math.PI * 2, rad = 7 + r() * 22;
    c.add(Math.cos(ang) * rad, Math.sin(ang) * rad * 0.6, z, r() < 0.3 ? COLORS.blue : COLORS.white, 0.1 + r() * 0.18, 1 + r() * 1.5, KIND.twinkle);
  }

  // ---- 0 hero: the heart and great vessels ----
  {
    const H = heartParts(S0);
    const dim = (base: RGB, k: number): RGB => [base[0] * k, base[1] * k, base[2] * k];
    // the ventricles contract (beat) and turn; everything else only turns with them
    const body = (b: ReturnType<typeof taperedBody>, count: number, col: RGB, cull: (p: V3) => boolean) => {
      for (let i = 0; i < count; i++) {
        const s = Math.pow(r(), 0.8), ang = r() * Math.PI * 2;
        if (r() > b.prof(s) / 1.25 + 0.15) continue; // fewer points where the body is narrow
        const p = b.at(s, ang);
        if (cull(p)) continue;
        c.addP(p, col, 0.2 + 0.1 * r(), 1.7 + r(), KIND.beat);
      }
    };
    body(H.lv, n(6800), COLORS.white, (p) => H.rv.inside(p));
    body(H.rv, n(5200), dim(COLORS.white, 0.85), (p) => H.lv.inside(p));
    const inVent = (p: V3) => H.lv.inside(p) || H.rv.inside(p);
    ellipsoid(c, r, H.ra.c, H.ra.ax, n(2000), COLORS.steel, 0.16, 1.6, KIND.turn, (p) => !inVent(p));
    ellipsoid(c, r, H.la.c, H.la.ax, n(1800), COLORS.steel, 0.16, 1.7, KIND.turn, (p) => !inVent(p));
    ellipsoid(c, r, H.auricle.c, H.auricle.ax, n(500), COLORS.steel, 0.24, 1.6, KIND.turn);
    // great vessels: arteries muted red, veins and the pulmonary trunk blue
    tube(c, r, H.aorta, (t) => 0.38 - 0.08 * t, n(3000), COLORS.artery, 0.34, 1.7, KIND.turn, inVent);
    for (const b of H.branches) tube(c, r, b, 0.13, n(500), COLORS.artery, 0.38, 1.5, KIND.turn);
    tube(c, r, H.pulmonary, 0.34, n(1800), COLORS.vein, 0.32, 1.7, KIND.turn, inVent);
    tube(c, r, H.pulmonaryLeft, 0.2, n(700), COLORS.vein, 0.34, 1.6, KIND.turn);
    tube(c, r, H.pulmonaryRight, 0.2, n(800), COLORS.vein, 0.34, 1.6, KIND.turn);
    tube(c, r, H.svc, 0.28, n(1100), COLORS.vein, 0.32, 1.6, KIND.turn);
    tube(c, r, H.ivc, 0.27, n(700), COLORS.vein, 0.3, 1.6, KIND.turn);
    // coronary arteries in their grooves: the anterior interventricular (LAD) and the right coronary
    const lad: V3[] = [];
    for (let i = 0; i <= 40; i++) lad.push(H.lv.at(0.05 + (i / 40) * 0.88, Math.PI * 0.62, 1.04));
    tube(c, r, lad, 0.045, n(700), COLORS.artery, 0.75, 1.8, KIND.beat);
    const rca: V3[] = [];
    for (let i = 0; i <= 30; i++) rca.push(H.rv.at(0.12 + 0.05 * Math.sin(i / 10), Math.PI * (0.9 + (i / 30) * 0.9), 1.05));
    tube(c, r, rca, 0.045, n(500), COLORS.artery, 0.7, 1.8, KIND.beat);
  }

  // ---- 1 ECG: monitor graticule (small squares faint, large squares brighter) plus the live trace ----
  for (let gx = -14; gx <= 14; gx += 0.5) for (let gy = -3; gy <= 3; gy += 0.5) {
    const major = Math.abs(gx % 2.5) < 1e-6 && Math.abs(gy % 2.5) < 1e-6;
    c.add(S1[0] + gx, S1[1] + gy, S1[2] - 0.4, COLORS.monitor, major ? 0.4 : 0.12, major ? 2 : 1.4, KIND.still);
  }
  for (let gx = -12.5; gx <= 12.5; gx += 2.5) c.line([S1[0] + gx, S1[1] - 3, S1[2] - 0.42], [S1[0] + gx, S1[1] + 3, S1[2] - 0.42], n(60), COLORS.monitor, 0.12, 1.2, KIND.still);

  // ---- 2 calculators: a helix of result cards, one per calculator ----
  for (let i = 0; i < calculators; i++) {
    const ang = i * 0.62, y = (i - calculators / 2) * 0.2, R = 6;
    const cx = S2[0] + Math.cos(ang) * R, cz = S2[2] + Math.sin(ang) * R;
    const tx = -Math.sin(ang), tz = Math.cos(ang); // tangent: the card faces outward
    const w = 0.8, hgt = 0.5;
    const at = (u: number, v: number) => [cx + tx * u, S2[1] + y + v, cz + tz * u];
    const pts = [at(-w, -hgt), at(w, -hgt), at(w, hgt), at(-w, hgt)];
    const col = i % 7 === 0 ? COLORS.white : COLORS.blue;
    for (let e = 0; e < 4; e++) c.line(pts[e], pts[(e + 1) % 4], n(22), col, 0.55, 2, KIND.still);
    // a title line, two input lines and a result line, like the app's own result card
    c.line(at(-0.65, 0.3), at(0.2, 0.3), n(12), COLORS.white, 0.6, 1.7, KIND.still);
    c.line(at(-0.65, 0.08), at(0.55, 0.08), n(12), COLORS.steel, 0.35, 1.5, KIND.still);
    c.line(at(-0.65, -0.08), at(0.4, -0.08), n(12), COLORS.steel, 0.35, 1.5, KIND.still);
    c.line(at(-0.65, -0.3), at(-0.05, -0.3), n(8), COLORS.monitor, 0.8, 2.4, KIND.twinkle);
  }

  // ---- 3 neurology: a lateral view of the brain, with brainstem and cerebellum ----
  {
    const o = S3;
    // the long axis runs front (-x) to back (+x); the hemispheres sit either side of z = 0
    const folds = (p: V3) => Math.sin(p[0] * 5.1 + Math.sin(p[1] * 4.3) * 1.6) + Math.sin(p[1] * 5.7 + Math.cos(p[2] * 4.1) * 1.4) + Math.sin(p[2] * 4.9 + Math.sin(p[0] * 3.7) * 1.2);
    const gyri = (p: V3) => 0.12 + (folds(p) > 0.6 ? 0.13 : 0);
    const sylvian = (p: V3) => { // the lateral fissure, running up and back from the temporal pole
      const x = p[0] - o[0], y = p[1] - o[1];
      return Math.abs(y - (-0.35 + 0.42 * (x + 1.2))) < 0.09 && x > -1.3 && x < 0.9;
    };
    for (const side of [-1, 1]) {
      ellipsoid(c, r, [o[0], o[1] + 0.15, o[2] + side * 1.0], [2.35, 1.6, 1.05], n(5200),
        (_, nrm) => (nrm[2] * side < -0.6 ? COLORS.steel : COLORS.white), gyri, 1.7, KIND.still,
        (p, nrm) => nrm[2] * side > -0.85 && !sylvian(p) && p[1] - o[1] > -1.25 && !(p[1] - o[1] < -0.95 && p[0] - o[0] > 0.9));
      ellipsoid(c, r, [o[0] - 0.3, o[1] - 0.72, o[2] + side * 1.12], [1.4, 0.62, 0.82], n(1800), COLORS.white, gyri, 1.7, KIND.still,
        (p) => !sylvian(p) && p[1] - o[1] < -0.32); // temporal lobe
      ellipsoid(c, r, [o[0] + 1.75, o[1] - 1.3, o[2] + side * 0.62], [0.85, 0.55, 0.72], n(1500), COLORS.steel,
        (p) => (Math.sin((p[1] - o[1]) * 38) > 0.2 ? 0.3 : 0.08), 1.6, KIND.still); // cerebellum and its folia
    }
    tube(c, r, [[o[0] + 0.95, o[1] - 0.8, o[2]], [o[0] + 1.05, o[1] - 1.7, o[2]], [o[0] + 1.15, o[1] - 2.7, o[2]]], (t) => 0.36 - 0.1 * t, n(1400), COLORS.steel, 0.24, 1.6, KIND.still);
    for (let i = 0; i < n(240); i++) { // sparse active points, as on a functional scan
      const uu = r() * Math.PI * 2, vv = Math.acos(2 * r() - 1), side = r() < 0.5 ? -1 : 1;
      c.add(o[0] + Math.sin(vv) * Math.cos(uu) * 2.3, o[1] + 0.15 + Math.cos(vv) * 1.55, o[2] + side * (1.0 + Math.abs(Math.sin(vv) * Math.sin(uu)) * 1.02), COLORS.blue, 0.9, 3, KIND.twinkle);
    }
  }

  // ---- 4 antibiotics: a disk diffusion plate, with clear zones round the antibiotic disks ----
  {
    const tilt = 0.75; // the plate leans back toward the camera
    const P = (u: number, v: number, h = 0): V3 => [S4[0] + u, S4[1] + v * Math.cos(tilt) + h * Math.sin(tilt), S4[2] - v * Math.sin(tilt) + h * Math.cos(tilt)];
    const R = 4.2;
    for (let i = 0; i < n(700); i++) { const a = r() * Math.PI * 2; c.addP(P(Math.cos(a) * R, Math.sin(a) * R, r() * 0.45), COLORS.white, 0.32, 1.6, KIND.still); }
    for (let i = 0; i < n(500); i++) { const a = (i / n(500)) * Math.PI * 2; c.addP(P(Math.cos(a) * R * 1.03, Math.sin(a) * R * 1.03, 0.5), COLORS.white, 0.45, 1.8, KIND.still); }
    // six disks: [angle, distance from centre, zone radius]; the zones differ, as on a real plate
    const centres = ([[0.3, 2.5, 1.25], [1.35, 2.5, 0.6], [2.4, 2.5, 1.0], [3.45, 2.5, 0.48], [4.5, 2.5, 0.9], [5.55, 2.5, 1.12]] as const)
      .map(([a, d, z]) => [Math.cos(a) * d, Math.sin(a) * d, z]);
    for (let i = 0; i < n(9000); i++) { // the bacterial lawn on the agar, absent inside each zone
      const a = r() * Math.PI * 2, rad = Math.sqrt(r()) * (R - 0.08), u = Math.cos(a) * rad, v = Math.sin(a) * rad;
      if (centres.some(([du, dv, z]) => Math.hypot(u - du, v - dv) < z)) continue;
      c.addP(P(u, v, 0.02), COLORS.agar, 0.12 + 0.08 * r(), 1.5, KIND.still);
    }
    for (const [du, dv, z] of centres) {
      for (let i = 0; i < n(220); i++) { const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * 0.32; c.addP(P(du + Math.cos(a) * rr, dv + Math.sin(a) * rr, 0.06), COLORS.white, 0.7, 1.8, KIND.still); }
      for (let i = 0; i < n(Math.round(90 * z)); i++) { const a = r() * Math.PI * 2; c.addP(P(du + Math.cos(a) * z, dv + Math.sin(a) * z, 0.03), COLORS.agar, 0.45, 1.6, KIND.still); }
    }
  }

  // ---- 5 fluids: an infusion bag with volume marks, drip chamber, drops and giving set ----
  {
    const o: V3 = [S5[0] - 1.2, S5[1] + 0.7, S5[2]];
    const W = 1.25, top = 2.0, bottom = -1.9, depth = 0.38, level = 0.95;
    const halfW = (y: number) => W * (1 - 0.18 * Math.max(0, (y - 1.3) / 0.7) ** 2 - 0.18 * Math.max(0, (-1.3 - y) / 0.6) ** 2);
    for (let i = 0; i < n(2600); i++) { // the bag's rounded edge
      const y = bottom + r() * (top - bottom), side = r() < 0.5 ? -1 : 1, t = r() * Math.PI;
      c.add(o[0] + side * halfW(y) * (0.75 + 0.25 * Math.sin(t)), o[1] + y, o[2] + Math.cos(t) * depth * 0.6, COLORS.white, 0.18, 1.5, KIND.still);
    }
    for (let i = 0; i < n(1400); i++) { // front and back faces, very faint
      const y = bottom + r() * (top - bottom);
      c.add(o[0] + (r() * 2 - 1) * halfW(y), o[1] + y, o[2] + (r() < 0.5 ? 1 : -1) * depth, COLORS.white, 0.05, 1.3, KIND.still);
    }
    for (let i = 0; i < n(4500); i++) { // the fluid
      const y = bottom + 0.05 + r() * (level - bottom - 0.05);
      c.add(o[0] + (r() * 2 - 1) * halfW(y) * 0.92, o[1] + y, o[2] + (r() * 2 - 1) * depth * 0.85, COLORS.blue, 0.12, 1.6, KIND.twinkle);
    }
    for (let i = 0; i < n(500); i++) c.add(o[0] + (r() * 2 - 1) * halfW(level) * 0.92, o[1] + level, o[2] + (r() * 2 - 1) * depth * 0.85, COLORS.white, 0.55, 1.8, KIND.still);
    for (let k = 0; k <= 8; k++) { // printed volume marks down the front
      const y = top - 0.45 - k * 0.38, len = k % 2 === 0 ? 0.42 : 0.24;
      c.line([o[0] - W * 0.62, o[1] + y, o[2] + depth + 0.02], [o[0] - W * 0.62 + len, o[1] + y, o[2] + depth + 0.02], n(10), COLORS.white, 0.75, 1.6, KIND.still);
    }
    for (let i = 0; i < n(120); i++) { const a = (i / n(120)) * Math.PI * 2; c.add(o[0] + Math.cos(a) * 0.28, o[1] + top - 0.2 + Math.sin(a) * 0.1, o[2], COLORS.white, 0.6, 1.6, KIND.still); } // hanger
    tube(c, r, [[o[0], o[1] + bottom, o[2]], [o[0], o[1] + bottom - 0.45, o[2]]], 0.1, n(220), COLORS.white, 0.4, 1.5, KIND.still); // port
    const ct = o[1] + bottom - 0.45, cb = ct - 1.1;
    tube(c, r, [[o[0], ct, o[2]], [o[0], cb, o[2]]], 0.26, n(900), COLORS.white, 0.26, 1.6, KIND.still); // drip chamber
    for (let i = 0; i < n(260); i++) c.add(o[0] + (r() * 2 - 1) * 0.22, cb + 0.05 + r() * 0.25, o[2] + (r() * 2 - 1) * 0.22, COLORS.blue, 0.3, 1.6, KIND.still);
    for (let i = 0; i < 18; i++) c.add(o[0], ct - 0.08, o[2], COLORS.white, 0.95, 3.2, KIND.drip); // each drop's seed sets when it falls
    const giving = smoothPath([[o[0], cb, o[2]], [o[0], cb - 1.0, o[2] + 0.1], [o[0] + 0.9, cb - 2.0, o[2] + 0.4], [o[0] + 2.8, cb - 2.2, o[2] + 0.6], [o[0] + 4.6, cb - 1.4, o[2] + 0.3]], 50);
    tube(c, r, giving, 0.07, n(900), COLORS.white, 0.3, 1.5, KIND.still);
    const k = giving[14], box = [[-0.16, -0.32], [0.16, -0.32], [0.16, 0.32], [-0.16, 0.32]]; // roller clamp
    for (let e = 0; e < 4; e++) {
      const a = box[e], b = box[(e + 1) % 4];
      c.line([k[0] + a[0], k[1] + a[1], k[2] + 0.12], [k[0] + b[0], k[1] + b[1], k[2] + 0.12], n(12), COLORS.steel, 0.55, 1.6, KIND.still);
    }
  }

  // ---- 6 study: five card boxes, one per review interval, each holding cards ----
  for (let b = 0; b < 5; b++) {
    const x0 = S6[0] + (b - 2) * 1.9, hgt = 0.6 + b * 0.55, y0 = S6[1] - 1.5;
    const corners = [[-0.6, 0, -0.6], [0.6, 0, -0.6], [0.6, 0, 0.6], [-0.6, 0, 0.6]];
    const lo = corners.map(([x, , z]) => [x0 + x, y0, S6[2] + z]), hi = corners.map(([x, , z]) => [x0 + x, y0 + hgt, S6[2] + z]);
    for (let e = 0; e < 4; e++) {
      c.line(lo[e], lo[(e + 1) % 4], n(20), COLORS.blue, 0.65, 2, KIND.still);
      c.line(hi[e], hi[(e + 1) % 4], n(20), COLORS.blue, 0.65, 2, KIND.still);
      c.line(lo[e], hi[e], n(16), COLORS.blue, 0.65, 2, KIND.still);
    }
    for (let k = 0; k < 6 - b; k++) { // fewer cards in the later boxes, as in a Leitner system
      const z = S6[2] - 0.45 + k * 0.16, ch = Math.min(hgt + 0.25, 0.9);
      c.line([x0 - 0.5, y0 + 0.05, z], [x0 - 0.5, y0 + ch, z], n(10), COLORS.white, 0.45, 1.5, KIND.still);
      c.line([x0 - 0.5, y0 + ch, z], [x0 + 0.5, y0 + ch, z], n(12), COLORS.white, 0.45, 1.5, KIND.still);
      c.line([x0 + 0.5, y0 + 0.05, z], [x0 + 0.5, y0 + ch, z], n(10), COLORS.white, 0.45, 1.5, KIND.still);
    }
  }

  // ---- 7 your AI: a connector hub (an icosahedron frame) linked to the tools around it ----
  {
    const t = (1 + Math.sqrt(5)) / 2, s = 1.3 / Math.hypot(1, t);
    const V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]]
      .map((p) => [S7[0] + p[0] * s, S7[1] + p[1] * s, S7[2] + p[2] * s]);
    for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) {
      if (Math.abs(len3(sub3(V[i], V[j])) - 2 * s) < 1e-6) c.line(V[i], V[j], n(26), COLORS.white, 0.55, 1.8, KIND.orbit);
    }
    for (const p of V) c.addP(p, COLORS.blue, 1, 4, KIND.orbit);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2, p = [S7[0] + Math.cos(a) * 4.2, S7[1] + Math.sin(k * 1.7) * 1.2, S7[2] + Math.sin(a) * 4.2];
      ellipsoid(c, r, p, [0.28, 0.28, 0.28], n(160), COLORS.white, 0.6, 1.8, KIND.orbit);
      c.line(S7, p, n(50), COLORS.blue, 0.22, 1.4, KIND.orbit);
    }
  }

  // ---- the ECG trace, last ----
  const ecgStart = c.count;
  for (let i = 0; i < ECG_POINTS; i++) {
    c.add(S1[0] - ECG_SPAN / 2 + (i / (ECG_POINTS - 1)) * ECG_SPAN, S1[1] + trace[i] * 2.2, S1[2], COLORS.monitor, 1, 3, KIND.sweep);
  }
  return { data: new Float32Array(c.data), count: c.count, ecgStart };
}

/** Catmull-Rom through the station cameras; p runs 0 (top of page) to 1 (bottom). */
export function cameraAt(p: number): { eye: number[]; target: number[] } {
  const k = STATIONS.length - 1;
  const f = Math.min(Math.max(p, 0), 1) * k;
  const i = Math.min(Math.floor(f), k - 1), t = f - i;
  const pick = (j: number, key: "camera" | "center") => STATIONS[Math.min(Math.max(j, 0), k)][key];
  const cr = (key: "camera" | "center") => [0, 1, 2].map((d) => {
    const p0 = pick(i - 1, key)[d], p1 = pick(i, key)[d], p2 = pick(i + 1, key)[d], p3 = pick(i + 2, key)[d];
    return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
  });
  return { eye: cr("camera"), target: cr("center") };
}

/**
 * Where the camera should be for a scroll position: it rests on a chapter's scene while that chapter is
 * read, then flies to the next one as the next chapter rises into view. `tops` are the chapters' tops in
 * page pixels (one per station, in order); `y` is the scroll position; `vh` the window height.
 */
export function progressAt(tops: number[], y: number, vh: number): number {
  const k = tops.length - 1;
  if (k < 1) return 0;
  const line = y + vh * 0.1;
  let i = -1;
  for (let j = 0; j <= k; j++) if (tops[j] <= line) i = j;
  if (i < 0) return 0;
  if (i >= k) return 1;
  const local = (line - tops[i]) / Math.max(1, tops[i + 1] - tops[i]);
  const e = Math.min(Math.max((local - 0.35) / 0.6, 0), 1);
  return (i + e * e * (3 - 2 * e)) / k;
}
