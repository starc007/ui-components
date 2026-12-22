import { niceDomain } from "../xy/scale";

export interface DotHistogramPoint {
  /** Stable id for the point, such as a date key. */
  id: string;
  /** Value placed on the x axis, such as a daily change in percent. */
  value: number;
  /** When the point happened, as a Date, ISO string or timestamp. The timeline view stacks points by its year. */
  date: Date | string | number;
}

export interface DotHistogramRange {
  /** Lower edge of the selected range, in data units. Equals the domain minimum when it includes the lowest bin. */
  low: number;
  /** Upper edge of the selected range, in data units. Equals the domain maximum when it includes the highest bin. */
  high: number;
  /** Number of points inside the range. */
  count: number;
}

export interface DotHistogramBin {
  index: number;
  low: number;
  high: number;
  count: number;
}

interface PreparedPoint {
  id: string;
  value: number;
  time: number;
  year: number;
  bin: number;
  slot: number;
}

const quantile = (sorted: number[], q: number) => {
  if (!sorted.length) return 0;
  const position = (sorted.length - 1) * q;
  const base = Math.floor(position);
  const next = sorted[base + 1] ?? sorted[base];
  return sorted[base] + (next - sorted[base]) * (position - base);
};

/** Bin points by value. Points outside the domain fall into the edge bins. */
export function buildDotHistogram(
  data: readonly DotHistogramPoint[],
  binCount: number,
  domain?: readonly [number, number],
) {
  const valid: Omit<PreparedPoint, "bin" | "slot">[] = [];
  for (const point of data) {
    const time = new Date(point.date).getTime();
    if (!Number.isFinite(point.value) || !Number.isFinite(time)) continue;
    valid.push({ id: point.id, value: point.value, time, year: new Date(time).getFullYear() });
  }
  const sorted = valid.map((point) => point.value).sort((a, b) => a - b);
  // Clip the far tails by default so one crash day doesn't flatten the pile.
  const scale = niceDomain(
    domain ? [domain[0], domain[1]] : [quantile(sorted, 0.005), quantile(sorted, 0.995)],
    { count: 6, fixed: domain },
  );
  // Snap the column width to a round step so column edges read as clean values.
  const span = scale.max - scale.min || 1;
  const raw = span / Math.max(1, binCount);
  const power = 10 ** Math.floor(Math.log10(raw));
  const step =
    [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw * 0.8 && span / s >= 1) ?? raw;
  const bins = Math.max(1, Math.round(span / step));
  const width = span / bins;
  const binOf = (value: number) =>
    Math.min(bins - 1, Math.max(0, Math.floor((value - scale.min) / (width || 1))));
  const counts = new Array<number>(bins).fill(0);
  // Oldest first inside each column, so the timeline fills in the same order.
  const points: PreparedPoint[] = valid
    .sort((a, b) => a.time - b.time)
    .map((point) => {
      const bin = binOf(point.value);
      const slot = counts[bin];
      counts[bin] += 1;
      return { ...point, bin, slot };
    });
  const years = points.length
    ? { from: Math.min(...points.map((p) => p.year)), to: Math.max(...points.map((p) => p.year)) }
    : { from: 0, to: 0 };
  const binList: DotHistogramBin[] = counts.map((count, index) => ({
    index,
    low: scale.min + index * width,
    high: scale.min + (index + 1) * width,
    count,
  }));
  return {
    points,
    bins: binList,
    min: scale.min,
    max: scale.max,
    ticks: scale.ticks,
    years,
    maxCount: Math.max(1, ...counts),
  };
}

export type DotHistogramModel = ReturnType<typeof buildDotHistogram>;

/** Pitch and row length of a grid of dots that fits `count` dots in a column `width` × `height`. */
export function fitGrid(width: number, height: number, count: number, maxPitch = Infinity) {
  const ideal = Math.min(maxPitch, Math.sqrt((width * height) / Math.max(1, count)));
  const perRow = Math.max(1, Math.ceil(width / Math.max(ideal, 0.5)));
  return { pitch: width / perRow, perRow };
}

export interface DotLayout {
  x: Float32Array;
  y: Float32Array;
  r: Float32Array;
}

const DOT_FILL = 0.38;

/** Every dot stacked in its value column, bottom at `base`, using `height` of space. */
export function histogramLayout(
  model: DotHistogramModel,
  width: number,
  base: number,
  height: number,
): DotLayout {
  const n = model.points.length;
  const layout = { x: new Float32Array(n), y: new Float32Array(n), r: new Float32Array(n) };
  const column = width / model.bins.length;
  const { pitch, perRow } = fitGrid(column, height, model.maxCount);
  const radius = Math.max(0.5, pitch * DOT_FILL);
  model.points.forEach((point, i) => {
    const col = point.slot % perRow;
    const row = Math.floor(point.slot / perRow);
    layout.x[i] = point.bin * column + (col + 0.5) * pitch;
    layout.y[i] = base - (row + 0.5) * pitch;
    layout.r[i] = radius;
  });
  return layout;
}

/** Selected dots stacked by year between `top` and `base`; every other dot in a short pile below. */
export function timelineLayout(
  model: DotHistogramModel,
  selected: Uint8Array,
  width: number,
  height: number,
  timelineBase: number,
  histogramHeight: number,
  maxPitch: number,
): DotLayout {
  const pile = histogramLayout(model, width, height, histogramHeight);
  const yearCount = model.years.to - model.years.from + 1;
  const column = width / yearCount;
  const usable = column * 0.84;
  const perYear = new Array<number>(yearCount).fill(0);
  model.points.forEach((point, i) => {
    if (selected[i]) perYear[point.year - model.years.from] += 1;
  });
  const { pitch, perRow } = fitGrid(usable, timelineBase * 0.92, Math.max(...perYear), maxPitch);
  const radius = Math.max(0.5, pitch * DOT_FILL);
  const filled = new Array<number>(yearCount).fill(0);
  model.points.forEach((point, i) => {
    if (!selected[i]) return;
    const year = point.year - model.years.from;
    const slot = filled[year];
    filled[year] += 1;
    const left = year * column + (column - perRow * pitch) / 2;
    pile.x[i] = left + ((slot % perRow) + 0.5) * pitch;
    pile.y[i] = timelineBase - (Math.floor(slot / perRow) + 0.5) * pitch;
    pile.r[i] = radius;
  });
  return pile;
}
