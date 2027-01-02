export const clamp = (x: number, low = 0, high = 1) => Math.max(low, Math.min(high, x));

export function smooth(t: number) {
  const n = clamp(t);
  return n * n * (3 - 2 * n);
}

/** How far the top of the neck may trail its foot, in viewBox units. */
const MAX_LEAN = 74;
/** The rise spring may pass its target by this much, so the row settles like a drop. */
const MAX_RISE = 1.06;

// The SVG and the HTML filter row use the same 1000-unit coordinate system.
export function filterHalfWidth(vertical: boolean) {
  return vertical ? 170 : 300;
}

const liftAt = (progress: number) => clamp(progress, 0, MAX_RISE) ** 2;

/** Where the filter row's middle rests for a section: above it, but inside the bar's ends. */
export function rowCenter(x: number, vertical: boolean) {
  const half = filterHalfWidth(vertical);
  return clamp(x, half, 1000 - half);
}

/** How far the row's middle sits above its resting place while the rise overshoots. */
export function filterOvershoot(progress: number, vertical: boolean) {
  return Math.max(0, liftAt(progress) - 1) * (vertical ? 162 : 115);
}

// Start with a mound, then let its shoulders roll out into a capsule.
// The top lags the foot between icons, so the neck leans and thins like a liquid.
export function surfacePaths(
  x: number,
  lag: number,
  row: number,
  progress: number,
  vertical: boolean,
) {
  const lift = liftAt(progress);
  const roll = smooth((lift - 0.1) / 0.46);
  const spread = smooth((lift - 0.38) / 0.62);
  // Ease into the limit, so a long trip never makes the neck snap tight.
  const lean = MAX_LEAN * Math.tanh((lag - x) / MAX_LEAN) * roll;
  const tip = x + lean;
  // A leaning neck is narrower across, so give some width back.
  const waist = (63 - 45 * roll) * (1 + 0.2 * (Math.abs(lean) / MAX_LEAN));
  const half = filterHalfWidth(vertical);
  const radius = vertical ? 48 : 55;
  // Before it spreads, the row is a round drop on a short neck.
  const round = radius * (0.55 + 0.45 * spread);
  const depth = vertical ? 265 : 170;
  const cap = tip + (rowCenter(row, vertical) - tip) * spread;
  const joint = (x + tip) / 2;
  // The neck's middle at a height between the bar (0) and the row (60).
  const neckAt = (y: number) => joint + lean * 0.5 * ((y - 30) / 30);

  // Interpolate the control points of a smooth bump into the neck and
  // rounded ends. Reverse the right side so the whole outline is one path.
  const side = (sign: number) => {
    const wall = (y: number) => neckAt(y) + sign * waist;
    // Room from the neck to where the row's rounded end starts.
    const reach = Math.max(0, (cap - wall(60)) * sign + (half - round) * spread);
    const shoulder = wall(60) + sign * Math.min(reach, 70 * spread);
    const corner = wall(60) + sign * reach;
    // The top is a dome while the drop is small and flattens as it spreads.
    const crest = tip + (corner - tip) * Math.sqrt(spread);
    const mix = (a: number, b: number) => a + (b - a) * roll;
    // Keep the foot tangent to the straight edge, including the end slots.
    const room = sign < 0 ? x - 90 : 910 - x;
    const point = (dx: number, dy: number, endX: number, endY: number) =>
      `${mix(x + sign * dx * clamp(room / 95), endX)} ${170 - lift * mix(dy, endY)}`;
    const foot = x + sign * Math.min(room, 92);
    const points = [
      point(95, 0, foot, 0),
      point(79, 0, wall(0) + (foot - wall(0)) * 0.42, 0),
      point(71, 12, wall(14), 14),
      point(63, 30, wall(30), 30),
      point(56, 46, wall(46), 46),
      point(51, 67, wall(60) + (shoulder - wall(60)) * 0.42, 60),
      point(45, 87, shoulder, 60),
      point(36, 117, corner, 60),
      point(30, 137, corner + sign * round * 0.55, 60),
      point(27, 145, corner + sign * round, 60 + radius * 0.45),
      point(22, 153, corner + sign * round, 60 + radius),
      point(22, 153, corner + sign * round, depth - radius),
      point(16, 163, corner + sign * round, depth - radius * 0.45),
      point(9, 170, corner + sign * round * 0.55, depth),
      point(0, 170, crest, depth),
    ];
    if (sign > 0) points.reverse();
    const segment = (i: number) => `L${points[i]} C${points.slice(i + 1, i + 4).join(" ")}`;
    return sign < 0
      ? `L${points[0]} C${points.slice(1, 7).join(" ")} ${segment(7)} ${segment(11)}`
      : `${segment(0)} ${segment(4)} L${points[8]} C${points.slice(9).join(" ")}`;
  };
  const bar = "H910a90 90 0 0 1 0 180H90a90 90 0 0 1 0-180Z";
  const shape = `M90 170${lift ? side(-1) + side(1) : ""}${bar}`;

  // The active pill stretches toward where it came from.
  const extent = vertical ? 40 : 104;
  const left = x - extent + Math.min(0, lean) * 0.6;
  const right = x + extent + Math.max(0, lean) * 0.6;
  const pill = `M${left} 192H${right}A68 68 0 0 1 ${right} 328H${left}A68 68 0 0 1 ${left} 192Z`;
  return { shape, pill };
}
