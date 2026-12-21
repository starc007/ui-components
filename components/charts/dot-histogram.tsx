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
import { EASE_IN_OUT, EASE_OUT } from "@/lib/ease";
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
  hint: "Drag across the pile to take everything this low or lower",
  hintRange: "Drag across the dots to pick a range",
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
  countShare: "{count} {unit} · {share}",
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
  threshold: "{label}: threshold",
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
  /** "below" selects from the lowest value up to the pointer; "range" selects between where a drag starts and ends. Default: "below" */
  brush?: "below" | "range";
  /** Color of selected dots. Default: "#ef4444" */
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
const easeInOut = cubicBezier(...EASE_IN_OUT);
/** Share of the flight spent releasing dots oldest first, so the stream pours across the years. */
const STAGGER = 0.55;
const RELEASE_SECONDS = 1.8;
const PUT_BACK_SECONDS = 1.2;
/** Dots rain into the pile the first time it scrolls into view. */
const ENTER_SECONDS = 1.4;
/** Stable per-dot noise in [0, 1), so the stream and the rain look the same every time. */
const noise = (n: number) => {
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
};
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
  brush = "below",
  color = "#ef4444",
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
    const rank = new Float32Array(model.points.length);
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
    // Points are sorted by date, so this ranks the selection oldest first.
    let seen = 0;
    for (let i = 0; i < mask.length; i += 1)
      if (mask[i]) {
        rank[i] = count > 1 ? seen / (count - 1) : 0;
        seen += 1;
      }
    return { mask, rank, count, sum, peak };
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

  // A flight always starts from where every dot is drawn right now, so pressing the
  // pile mid-flight or releasing mid-return turns the stream around without a jump.
  const flight = useRef<{
    start: DotLayout;
    dest: DotLayout;
    stream: Uint8Array;
    rank: Float32Array;
    reverse: boolean;
  } | null>(null);
  const drawn = useRef<DotLayout | null>(null);
  const progress = useRef(0);
  const latest = useRef({ from, to, selection });
  useLayoutEffect(() => {
    latest.current = { from, to, selection };
    // A resize while the timeline is open moves the resting dots with it.
    const air = flight.current;
    if (air && progress.current >= 1)
      air.dest = air.reverse ? (from ?? air.dest) : released && to ? to : air.dest;
  });

  // Drawing. Flight and entrance progress live outside React so a frame never re-renders.
  const entrance = useRef(0);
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
      const air = flight.current;
      const p = progress.current;
      const moving = air !== null && p < 1;
      // At rest, dots sit where the last flight left them: the timeline, or the pile.
      const resting = air && !moving ? air.dest : from;
      const n = model.points.length;
      if (drawn.current?.x.length !== n)
        drawn.current = { x: new Float32Array(n), y: new Float32Array(n), r: new Float32Array(n) };
      const out = drawn.current;
      const enter = entrance.current;
      // Five fills, each one path: plain, dimmed, hovered, and two tones of selected dots.
      const paths = [new Path2D(), new Path2D(), new Path2D(), new Path2D(), new Path2D()];
      const hasRange = range !== null;
      model.points.forEach((point, i) => {
        const flying = moving && air.stream[i] === 1;
        const selected = flying || selection.mask[i] === 1;
        const group = selected
          ? noise(i + 0.5) < 0.35
            ? 4
            : 3
          : hasRange
            ? 1
            : hover === point.bin
              ? 2
              : 0;
        let x = resting.x[i];
        let y = resting.y[i];
        let r = resting.r[i];
        if (moving) {
          x = air.start.x[i];
          y = air.start.y[i];
          r = air.start.r[i];
          const tx = air.dest.x[i];
          const ty = air.dest.y[i];
          const tr = air.dest.r[i];
          if (flying) {
            // Each dot rides a cubic curve that lifts out of the pile and sets down
            // on its year, with a sideways sway that is widest mid-air. Oldest
            // dots leave first; on the way back the newest do.
            const order = air.reverse ? 1 - air.rank[i] : air.rank[i];
            const local = Math.min(1, Math.max(0, (p - order * STAGGER) / (1 - STAGGER)));
            const u = easeInOut(local);
            const v = 1 - u;
            const lift = height * (0.2 + noise(i + 3) * 0.2);
            const sway = Math.sin(Math.PI * u) * (noise(i + 9) - 0.5) * 32;
            x = v * v * v * x + 3 * v * v * u * x + 3 * v * u * u * tx + u * u * u * tx + sway;
            y =
              v * v * v * y +
              3 * v * v * u * (y - lift) +
              3 * v * u * u * (ty - lift * 0.5) +
              u * u * u * ty +
              sway * 0.5;
            r += (tr - r) * u;
          } else {
            const u = ease(Math.min(1, p / 0.5));
            x += (tx - x) * u;
            y += (ty - y) * u;
            r += (tr - r) * u;
          }
        }
        out.x[i] = x;
        out.y[i] = y;
        out.r[i] = r;
        if (enter < 1) {
          const local = Math.min(1, Math.max(0, (enter - noise(i + 11) * 0.6) / 0.4));
          if (local <= 0) return;
          y -= (1 - ease(local)) * height * (0.3 + noise(i + 5) * 0.5);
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
        [style.color, 0.18],
        [style.color, 0.9],
        [color, 1],
        [color, 0.55],
      ];
      paths.forEach((path, i) => {
        context.globalAlpha = fills[i][1];
        context.fillStyle = fills[i][0];
        context.fill(path);
      });
      // Year axis under the timeline fades in as the stream arrives, and out on the way back.
      const alpha = moving
        ? air.reverse
          ? 1 - ease(Math.min(1, p / 0.5))
          : ease(Math.min(1, Math.max(0, (p - 0.15) / 0.35)))
        : released
          ? 1
          : 0;
      if (alpha > 0) {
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

  const hasPoints = model.points.length > 0;
  useEffect(() => {
    const node = plotRef.current;
    if (!hasPoints || !node || entrance.current >= 1) return;
    if (reduce || typeof IntersectionObserver === "undefined") {
      entrance.current = 1;
      draw.current();
      return;
    }
    let controls: ReturnType<typeof animate> | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        controls = animate(0, 1, {
          duration: ENTER_SECONDS,
          ease: "linear",
          onUpdate: (value) => {
            entrance.current = value;
            draw.current();
          },
        });
      },
      { threshold: 0.2 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      if (controls) {
        controls.stop();
        entrance.current = 1;
      }
    };
  }, [reduce, hasPoints]);

  const hasFlown = useRef(false);
  useEffect(() => {
    const { from: home, to: away, selection: picked } = latest.current;
    if (!home || (!released && !hasFlown.current)) return;
    const dest = released ? away : home;
    if (!dest) return;
    hasFlown.current = true;
    const previous = flight.current;
    const now = drawn.current;
    const copy = (layout: DotLayout) => ({
      x: layout.x.slice(),
      y: layout.y.slice(),
      r: layout.r.slice(),
    });
    flight.current = {
      start: now && now.x.length === dest.x.length ? copy(now) : copy(home),
      dest,
      // Out: the new selection streams. Back: whatever is in the timeline streams home.
      stream: released ? picked.mask : (previous?.stream ?? picked.mask),
      rank: released ? picked.rank : (previous?.rank ?? picked.rank),
      reverse: !released,
    };
    if (reduce) {
      progress.current = 1;
      draw.current();
      return;
    }
    progress.current = 0;
    const controls = animate(0, 1, {
      duration: released ? RELEASE_SECONDS : PUT_BACK_SECONDS,
      ease: "linear",
      onUpdate: (value) => {
        progress.current = value;
        draw.current();
      },
    });
    return () => controls.stop();
  }, [released, reduce]);

  // Brush. Pressing the pile while the timeline is open puts the dots back and starts over.
  const anchor = useRef<{ bin: number; previous: BinRange | null; wasReleased: boolean } | null>(
    null,
  );
  const binAt = (clientX: number) => {
    const bounds = plotRef.current?.getBoundingClientRect();
    if (!bounds?.width) return 0;
    return Math.min(
      binCount - 1,
      Math.max(0, Math.floor(((clientX - bounds.left) / bounds.width) * binCount)),
    );
  };
  const brushTo = (bin: number, start: number): BinRange =>
    brush === "below" ? [0, bin + 1] : [Math.min(start, bin), Math.max(start, bin) + 1];
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const bin = binAt(event.clientX);
    anchor.current = { bin, previous: range, wasReleased: released };
    if (released) setReleased(false);
    setDragging(true);
    setHover(null);
    commitRange(brushTo(bin, bin));
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (anchor.current) commitRange(brushTo(binAt(event.clientX), anchor.current.bin));
    else if (canHover && event.pointerType !== "touch" && !released)
      setHover(binAt(event.clientX));
  };
  const endDrag = (cancelled: boolean) => {
    const drag = anchor.current;
    if (!drag) return;
    anchor.current = null;
    setDragging(false);
    if (cancelled) {
      commitRange(drag.previous);
      if (drag.wasReleased) setReleased(true);
    } else if (autoRelease) setReleased(true);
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
            {released && range ? answer : brush === "below" ? t("hint") : t("hintRange")}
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
              "cursor-crosshair",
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
                className="pointer-events-none absolute flex flex-col gap-0.5 whitespace-nowrap rounded-lg border border-border bg-background px-2 py-1 font-mono text-[11px] leading-tight tabular-nums"
                style={{
                  top: Math.max(0, hoverTop - 44),
                  ...(hoverBin.index * column > width / 2
                    ? { right: width - (hoverBin.index + 1) * column }
                    : { left: hoverBin.index * column }),
                }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={chipFade}
              >
                <span className="text-muted-foreground">
                  {describeRange(hoverBin.index, hoverBin.index + 1)}
                </span>
                <span className="text-foreground">
                  {t("countShare", {
                    count: hoverBin.count,
                    unit,
                    share: `${((hoverBin.count / model.points.length) * 100).toFixed(1)}%`,
                  })}
                </span>
              </motion.span>
            ) : null}
          </AnimatePresence>
          {brush === "range" ? (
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
          ) : null}
          <input
            type="range"
            className="sr-only"
            min={0}
            max={binCount - 1}
            step={1}
            value={endIndex}
            disabled={released}
            aria-label={brush === "range" ? t("rangeEnd", { label }) : t("threshold", { label })}
            aria-valuetext={formatValue(model.bins[endIndex].high)}
            onChange={(event) => {
              const hi = Number(event.target.value);
              commitRange(brush === "range" ? [Math.min(startIndex, hi), hi + 1] : [0, hi + 1]);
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
