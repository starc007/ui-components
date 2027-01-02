import { type MotionValue, motion as m, useTransform } from "motion/react";
import { useId } from "react";
import { clamp, filterOvershoot, rowCenter, smooth, surfacePaths } from "./geometry";

// Ordered dithering along the pill rim. Batch the dots into three paths per
// orientation so moving the ribbon never needs per-pixel DOM updates.
const thresholds = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function makeRibbon(vertical: boolean) {
  const shoulder = vertical ? 32 : 80;
  const end = vertical ? 249 : 285;
  let rim = "";
  let glints = "";
  let bridge = "";
  for (let y = 110; y < end; y += 5) {
    for (let x = -165; x <= 165; x += 5) {
      const distance = Math.hypot(Math.max(0, Math.abs(x) - shoulder), y - 260) - 66;
      const arc = Math.exp(-((distance / 13) ** 2)) * clamp((end - y) / 44);
      const width = 12 + 0.65 * Math.max(0, y - 162);
      const neck = Math.exp(-((x / width) ** 2)) * clamp((206 - y) / 24);
      const threshold = thresholds[((y / 5) % 4) * 4 + ((x / 5 + 36) % 4)];
      if (Math.max(arc, neck) * 12 <= threshold + 0.5) continue;
      const dot = `M${x} ${y}h.01`;
      if (y < 170) bridge += dot;
      else if ((x + y * 2) % 15 === 0) glints += dot;
      else rim += dot;
    }
  }
  return { rim, glints, bridge };
}

const horizontalRibbon = makeRibbon(false);
const verticalRibbon = makeRibbon(true);

/** A single outline keeps the bridge flush with both pills. */
export function Surface({
  center,
  lag,
  row,
  rise,
  lead,
  tail,
  vertical,
}: Record<"center" | "lag" | "row" | "rise" | "lead" | "tail", MotionValue<number>> & {
  vertical: boolean;
}) {
  const clipId = useId();
  const dots = vertical ? verticalRibbon : horizontalRibbon;
  const paths = useTransform(() =>
    surfacePaths(center.get(), lag.get(), row.get(), rise.get(), vertical),
  );
  const shape = useTransform(() => paths.get().shape);
  // The light spans more than two slots. Only the outer silhouette bounds it,
  // so the falloff continues across labels and through the bridge.
  const step = vertical ? 110 : 192;
  const glowX = useTransform(
    () => rowCenter(row.get(), vertical) + ((lead.get() + tail.get()) / 2 - 1) * step,
  );
  const glowY = useTransform(() => (vertical ? 7.5 : 55) - filterOvershoot(rise.get(), vertical));
  const glowWidth = useTransform(() => step * (1.22 + Math.abs(lead.get() - tail.get()) * 0.5));
  const glowOpacity = useTransform(() => smooth((rise.get() - 0.58) / 0.36));
  const fill = `url(#${clipId}-glow)`;
  const opacity = useTransform(() => clamp(rise.get()));
  // Shear only the connector. Its foot stays on the rim at y=170 and
  // the top follows the same lean as the outline at y=110.
  const bend = useTransform(
    () => `translateY(170px) skewX(${-Math.atan(paths.get().lean / 60)}rad) translateY(-170px)`,
  );
  return (
    <svg
      className="beui-rd-surface absolute inset-0"
      aria-hidden="true"
      viewBox={vertical ? "0 -120 1000 470" : "0 0 1000 350"}
    >
      <defs>
        <clipPath id={clipId}>
          <m.path d={shape} />
        </clipPath>
        <radialGradient id={`${clipId}-glow`}>
          <stop stopColor="var(--pool)" stopOpacity=".24" />
          <stop offset=".43" stopColor="var(--pool)" stopOpacity=".14" />
          <stop offset=".76" stopColor="var(--pool)" stopOpacity=".035" />
          <stop offset="1" stopColor="var(--pool)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <m.path
        className="beui-rd-shell"
        d={shape}
        fill="var(--surface)"
        stroke="var(--edge)"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
      />
      <g clipPath={`url(#${clipId})`}>
        <m.g style={{ opacity }}>
          <m.ellipse
            cx={glowX}
            cy={glowY}
            rx={glowWidth}
            ry={vertical ? 165 : 108}
            fill={fill}
            style={{ opacity: glowOpacity }}
          />
          <m.ellipse
            cx={center}
            cy="252"
            rx={vertical ? 140 : 216}
            ry="128"
            fill={fill}
            opacity=".48"
          />
          <m.g style={{ x: center }} fill="none" strokeWidth="3.8" strokeLinecap="square">
            <path className="beui-rd-rim" d={dots.rim} />
            <path className="beui-rd-spark" d={dots.glints} />
            <m.path className="beui-rd-spark" d={dots.bridge} style={{ transform: bend }} />
          </m.g>
        </m.g>
      </g>
    </svg>
  );
}
