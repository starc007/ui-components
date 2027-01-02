import { type MotionValue, motion as m, useTransform } from "motion/react";
import { surfacePaths } from "./geometry";

/** The bar, its filter row and the liquid neck between them, drawn as one outline. */
export function Surface({
  center,
  lag,
  row,
  rise,
  vertical,
}: Record<"center" | "lag" | "row" | "rise", MotionValue<number>> & {
  vertical: boolean;
}) {
  const shape = useTransform(
    () =>
      surfacePaths(center.get(), lag.get(), row.get(), rise.get(), vertical)
        .shape,
  );
  return (
    <svg
      className="beui-rd-surface absolute inset-0"
      aria-hidden="true"
      viewBox={vertical ? "0 -120 1000 470" : "0 0 1000 350"}
    >
      <m.path
        className="beui-rd-shell"
        d={shape}
        fill="var(--surface)"
        stroke="var(--edge)"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
