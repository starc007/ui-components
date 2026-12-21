"use client";

import { AnimatePresence, animate, cubicBezier, motion, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/motion/button/base";
import { EASE_OUT } from "@/lib/ease";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMessages } from "@/lib/i18n";
import { TOUCH_GESTURE_CONTENT_CLASS } from "@/lib/touch";
import { cn } from "@/lib/utils";
import {
  buildDotHistogram,
  type DotHistogramPoint,
  type DotHistogramRange,
  type DotLayout,
  fitGrid,
  histogramLayout,
  timelineLayout,
} from "./dot-histogram/model";
import { labelStride } from "./xy/scale";
import { type ElementSize, useElementSize } from "./xy/use-width";

export type { DotHistogramPoint, DotHistogramRange } from "./dot-histogram/model";

export const dotHistogramMessages = {
  label: "Dot histogram",
  unit: "points",
  empty: "No data",
  hint: "Drag across the dots to pick a range",
  answer: "About {perYear} a year, {count} {unit} in all",
  answerRare: "About once every {years} years, {count} {unit} in all",
  showTimeline: "Show by year",
  putBack: "Put back",
  all: "All",
  below: "Below {value}",
  above: "Above {value}",
  between: "{low} to {high}",
  everything: "Every value",
  rangeChip: "{range} · {count} {unit}",
  count: "Count",
  often: "How often",
  oftenValue: "1 in {n}",
  average: "Average",
  peak: "Busiest year",
  peakValue: "{year} · {count}",
  span: "Years",
  spanValue: "{from} to {to}",
  rangeStart: "{label}: range start",
  rangeEnd: "{label}: range end",
  caption: "{label} data",
  rangeHeader: "Range",
  countHeader: "Count",
};
export type DotHistogramMessages = typeof dotHistogramMessages;

export interface DotHistogramProps extends Omit<ComponentProps<"section">, "title"> {
  /** One point per event, such as one trading day. Points without a finite value or date are skipped. */
  data: readonly DotHistogramPoint[];
  /** Heading shown above the plot. */
  title?: ReactNode;
  /** Chart name, used in its accessible labels. Default: "Dot histogram" */
  label?: string;
  /** Plural noun for a point, shown in counts. Default: "points" */
  unit?: string;
  /** Target number of value columns, rounded so each column spans a round step. Default: 48 */
  bins?: number;
  /** Fixed value range as [min, max]. Defaults to the 0.5th to 99.5th percentile, rounded out; outliers join the edge columns. */
  domain?: readonly [number, number];
  /** Color of selected dots. Default: "#0285f7" */
  color?: string;
  /** Formats values on the axis, in range labels and in the average. Defaults to up to 2 decimals. */
  formatValue?: (value: number) => string;
  /** Lay the selection out by year as soon as a drag ends. Default: true */
  autoRelease?: boolean;
  /** Called with the selected range while it changes, or null when it clears. */
  onSelectionChange?: (range: DotHistogramRange | null) => void;
  /** Classes merged onto the plot; set its height here. Default height: 18rem */
  plotClassName?: string;
  /** Override any built-in string. */
  labels?: Partial<DotHistogramMessages>;
}

const defaultFormat = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 2 });
const ease = cubicBezier(...EASE_OUT);
/** Share of the flight spent staggering dots from left to right before the last one leaves. */
const STAGGER = 0.4;
const RELEASE_SECONDS = 0.9;
const PUT_BACK_SECONDS = 0.65;
const PAD = 6;
const NICE_YEAR_STEPS = [1, 2, 5, 10, 20, 50, 100];

type BinRange = readonly [number, number];

/** Dot histogram you drag across to select a range; the selection then flies into a timeline by year. */
export function DotHistogram({
  data,
  title,
  label: labelProp,
  unit: unitProp,
  bins = 48,
  domain,
  color = "#0285f7",
  formatValue = defaultFormat,
  autoRelease = true,
  onSelectionChange,
  plotClassName,
  labels,
  className,
  ...props
}: DotHistogramProps) {
  const t = useMessages("dotHistogram", dotHistogramMessages, labels);
  const label = labelProp ?? t("label");
  const unit = unitProp ?? t("unit");
  const reduce = useReducedMotion();
  const canHover = useHoverCapable();
  const domainLow = domain?.[0];
  const domainHigh = domain?.[1];
  const model = useMemo(
    () =>
      buildDotHistogram(
        data,
        bins,
        domainLow !== undefined && domainHigh !== undefined ? [domainLow, domainHigh] : undefined,
      ),
    [data, bins, domainLow, domainHigh],
  );
  const binCount = model.bins.length;

  const [range, setRange] = useState<BinRange | null>(null);
  const [released, setReleased] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  // New data means new columns: drop a selection made against the old ones.
  const [rangeModel, setRangeModel] = useState(model);
  if (rangeModel !== model) {
    setRangeModel(model);
    setRange(null);
    setReleased(false);
    setHover(null);
  }

  const plotRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<ElementSize>({ width: 0, height: 0 });
  useElementSize(plotRef, setSize);
  const { width, height } = size;

  const selection = useMemo(() => {
    const mask = new Uint8Array(model.points.length);
    let count = 0;
    let sum = 0;
    const perYear = new Map<number, number>();
    model.points.forEach((point, i) => {
      if (range && point.bin >= range[0] && point.bin < range[1]) {
        mask[i] = 1;
        count += 1;
        sum += point.value;
        perYear.set(point.year, (perYear.get(point.year) ?? 0) + 1);
      }
    });
    let peak: { year: number; count: number } | null = null;
    for (const [year, n] of perYear) if (!peak || n > peak.count) peak = { year, count: n };
    return { mask, count, sum, peak };
  }, [model, range]);

  const column = width / binCount;
  const grid = fitGrid(column || 1, Math.max(1, height - PAD * 2), model.maxCount);
  const base = height - 1;
  const timelineBase = height * 0.5;
  const from = useMemo<DotLayout | null>(
    () => (width ? histogramLayout(model, width, height - 1, height - PAD * 2) : null),
    [model, width, height],
  );
  const to = useMemo<DotLayout | null>(
    () =>
      width && range
        ? timelineLayout(
            model,
            selection.mask,
            width,
            height - 1,
            height * 0.5,
            height * 0.34,
            fitGrid(width / binCount, height - PAD * 2, model.maxCount).pitch * 3,
          )
        : null,
    [model, selection.mask, width, height, range, binCount],
  );

  const commitRange = (next: BinRange | null) => {
    if (next?.[0] === range?.[0] && next?.[1] === range?.[1]) return;
    setRange(next);
    if (!onSelectionChange) return;
    if (!next) return onSelectionChange(null);
    let count = 0;
    for (let i = next[0]; i < next[1]; i += 1) count += model.bins[i].count;
    onSelectionChange({ low: model.bins[next[0]].low, high: model.bins[next[1] - 1].high, count });
  };

  // Drawing. The flight progress lives outside React so a frame never re-renders.
  const progress = useRef(0);
  const draw = useRef(() => {});
  useLayoutEffect(() => {
    draw.current = () => {
      const canvas = canvasRef.current;
      const context = canvas?.getContext("2d");
      if (!canvas || !context || !from || !width) return;
      const dpr = window.devicePixelRatio || 1;
      const pixelWidth = Math.round(width * dpr);
      const pixelHeight = Math.round(height * dpr);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);
      const style = getComputedStyle(canvas);
      const p = to ? progress.current : 0;
      // Four fills, each one path: plain, dimmed, hovered and selected dots.
      const paths = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
      const hasRange = range !== null;
      model.points.forEach((point, i) => {
        const selected = selection.mask[i] === 1;
        const group = selected ? 3 : hasRange ? 1 : hover === point.bin ? 2 : 0;
        let x = from.x[i];
        let y = from.y[i];
        let r = from.r[i];
        if (to && p > 0) {
          const delay = selected ? STAGGER * (from.x[i] / width) : 0;
          const local = ease(Math.min(1, Math.max(0, (p - delay) / (1 - STAGGER))));
          x += (to.x[i] - x) * local;
          y += (to.y[i] - y) * local;
          r += (to.r[i] - r) * local;
        }
        const path = paths[group];
        if (r < 1.25) path.rect(x - r, y - r, r * 2, r * 2);
        else {
          path.moveTo(x + r, y);
          path.arc(x, y, r, 0, Math.PI * 2);
        }
      });
      const fills: [string, number][] = [
        [style.color, 0.5],
        [style.color, 0.2],
        [style.color, 0.9],
        [color, 1],
      ];
      paths.forEach((path, i) => {
        context.globalAlpha = fills[i][1];
        context.fillStyle = fills[i][0];
        context.fill(path);
      });
      // Year axis under the timeline fades in once most dots have landed.
      if (to && p > 0) {
        const alpha = ease(Math.min(1, Math.max(0, (p - 0.45) / 0.55)));
        const years = model.years.to - model.years.from + 1;
        const yearWidth = width / years;
        const stride = labelStride(years, width, 44);
        const step = NICE_YEAR_STEPS.find((s) => s >= stride) ?? stride;
        context.globalAlpha = alpha * 0.12;
        context.fillStyle = style.color;
        context.fillRect(0, timelineBase + 1, width, 1);
        context.globalAlpha = alpha * 0.55;
        context.font = `11px ${style.fontFamily}`;
        context.textAlign = "center";
        context.textBaseline = "top";
        for (let year = model.years.from; year <= model.years.to; year += 1) {
          if (year % step !== 0 && years > step) continue;
          const text = String(year);
          const half = context.measureText(text).width / 2;
          const x = Math.min(width - half, Math.max(half, (year - model.years.from + 0.5) * yearWidth));
          context.fillText(text, x, timelineBase + 6);
        }
      }
      context.globalAlpha = 1;
    };
    draw.current();
  });

  // Theme switches change the ink without a render.
  useEffect(() => {
    const observer = new MutationObserver(() => draw.current());
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style", "data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const target = released ? 1 : 0;
    if (reduce || progress.current === target) {
      progress.current = target;
      draw.current();
      return;
    }
    const controls = animate(progress.current, target, {
      duration: released ? RELEASE_SECONDS : PUT_BACK_SECONDS,
      ease: "linear",
      onUpdate: (value) => {
        progress.current = value;
        draw.current();
      },
    });
    return () => controls.stop();
  }, [released, reduce]);

  // Brush.
  const anchor = useRef<{ bin: number; previous: BinRange | null } | null>(null);
  const binAt = (clientX: number) => {
    const bounds = plotRef.current?.getBoundingClientRect();
    if (!bounds?.width) return 0;
    return Math.min(
      binCount - 1,
      Math.max(0, Math.floor(((clientX - bounds.left) / bounds.width) * binCount)),
    );
  };
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (released || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const bin = binAt(event.clientX);
    anchor.current = { bin, previous: range };
    setDragging(true);
    setHover(null);
    commitRange([bin, bin + 1]);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (anchor.current) {
      const bin = binAt(event.clientX);
      const start = anchor.current.bin;
      commitRange([Math.min(start, bin), Math.max(start, bin) + 1]);
    } else if (canHover && event.pointerType !== "touch" && !released) {
      setHover(binAt(event.clientX));
    }
  };
  const endDrag = (cancelled: boolean) => {
    if (!anchor.current) return;
    if (cancelled) commitRange(anchor.current.previous);
    anchor.current = null;
    setDragging(false);
    if (!cancelled && autoRelease) setReleased(true);
  };

  const describeRange = (lo: number, hi: number) => {
    const low = formatValue(model.bins[lo].low);
    const high = formatValue(model.bins[hi - 1].high);
    if (lo === 0 && hi === binCount) return t("everything");
    if (lo === 0) return t("below", { value: high });
    if (hi === binCount) return t("above", { value: low });
    return t("between", { low, high });
  };

  if (!model.points.length)
    return (
      <section aria-label={label} {...props} className={cn("w-full", className)}>
        <p className="py-12 text-center text-sm text-muted-foreground">{t("empty")}</p>
      </section>
    );

  const total = model.points.length;
  const count = range ? selection.count : total;
  const share = count / total;
  const average = range ? (count ? selection.sum / count : 0) : model.points.reduce((s, p) => s + p.value, 0) / total;
  const yearSpan = model.years.to - model.years.from + 1;
  const perYear = selection.count / yearSpan;
  const answer =
    perYear >= 1 || !selection.count
      ? t("answer", { perYear: Math.round(perYear), count: selection.count, unit })
      : t("answerRare", { years: Math.round(1 / perYear), count: selection.count, unit });

  // Selection box: from the tallest selected column down to the baseline.
  let boxTop = base;
  if (range) {
    let tallest = 0;
    for (let i = range[0]; i < range[1]; i += 1) tallest = Math.max(tallest, model.bins[i].count);
    boxTop = Math.max(0, base - Math.ceil(tallest / grid.perRow) * grid.pitch - PAD);
  }
  const hoverBin = hover !== null && !range && !dragging && !released ? model.bins[hover] : null;
  const hoverTop = hoverBin
    ? Math.max(0, base - Math.ceil(hoverBin.count / grid.perRow) * grid.pitch - PAD)
    : 0;
  const startIndex = range ? range[0] : 0;
  const endIndex = range ? range[1] - 1 : binCount - 1;
  const chipFade = { duration: 0.12, ease: EASE_OUT };

  return (
    <section
      aria-label={label}
      {...props}
      data-slot="dot-histogram"
      className={cn("min-w-0 w-full space-y-4", className)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          {title ? <p className="text-sm font-medium">{title}</p> : null}
          <p aria-live="polite" className="text-xs text-muted-foreground">
            {released && range ? answer : t("hint")}
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="min-w-24 shrink-0"
          disabled={!range}
          onClick={() => setReleased((value) => !value)}
        >
          {released ? t("putBack") : t("showTimeline")}
        </Button>
      </div>

      <div className="pb-6">
        <div
          ref={plotRef}
          className={cn(
            "relative h-72 min-w-0 rounded-sm has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-4 has-[input:focus-visible]:outline-ring",
            plotClassName,
          )}
        >
          <div aria-hidden="true" className="absolute inset-0">
            <canvas ref={canvasRef} className="size-full font-mono text-foreground" />
          </div>
          <div
            aria-hidden="true"
            className={cn(
              "absolute inset-0 touch-pan-y",
              TOUCH_GESTURE_CONTENT_CLASS,
              released ? "cursor-default" : "cursor-crosshair",
              dragging && "select-none",
            )}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => endDrag(false)}
            onPointerCancel={() => endDrag(true)}
            onPointerLeave={() => setHover(null)}
          />
          <AnimatePresence>
            {range && !released ? (
              <motion.div
                key="selection"
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0"
                style={{ left: range[0] * column, width: (range[1] - range[0]) * column, top: boxTop }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={chipFade}
              >
                <span className="absolute inset-0 rounded-[2px] bg-foreground/[0.03]" />
                <span className="absolute top-0 left-0 size-2 border-t border-l border-foreground/50" />
                <span className="absolute top-0 right-0 size-2 border-t border-r border-foreground/50" />
                <span className="absolute bottom-0 left-0 size-2 border-b border-l border-foreground/50" />
                <span className="absolute right-0 bottom-0 size-2 border-r border-b border-foreground/50" />
                <span
                  className={cn(
                    "absolute -top-7 whitespace-nowrap rounded-full border border-border bg-background px-2 py-0.5 font-mono text-[11px] tabular-nums text-foreground",
                    range[0] * column > width / 2 ? "right-0" : "left-0",
                  )}
                >
                  {t("rangeChip", {
                    range: describeRange(range[0], range[1]),
                    count: selection.count,
                    unit,
                  })}
                </span>
              </motion.div>
            ) : null}
          </AnimatePresence>
          <AnimatePresence>
            {hoverBin ? (
              <motion.span
                key="hover"
                aria-hidden="true"
                className="pointer-events-none absolute whitespace-nowrap rounded-full border border-border bg-background px-2 py-0.5 font-mono text-[11px] tabular-nums text-foreground"
                style={{
                  top: Math.max(0, hoverTop - 26),
                  ...(hoverBin.index * column > width / 2
                    ? { right: width - (hoverBin.index + 1) * column }
                    : { left: hoverBin.index * column }),
                }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={chipFade}
              >
                {t("rangeChip", {
                  range: t("between", {
                    low: formatValue(hoverBin.low),
                    high: formatValue(hoverBin.high),
                  }),
                  count: hoverBin.count,
                  unit,
                })}
              </motion.span>
            ) : null}
          </AnimatePresence>
          <input
            type="range"
            className="sr-only"
            min={0}
            max={binCount - 1}
            step={1}
            value={startIndex}
            disabled={released}
            aria-label={t("rangeStart", { label })}
            aria-valuetext={formatValue(model.bins[startIndex].low)}
            onChange={(event) => {
              const lo = Number(event.target.value);
              commitRange([lo, Math.max(lo, endIndex) + 1]);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") commitRange(null);
            }}
          />
          <input
            type="range"
            className="sr-only"
            min={0}
            max={binCount - 1}
            step={1}
            value={endIndex}
            disabled={released}
            aria-label={t("rangeEnd", { label })}
            aria-valuetext={formatValue(model.bins[endIndex].high)}
            onChange={(event) => {
              const hi = Number(event.target.value);
              commitRange([Math.min(startIndex, hi), hi + 1]);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") commitRange(null);
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-full mt-2 h-4 font-mono text-[11px] tabular-nums text-muted-foreground"
          >
            {model.ticks.map((tick) => {
              const position = (tick - model.min) / (model.max - model.min || 1);
              return (
                <span
                  key={tick}
                  className="absolute"
                  style={{
                    left: `${position * 100}%`,
                    transform: `translateX(${position <= 0 ? 0 : position >= 1 ? -100 : -50}%)`,
                  }}
                >
                  {formatValue(tick)}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-4 border-t border-border pt-4 text-xs sm:grid-cols-4">
        <div className="space-y-1.5">
          <dt className="text-muted-foreground">{t("count")}</dt>
          <dd className="font-mono font-medium tabular-nums">{count.toLocaleString("en-US")}</dd>
        </div>
        <div className="space-y-1.5">
          <dt className="text-muted-foreground">{t("often")}</dt>
          <dd className="font-mono font-medium tabular-nums">
            {!range
              ? t("all")
              : !count
                ? "–"
                : share >= 0.5
                  ? `${Math.round(share * 100)}%`
                  : t("oftenValue", { n: Math.round(1 / share) })}
          </dd>
        </div>
        <div className="space-y-1.5">
          <dt className="text-muted-foreground">{t("average")}</dt>
          <dd className="font-mono font-medium tabular-nums">
            {count ? formatValue(average) : "–"}
          </dd>
        </div>
        <div className="space-y-1.5">
          <dt className="text-muted-foreground">{range ? t("peak") : t("span")}</dt>
          <dd className="font-mono font-medium tabular-nums">
            {range
              ? selection.peak
                ? t("peakValue", { year: String(selection.peak.year), count: selection.peak.count })
                : "–"
              : t("spanValue", { from: String(model.years.from), to: String(model.years.to) })}
          </dd>
        </div>
      </dl>

      <div className="sr-only">
        <table>
          <caption>{t("caption", { label })}</caption>
          <thead>
            <tr>
              <th scope="col">{t("rangeHeader")}</th>
              <th scope="col">{t("countHeader")}</th>
            </tr>
          </thead>
          <tbody>
            {model.bins.map((bin) => (
              <tr key={bin.index}>
                <th scope="row">{describeRange(bin.index, bin.index + 1)}</th>
                <td>{bin.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
