// Angles are clockwise from the top. Everything is drawn round (0, 0).
export const TAU = Math.PI * 2;
export type Fn = (a: number) => number;

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const wrap = (a: number) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
export const at = (r: number, a: number): [number, number] => [r * Math.sin(a), -r * Math.cos(a)];
export const bell = (d: number, s: number) => Math.exp(-((d / s) ** 2));

/**
 * A fisheye bent round a circle (Leung and Apperley's one-dimensional form, on angles).
 * Room is made at the focus and taken from the far side, and the whole is always one full turn.
 */
export const fisheye = (d: number, power: number): number => {
  const s = Math.sign(d);
  const x = Math.abs(d) / Math.PI;
  if (x > 1) return s * (TAU - fisheye(TAU - Math.abs(d), power));
  return (s * Math.PI * (power + 1) * x) / (power * x + 1);
};

const f = (n: number) => n.toFixed(2);
const p = ([x, y]: [number, number]) => `${f(x)} ${f(y)}`;
const K = 0.56;

/** A piece of a ring whose edges may swell. The gap to the next piece is the same width all the way in. */
export const piece = (a0: number, a1: number, inner: Fn, outer: Fn, gap: number, corner: number) => {
  const mid = (a0 + a1) / 2;
  const [ri, ro] = [inner(mid), outer(mid)];
  const tuck = (r: number) => Math.asin(Math.min(0.99, gap / 2 / Math.max(r, 1)));
  const wide = (a1 - a0 - 2 * tuck(ri)) * ri;
  if (wide < 1.5 || ro - ri < 1) return "";
  const c = Math.min(corner, wide / 2.05, (ro - ri) / 2.05);
  const arc = (r: Fn, from: number, to: number) => {
    const n = Math.max(3, Math.ceil(Math.abs(to - from) / 0.045));
    let s = "";
    for (let i = 1; i <= n; i++) {
      const a = mix(from, to, i / n);
      s += `L${p(at(r(a), a))}`;
    }
    return s;
  };
  const bend = (r0: number, t0: number, rc: number, tc: number, r1: number, t1: number) =>
    `C${p(at(mix(r0, rc, K), mix(t0, tc, K)))} ${p(at(mix(r1, rc, K), mix(t1, tc, K)))} ${p(at(r1, t1))}`;
  const [ol, or] = [a0 + tuck(ro), a1 - tuck(ro)];
  const [il, ir] = [a0 + tuck(ri), a1 - tuck(ri)];
  const [Ol, Or, Il, Ir] = [outer(ol), outer(or), inner(il), inner(ir)];
  const side = (r: number, left: boolean) => (left ? a0 + tuck(r) : a1 - tuck(r));
  return (
    `M${p(at(outer(ol + c / Ol), ol + c / Ol))}` +
    arc(outer, ol + c / Ol, or - c / Or) +
    bend(outer(or - c / Or), or - c / Or, Or, or, Or - c, side(Or - c, false)) +
    `L${p(at(Ir + c, side(Ir + c, false)))}` +
    bend(Ir + c, side(Ir + c, false), Ir, ir, inner(ir - c / Ir), ir - c / Ir) +
    arc(inner, ir - c / Ir, il + c / Il) +
    bend(inner(il + c / Il), il + c / Il, Il, il, Il + c, side(Il + c, true)) +
    `L${p(at(Ol - c, side(Ol - c, true)))}` +
    bend(Ol - c, side(Ol - c, true), Ol, ol, outer(ol + c / Ol), ol + c / Ol) +
    "Z"
  );
};

/** A closed outline from a radius for every angle. */
export const blob = (r: Fn, n = 120) => {
  let s = "";
  for (let i = 0; i < n; i++) s += `${i ? "L" : "M"}${p(at(r((i / n) * TAU), (i / n) * TAU))}`;
  return `${s}Z`;
};

/** How far the edge of a pill is from its middle, in any direction. */
export const pill =
  (halfW: number, halfH: number): Fn =>
  (a) => {
    const [x, y] = [Math.abs(Math.sin(a)), Math.abs(Math.cos(a))];
    const run = halfW - halfH;
    if (y > 1e-6 && (halfH / y) * x <= run) return halfH / y;
    return run * x + Math.sqrt(Math.max(0, halfH * halfH - run * run * y * y));
  };

/** One spring, solved exactly for whatever time has gone by, so it can be sent somewhere new at any moment. */
export class Spring {
  v = 0;
  goal: number;
  private w = 20;
  private z = 1;
  private wait = 0;
  constructor(public x: number) {
    this.goal = x;
  }
  to(goal: number, time = 0.3, damp = 1, wait = 0) {
    this.goal = goal;
    this.w = 5.2 / time;
    this.z = damp;
    this.wait = wait;
  }
  set(x: number) {
    this.x = this.goal = x;
    this.v = this.wait = 0;
  }
  step(dt: number, snap: boolean): boolean {
    const w = this.w;
    const z = this.z;
    const d = this.x - this.goal;
    if (snap || (Math.abs(d) < 4e-4 && Math.abs(this.v) < 4e-3)) {
      this.set(this.goal);
      return false;
    }
    if (this.wait > 0) {
      this.wait -= dt;
      return true;
    }
    const e = Math.exp(-z * w * dt);
    if (z >= 1) {
      const c = this.v + w * d;
      this.x = this.goal + (d + c * dt) * e;
      this.v = (this.v - c * w * dt) * e;
    } else {
      const q = w * Math.sqrt(1 - z * z);
      const c = (this.v + z * w * d) / q;
      const [cos, sin] = [Math.cos(q * dt), Math.sin(q * dt)];
      this.x = this.goal + e * (d * cos + c * sin);
      this.v = e * ((c * q - z * w * d) * cos - (d * q + z * w * c) * sin);
    }
    return true;
  }
}
