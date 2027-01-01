export const clamp = (x: number, low = 0, high = 1) => Math.max(low, Math.min(high, x));

export function smooth(t: number) {
  const n = clamp(t);
  return n * n * (3 - 2 * n);
}

// The SVG and the HTML filter row use the same 1000-unit coordinate system.
function filterHalfWidth(vertical: boolean) {
  return vertical ? 170 : 300;
}

function bridgeTip(center: number, lag: number, roll = 1) {
  return center + clamp(lag - center, -38, 38) * roll;
}

export function filterOffset(center: number, lag: number, vertical: boolean) {
  const half = filterHalfWidth(vertical);
  return clamp(bridgeTip(center, lag), half, 1000 - half) - half;
}

// Start with a mound, then let its shoulders roll out into a capsule.
// The top lags the foot when the pointer moves between icons.
export function surfacePaths(x: number, lag: number, progress: number, vertical: boolean) {
  const p = clamp(progress);
  const lift = p * p;
  const roll = smooth((lift - 0.16) / 0.65);
  const spread = smooth((lift - 0.32) / 0.68);
  const neck = 170 - 30 * lift;
  const waist = 63 - 53 * roll;
  const tip = bridgeTip(x, lag, roll);
  const half = filterHalfWidth(vertical);
  const radius = vertical ? 48 : 55;
  const depth = vertical ? 265 : 170;
  const cap = tip + (clamp(tip, half, 1000 - half) - tip) * spread;
  const joint = (x + tip) / 2;

  // Interpolate the control points of a smooth bump into the neck and
  // rounded ends. Reverse the right side so the whole outline is one path.
  const side = (sign: number) => {
    const w = joint + sign * waist;
    const shoulder = w + sign * 48 * spread;
    const corner =
      shoulder + sign * Math.max(0, (cap - shoulder) * sign + (half - radius) * spread);
    const mix = (a: number, b: number) => a + (b - a) * roll;
    // Keep the foot tangent to the straight edge, including the end slots.
    const room = sign < 0 ? x - 90 : 910 - x;
    const point = (dx: number, dy: number, endX: number, endY: number) =>
      `${mix(x + sign * dx * clamp(room / 95), endX)} ${170 - lift * mix(dy, endY)}`;
    const points = [
      point(95, 0, x + sign * Math.min(room, 76), 0),
      point(79, 0, w, 0),
      point(71, 12, w, 13),
      point(63, 30, w, 30),
      point(56, 46, w, 48),
      point(51, 67, w, 60),
      point(45, 87, shoulder, 60),
      point(36, 117, corner, 60),
      point(30, 137, corner + sign * radius * 0.55, 60),
      point(27, 145, corner + sign * radius, 60 + radius * 0.45),
      point(22, 153, corner + sign * radius, 60 + radius),
      point(22, 153, corner + sign * radius, depth - radius),
      point(16, 163, corner + sign * radius, depth - radius * 0.45),
      point(9, 170, corner + sign * radius * 0.55, depth),
      point(0, 170, corner, depth),
    ];
    if (sign > 0) points.reverse();
    const segment = (i: number) => `L${points[i]} C${points.slice(i + 1, i + 4).join(" ")}`;
    return sign < 0
      ? `L${points[0]} C${points.slice(1, 7).join(" ")} ${segment(7)} ${segment(11)}`
      : `${segment(0)} ${segment(4)} L${points[8]} C${points.slice(9).join(" ")}`;
  };
  const bar = "H910a90 90 0 0 1 0 180H90a90 90 0 0 1 0-180Z";
  const shape = `M90 170${p ? side(-1) + side(1) : ""}${bar}`;
  const height = neck - 30 * lift;
  const offset = joint - x;
  const extent = vertical ? 40 : 104;
  const focus = `M${offset - waist - 32} ${height} h${2 * (waist + 32)}
    Q${offset + waist} ${height} ${offset + waist} ${neck}
    C${offset + waist} 184 26 192 ${extent} 192 A68 68 0 0 1 ${extent} 328
    H-${extent}A68 68 0 0 1-${extent} 192C-26 192 ${offset - waist} 184 ${offset - waist} ${neck}
    Q${offset - waist} ${height} ${offset - waist - 32} ${height}Z`;
  return { shape, focus, offset };
}
