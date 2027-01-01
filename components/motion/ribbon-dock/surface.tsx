import { type MotionValue, motion as m, useTransform } from "motion/react";
import { useId } from "react";
export const clamp = (x: number, low = 0, high = 1) => Math.max(low, Math.min(high, x));

export function smooth(t: number) {
  const n = clamp(t);
  return n * n * (3 - 2 * n);
}

// Start with a mound, then let its shoulders roll out into a capsule.
// The top lags the foot when the pointer moves between icons.
function surfacePaths(x: number, lag: number, progress: number, vertical: boolean) {
  const p = clamp(progress);
  const lift = p * p;
  const roll = smooth((lift - 0.16) / 0.65);
  const spread = smooth((lift - 0.32) / 0.68);
  const neck = 170 - 30 * lift;
  const waist = 63 - 53 * roll;
  const tip = x + clamp(lag - x, -38, 38) * roll;
  const half = vertical ? 170 : 300;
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

// Batch pixels by opening time and light phase. A short square-capped
// stroke lets each pixel grow around its own center without moving it.
const bayer = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function ditherGroups(vertical: boolean) {
  // Distance from a capsule arch, with a soft falloff around its ends.
  const shoulder = vertical ? 32 : 80;
  const radius = vertical ? 65 : 66;
  const stages = 14;
  const phases = Array.from({ length: 5 }, () => Array<string>(stages).fill(""));
  const roots = Array<string>(6).fill("");
  for (let row = 0; row < 50; row++) {
    const y = 95 + row * 5;
    for (let col = -32; col <= 32; col++) {
      const x = Math.abs(col * 5);
      const dx = Math.max(0, x - shoulder);
      const crown = 260 - radius + 8 * Math.min(1, x / shoulder) ** 2;
      const distance = Math.hypot(dx, y - crown - radius) - radius;
      const arc = Math.exp(-((distance / 13) ** 2)) * (1 - smooth((y - 235) / 78));
      const neckWidth = 17 + 20 * smooth((y - 153) / 44);
      const throat = Math.exp(-((x / neckWidth) ** 2)) * (1 - smooth((y - 180) / 35));
      const intensity = Math.max(0.69 * arc, 0.79 * throat);
      const threshold = (bayer[row % 4][(col + 32) % 4] + 0.5) / 16;
      const pixel = `M${col * 5} ${y + 2}h.01`;
      // The lower rim seeds both sides, then recedes to leave the open arch.
      if (y > 270 && Math.exp(-((distance / 11) ** 2)) * 0.61 > threshold) {
        const step = Math.floor(clamp(x / (shoulder + radius)) * 5);
        roots[step] += pixel;
      }
      if (intensity > threshold) {
        const seed = Math.sin(col * 71.7 + row * 13.3) * 43758.55;
        const noise = seed - Math.floor(seed);
        const height = clamp((282 - y) / 90);
        const inward = 1 - clamp(x / (shoulder + radius));
        const bridge = clamp((190 - y) / 95);
        const along = 0.31 * height + 0.33 * inward + 0.36 * bridge;
        const stage = Math.round(clamp(along + (noise - 0.5) * 0.055) * (stages - 1));
        phases[Math.floor(noise * phases.length)][stage] += pixel;
      }
    }
  }
  return (
    <>
      {roots.map((path, i) => (
        <path
          key={path}
          d={path}
          className="beui-rd-root"
          style={{ animationDelay: `${i * 17}ms` }}
        />
      ))}
      {phases.map((paths, phase) => (
        <g
          // biome-ignore lint/suspicious/noArrayIndexKey: Each fixed phase owns one animation timeline.
          key={phase}
          className="beui-rd-shimmer"
          style={{
            animationDuration: `${2050 + phase * 179}ms`,
            animationDelay: `-${phase * 853}ms`,
          }}
        >
          {paths.map(
            (path, stage) =>
              path && (
                <path
                  key={path}
                  className="beui-rd-bloom"
                  d={path}
                  style={{ transitionDelay: `${75 + stage * 25}ms` }}
                />
              ),
          )}
        </g>
      ))}
    </>
  );
}

// Keep the static geometry across hovers, and defer the unused orientation.
const dithers = new Map<boolean, ReturnType<typeof ditherGroups>>();
function getDither(vertical: boolean) {
  if (!dithers.has(vertical)) dithers.set(vertical, ditherGroups(vertical));
  return dithers.get(vertical);
}

export function Surface({
  center,
  lag,
  rise,
  vertical,
}: Record<"center" | "lag" | "rise", MotionValue<number>> & { vertical: boolean }) {
  const id = useId();
  const paths = useTransform(() => surfacePaths(center.get(), lag.get(), rise.get(), vertical));
  const shape = useTransform(() => paths.get().shape);
  const focus = useTransform(() => paths.get().focus);
  const offset = useTransform(() => paths.get().offset);
  const light = useTransform(() => clamp(rise.get()));
  return (
    <svg
      className="beui-rd-surface absolute inset-0"
      aria-hidden="true"
      viewBox={vertical ? "0 -120 1000 470" : "0 0 1000 350"}
    >
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".1" stopColor="white" />
          <stop offset=".8" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask id={`${id}fade`} maskUnits="userSpaceOnUse" x="-170" y="95" width="340" height="255">
          <rect x="-170" y="95" width="340" height="255" fill={`url(#${id})`} />
        </mask>
        <clipPath id={`${id}clip`}>
          <m.path d={shape} />
        </clipPath>
      </defs>
      <m.path
        className="beui-rd-shell"
        d={shape}
        fill="var(--surface)"
        stroke="var(--edge)"
        strokeWidth="2"
      />
      <g clipPath={`url(#${id}clip)`}>
        <m.g style={{ x: center }} mask={`url(#${id}fade)`}>
          <m.g style={{ opacity: light }}>
            <m.path className="beui-rd-underglow" d={focus} />
          </m.g>
          <m.g style={{ x: offset }} fill="none" strokeLinecap="square">
            {getDither(vertical)}
          </m.g>
        </m.g>
      </g>
    </svg>
  );
}
