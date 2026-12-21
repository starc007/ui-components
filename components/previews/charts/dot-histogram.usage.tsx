"use client";

import { DotHistogram, type DotHistogramPoint } from "@/components/charts/dot-histogram";

/** One point per day: the day's move in percent and its date.
 * Drag across the pile to select a range; on release the selected days
 * fly into a timeline by year, and "Put back" returns them. */
export function DotHistogramExample({ days }: { days: readonly DotHistogramPoint[] }) {
  return (
    <DotHistogram
      data={days}
      title="Daily moves"
      label="Daily index moves"
      unit="days"
      domain={[-5, 5]}
      formatValue={(value) => `${value > 0 ? "+" : ""}${value.toFixed(2)}%`}
    />
  );
}
