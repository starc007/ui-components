import { type MotionValue, motion as m, useTransform } from "motion/react";
import { clamp, surfacePaths } from "./geometry";

/** The bar, its filter row and the liquid neck between them, drawn as one outline. */
export function Surface({
  center,
  lag,
  row,
  rise,
  vertical,
}: Record<"center" | "lag" | "row" | "rise", MotionValue<number>> & { vertical: boolean }) {
  const paths = useTransform(() => surfacePaths(center.get(), lag.get(), row.get(), rise.get(), vertical));
  const shape = useTransform(() => paths.get().shape);
  const pill = useTransform(() => paths.get().pill);
  const pillOpacity = useTransform(() => clamp(rise.get()) * 0.1);
  return (
    <svg
      className="beui-rd-surface absolute inset-0"
      aria-hidden="true"
      viewBox={vertical ? "0 -120 1000 470" : "0 0 1000 350"}
    >
      <m.path
        d={shape}
        fill="var(--surface)"
        stroke="var(--edge)"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
      />
      <m.path d={pill} fill="var(--pool)" style={{ opacity: pillOpacity }} />
    </svg>
  );
}
