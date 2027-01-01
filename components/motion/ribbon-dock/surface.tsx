import { type MotionValue, motion as m, useTransform } from "motion/react";
import { useId } from "react";
import { clamp, smooth, surfacePaths } from "./geometry";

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
  index,
  center,
  lag,
  rise,
  vertical,
}: Record<"center" | "lag" | "rise", MotionValue<number>> & { vertical: boolean; index: number }) {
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
          <m.g key={index} style={{ x: offset }} fill="none" strokeLinecap="square">
            {getDither(vertical)}
          </m.g>
        </m.g>
      </g>
    </svg>
  );
}
