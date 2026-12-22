import type { DotLayout } from "./model";

/** Stable per-dot noise in [0, 1), so the stream and the rain look the same every time. */
export const noise = (n: number) => {
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
};

// Rates are per second: a dot covers most of its remaining distance in about 5 / rate.
// They belong to this chart's stream, so they live here and not with the UI springs.
/** How fast a guide closes on its target: [across, up or down]. */
const POUR_OUT = [6.5, 10] as const;
const POUR_BACK = [10, 7] as const;
const REST_RATE = 9;
/** How fast a dot follows its guide. Following an eased guide gives a soft start and stop. */
const FOLLOW_RATE = 18;
const COLOR_RATE = 14;
const BOX_RATE = 26;
/** Upward speed a dot picks up as the brush reaches it, in px per second. */
const HOP = 260;

/** Seconds between the first and last dot leaving. */
const OUT_SPREAD = 0.65;
const BACK_SPREAD = 0.35;
const RAIN_SPREAD = 0.75;

export interface BrushBox {
  left: number;
  right: number;
  top: number;
}

/**
 * Dots as critically damped springs. Position and speed both carry over when a
 * target changes, so a flight can be turned around at any moment without a jolt.
 */
export function createSimulation(count: number) {
  const array = () => new Float32Array(count);
  return {
    count,
    x: array(),
    y: array(),
    r: array(),
    vx: array(),
    vy: array(),
    // The guide each dot follows.
    gx: array(),
    gy: array(),
    gvx: array(),
    gvy: array(),
    // Where the guide is heading, and where it was heading until `wait` runs out.
    target: null as DotLayout | null,
    px: array(),
    py: array(),
    pr: array(),
    wait: array(),
    rank: array(),
    /** 1 while a dot belongs to the timeline or is on its way home from it. */
    stream: new Uint8Array(count),
    away: false,
    /** Eased 0 to 1 states: selected, hovered, and distance still to travel. */
    heat: array(),
    lit: array(),
    travel: array(),
    dim: 0,
    axis: 0,
    box: { left: 0, right: 0, top: 0, alpha: 0 },
    time: 0,
    started: false,
  };
}

export type DotSimulation = ReturnType<typeof createSimulation>;

/** Put every dot at `layout` with no motion. */
export function settle(sim: DotSimulation, layout: DotLayout) {
  sim.target = layout;
  sim.x.set(layout.x);
  sim.y.set(layout.y);
  sim.r.set(layout.r);
  sim.gx.set(layout.x);
  sim.gy.set(layout.y);
  for (const still of [sim.vx, sim.vy, sim.gvx, sim.gvy, sim.wait, sim.travel]) still.fill(0);
}

/** Drop every dot in from above the plot, bottom rows first. */
export function rain(sim: DotSimulation, layout: DotLayout, height: number) {
  settle(sim, layout);
  for (let i = 0; i < sim.count; i += 1) {
    const depth = 1 - layout.y[i] / height;
    sim.x[i] += (noise(i + 5) - 0.5) * 36;
    sim.y[i] = -12 - noise(i + 7) * height * 0.35;
    sim.gx[i] = sim.x[i];
    sim.gy[i] = sim.y[i];
    sim.wait[i] = (depth * 0.6 + noise(i + 11) * 0.4) * RAIN_SPREAD;
  }
  sim.px.set(sim.x);
  sim.py.set(sim.y);
  sim.pr.set(sim.r);
}

/** Send dots to `layout`. Outbound the oldest leave first; on the way home the newest do. */
export function pour(
  sim: DotSimulation,
  layout: DotLayout,
  away: boolean,
  mask: Uint8Array,
  rank: Float32Array,
) {
  const current = sim.target ?? layout;
  for (let i = 0; i < sim.count; i += 1) {
    if (sim.wait[i] <= 0) {
      sim.px[i] = current.x[i];
      sim.py[i] = current.y[i];
      sim.pr[i] = current.r[i];
    }
    if (away && mask[i]) {
      sim.stream[i] = 1;
      sim.rank[i] = rank[i];
      sim.wait[i] = rank[i] * OUT_SPREAD + noise(i + 3) * 0.12;
    } else if (sim.stream[i]) {
      sim.wait[i] = (1 - sim.rank[i]) * BACK_SPREAD + noise(i + 3) * 0.08;
    } else sim.wait[i] = 0;
  }
  sim.target = layout;
  sim.away = away;
}

export interface Scene {
  /** 1 for each selected dot. */
  mask: Uint8Array;
  /** Column of each dot. */
  bins: Uint16Array;
  /** Hovered column, or -1. */
  hover: number;
  hasRange: boolean;
  /** Selection box, or null while it is hidden. */
  box: BrushBox | null;
  height: number;
}

/** Advance by `dt` seconds. Returns false once everything has come to rest. */
export function step(sim: DotSimulation, scene: Scene, dt: number) {
  const { target } = sim;
  if (!target) return false;
  sim.time += dt;
  const time = sim.time;
  const follow = Math.exp(-FOLLOW_RATE * dt);
  const rest = Math.exp(-REST_RATE * dt);
  const [rateX, rateY] = sim.away ? POUR_OUT : POUR_BACK;
  const decayX = Math.exp(-rateX * dt);
  const decayY = Math.exp(-rateY * dt);
  const color = 1 - Math.exp(-COLOR_RATE * dt);
  const swell = scene.height * 0.075;
  let active = false;

  for (let i = 0; i < sim.count; i += 1) {
    const heat = scene.mask[i];
    if (heat && sim.heat[i] < 0.02 && !sim.away && !sim.stream[i])
      sim.vy[i] -= HOP * (0.35 + noise(i + 13) * 0.65);
    sim.heat[i] += (heat - sim.heat[i]) * color;
    if (heat && sim.heat[i] < 0.02) sim.heat[i] = 0.02;
    const lit = scene.bins[i] === scene.hover ? 1 : 0;
    sim.lit[i] += (lit - sim.lit[i]) * color;
    if (Math.abs(heat - sim.heat[i]) > 0.01 || Math.abs(lit - sim.lit[i]) > 0.01) active = true;

    const waiting = sim.wait[i] > 0;
    if (waiting) {
      sim.wait[i] -= dt;
      active = true;
    }
    const tx = waiting ? sim.px[i] : target.x[i];
    const ty = waiting ? sim.py[i] : target.y[i];
    const tr = waiting ? sim.pr[i] : target.r[i];
    const stream = sim.stream[i] === 1;

    // Guide: exact critically damped step, stable at any frame rate. The two axes
    // close at different rates, which bends the route: up then across, and back
    // across then down.
    const wx = stream ? rateX : REST_RATE;
    const wy = stream ? rateY : REST_RATE;
    const ex = stream ? decayX : rest;
    const ey = stream ? decayY : rest;
    let d = sim.gx[i] - tx;
    let k = (sim.gvx[i] + wx * d) * dt;
    sim.gx[i] = tx + (d + k) * ex;
    sim.gvx[i] = (sim.gvx[i] - wx * k) * ex;
    const left = sim.gx[i] - tx;
    d = sim.gy[i] - ty;
    k = (sim.gvy[i] + wy * d) * dt;
    sim.gy[i] = ty + (d + k) * ey;
    sim.gvy[i] = (sim.gvy[i] - wy * k) * ey;
    const above = sim.gy[i] - ty;

    // A slow shared current: neighbours drift together, and it fades to nothing on arrival.
    let bx = sim.gx[i];
    let by = sim.gy[i];
    const travel = stream
      ? Math.min(1, Math.sqrt(left * left + above * above) / (scene.height * 0.4))
      : 0;
    sim.travel[i] += (travel - sim.travel[i]) * color;
    if (stream) {
      const reach = sim.travel[i] * swell;
      bx += reach * (Math.sin(by * 0.022 + time * 2.4) + (noise(i + 9) - 0.5) * 1.1);
      by += reach * (Math.cos(bx * 0.016 - time * 2) - 0.7 + (noise(i + 17) - 0.5) * 1.5);
    }

    d = sim.x[i] - bx;
    k = (sim.vx[i] + FOLLOW_RATE * d) * dt;
    sim.x[i] = bx + (d + k) * follow;
    sim.vx[i] = (sim.vx[i] - FOLLOW_RATE * k) * follow;
    const offX = d;
    d = sim.y[i] - by;
    k = (sim.vy[i] + FOLLOW_RATE * d) * dt;
    sim.y[i] = by + (d + k) * follow;
    sim.vy[i] = (sim.vy[i] - FOLLOW_RATE * k) * follow;
    sim.r[i] += (tr - sim.r[i]) * (1 - rest);

    if (
      Math.abs(left) + Math.abs(above) + Math.abs(offX) + Math.abs(d) > 0.08 ||
      Math.abs(sim.vx[i]) + Math.abs(sim.vy[i]) > 1 ||
      sim.travel[i] > 0.004
    )
      active = true;
    else if (!waiting && !sim.away) sim.stream[i] = 0;
  }

  const ease = (value: number, goal: number, rate: number) => {
    const next = goal + (value - goal) * Math.exp(-rate * dt);
    if (Math.abs(next - goal) > 0.004) active = true;
    return next;
  };
  sim.dim = ease(sim.dim, scene.hasRange ? 1 : 0, 10);
  sim.axis = ease(sim.axis, sim.away ? 1 : 0, sim.away ? 5 : 12);
  const { box } = sim;
  if (scene.box) {
    if (box.alpha < 0.02) Object.assign(box, scene.box);
    box.left = ease(box.left, scene.box.left, BOX_RATE);
    box.right = ease(box.right, scene.box.right, BOX_RATE);
    box.top = ease(box.top, scene.box.top, BOX_RATE);
  }
  box.alpha = ease(box.alpha, scene.box ? 1 : 0, 22);
  return active;
}

/** Jump to the end state, for reduced motion and resizes. Colors land with it. */
export function finish(sim: DotSimulation, scene: Scene) {
  if (sim.target) settle(sim, sim.target);
  for (let i = 0; i < sim.count; i += 1) {
    sim.heat[i] = scene.mask[i];
    sim.lit[i] = scene.bins[i] === scene.hover ? 1 : 0;
    if (!sim.away) sim.stream[i] = 0;
  }
  sim.dim = scene.hasRange ? 1 : 0;
  sim.axis = sim.away ? 1 : 0;
  if (scene.box) Object.assign(sim.box, scene.box);
  sim.box.alpha = scene.box ? 1 : 0;
}
