"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion, useSpring } from "motion/react";
import {
  type ComponentProps,
  type PointerEvent,
  type ReactNode,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/motion/button/base";
import { Tooltip } from "@/components/motion/tooltip";
import { EASE_OUT, SPRING_GLIDE } from "@/lib/ease";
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
import { useDots } from "./dot-histogram/use-dots";
import { type ElementSize, useElementSize } from "./xy/use-width";

export type { DotHistogramPoint, DotHistogramRange } from "./dot-histogram/model";

export const dotHistogramMessages = {
  label: "Dot histogram",
  unit: "points",
  empty: "No data",
  hint: "Drag across the pile to take everything this low or lower",
  hintRange: "Drag across the dots to pick a range",
  hintAdjust: "Drag an edge or the whole box to change it",
  clear: "Clear selection",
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
  /** What a new drag selects: "range" takes from where the drag starts to where it ends, "below" always takes the lowest value up to the pointer. Either edge can be moved afterwards. Default: "range" */
  brush?: "below" | "range";
  /** Color of selected dots. Default: "#ef4444" */
  color?: string;
  /** Formats values on the axis, in range labels and in the average. Defaults to up to 2 decimals. */
  formatValue?: (value: number) => string;
  /** Lay a new selection out by year as soon as its drag ends. Adjusting an existing one waits for the button. Default: true */
  autoRelease?: boolean;
  /** Called with the selected range while it changes, or null when it clears. */
  onSelectionChange?: (range: DotHistogramRange | null) => void;
  /** Classes merged onto the plot; set its height here. Default height: 18rem */
  plotClassName?: string;
  /** Override any built-in string. */
  labels?: Partial<DotHistogramMessages>;
}

const defaultFormat = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 2 });
const PAD = 6;
const FADE = { duration: 0.12, ease: EASE_OUT };
/** Center a label of `size` on `center` without leaving the plot. */
const clampLabel = (center: number, size: number, width: number) =>
  Math.max(0, Math.min(width - size, center - size / 2));

type BinRange = readonly [number, number];

/** What a press on the plot would do: start a selection, move one of its edges, or move all of it. */
type Grip = "new" | "start" | "end" | "move";
interface Drag {
  grip: Grip;
  /** Pointer position at the press, in columns. */
  from: number;
  previous: BinRange | null;
  wasReleased: boolean;
  /** False until the pointer changes something. */
  moved: boolean;
}
const GRIP_CURSOR: Record<Grip, string> = {
  new: "cursor-crosshair",
  start: "cursor-ew-resize",
  end: "cursor-ew-resize",
  move: "cursor-grab active:cursor-grabbing",
};
/** How far outside an edge still grabs it, in px. */
const EDGE_REACH = { mouse: 8, touch: 18 };
/** Selections in the thin tails are only a few dots tall, so the box can be grabbed up to this height. */
const MIN_GRAB_HEIGHT = 44;

/** Dot histogram you drag across to select a range; the selection then flies into a timeline by year. */
export function DotHistogram({
  data,
  title,
  label: labelProp,
  unit: unitProp,
  bins = 48,
  domain,
  brush = "range",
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
  const [grip, setGrip] = useState<Grip>("new");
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

  // Selection box: from the tallest selected column down to the baseline.
  const columnTop = (tallest: number) =>
    Math.max(0, base - Math.ceil(tallest / grid.perRow) * grid.pitch - PAD);
  const box =
    range && !released
      ? {
          left: range[0] * column,
          right: range[1] * column,
          top: columnTop(
            Math.max(...model.bins.slice(range[0], range[1]).map((bin) => bin.count)),
          ),
        }
      : null;
  const hoverBin = hover !== null && !range && !dragging && !released ? model.bins[hover] : null;

  const chipRef = useRef<HTMLDivElement>(null);
  useDots({
    canvasRef,
    plotRef,
    model,
    width,
    height,
    home: from,
    timeline: to,
    released,
    selection,
    hasRange: range !== null,
    hover: hoverBin?.index ?? null,
    box,
    color,
    timelineBase,
    reduce: Boolean(reduce),
    onFrame: (sim) => {
      // The label rides on the box, which the canvas draws.
      const chip = chipRef.current;
      if (!chip) return;
      const x = clampLabel((sim.box.left + sim.box.right) / 2, chip.offsetWidth, width);
      chip.style.transform = `translate3d(${x}px, ${Math.max(-10, sim.box.top - 32)}px, 0)`;
    },
  });

  // The hover card glides between columns, and appears in place on the first one.
  const cardRef = useRef<HTMLDivElement>(null);
  const cardX = useSpring(0, SPRING_GLIDE);
  const cardY = useSpring(0, SPRING_GLIDE);
  const cardShown = useRef(false);
  const cardCenter = hoverBin ? (hoverBin.index + 0.5) * column : null;
  const cardTop = hoverBin ? columnTop(hoverBin.count) : 0;
  useLayoutEffect(() => {
    if (cardCenter === null) {
      cardShown.current = false;
      return;
    }
    const x = clampLabel(cardCenter, cardRef.current?.offsetWidth ?? 0, width);
    const y = Math.max(0, cardTop - 44);
    if (cardShown.current && !reduce) {
      cardX.set(x);
      cardY.set(y);
    } else {
      cardX.jump(x);
      cardY.jump(y);
    }
    cardShown.current = true;
  }, [cardCenter, cardTop, width, reduce, cardX, cardY]);

  // Brush. A press grabs the selection it lands on, or starts a new one anywhere else.
  // Pressing while the timeline is open puts the dots back and starts over.
  const drag = useRef<Drag | null>(null);
  const endInput = useRef<HTMLInputElement>(null);
  const columnAt = (clientX: number) => {
    const bounds = plotRef.current?.getBoundingClientRect();
    return bounds?.width ? ((clientX - bounds.left) / bounds.width) * binCount : 0;
  };
  const binAt = (position: number) => Math.min(binCount - 1, Math.max(0, Math.floor(position)));
  const gripAt = (event: PointerEvent<HTMLDivElement>): Grip => {
    const bounds = plotRef.current?.getBoundingClientRect();
    if (!box || !bounds) return "new";
    // The box is in layout pixels; a scaled parent makes screen pixels differ.
    const zoom = bounds.width / width || 1;
    const x = (event.clientX - bounds.left) / zoom;
    const y = (event.clientY - bounds.top) / zoom;
    const reach = event.pointerType === "touch" ? EDGE_REACH.touch : EDGE_REACH.mouse;
    if (y < Math.min(box.top - reach, base - MIN_GRAB_HEIGHT)) return "new";
    if (x < box.left - reach || x > box.right + reach) return "new";
    // A narrow box keeps its middle third for moving.
    const inside = Math.min(reach, (box.right - box.left) / 3);
    if (x > box.right - inside) return "end";
    if (x < box.left + inside) return "start";
    return "move";
  };
  const dragTo = ({ grip: held, from: start, previous }: Drag, position: number): BinRange => {
    if (held === "new" || !previous) {
      const bin = binAt(position);
      const first = binAt(start);
      return brush === "below" ? [0, bin + 1] : [Math.min(first, bin), Math.max(first, bin) + 1];
    }
    const [low, high] = previous;
    const shift = Math.round(position - start);
    if (held === "move") {
      const by = Math.max(-low, Math.min(binCount - high, shift));
      return [low + by, high + by];
    }
    // An edge dragged past the other one swaps with it, and the box never gets thinner than a column.
    const fixed = held === "start" ? high : low;
    const edge = Math.max(0, Math.min(binCount, (held === "start" ? low : high) + shift));
    if (edge === fixed) return held === "start" ? [fixed - 1, fixed] : [fixed, fixed + 1];
    return [Math.min(edge, fixed), Math.max(edge, fixed)];
  };
  const clear = () => {
    setReleased(false);
    commitRange(null);
  };
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || drag.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const held = gripAt(event);
    const next: Drag = {
      grip: held,
      from: columnAt(event.clientX),
      previous: range,
      wasReleased: released,
      moved: false,
    };
    drag.current = next;
    setGrip(held);
    setDragging(true);
    setHover(null);
    // With a selection on screen, wait: a press that never moves clears it instead.
    if (held !== "new" || box) return;
    next.moved = true;
    if (released) setReleased(false);
    commitRange(dragTo(next, next.from));
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const held = drag.current;
    if (held) {
      const position = columnAt(event.clientX);
      if (!held.moved && Math.abs(position - held.from) * column < 4) return;
      held.moved = true;
      commitRange(dragTo(held, position));
    } else if (canHover && event.pointerType !== "touch") {
      setGrip(gripAt(event));
      if (!released) setHover(binAt(columnAt(event.clientX)));
    }
  };
  const endDrag = (cancelled: boolean) => {
    const held = drag.current;
    if (!held) return;
    drag.current = null;
    setDragging(false);
    if (cancelled) {
      commitRange(held.previous);
      if (held.wasReleased) setReleased(true);
    } else if (held.grip === "new") {
      if (!held.moved) clear();
      else if (autoRelease) setReleased(true);
    }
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

  const startIndex = range ? range[0] : 0;
  const endIndex = range ? range[1] - 1 : binCount - 1;
  const status = released && range ? "answer" : range && !dragging ? "adjust" : "hint";
  const line =
    status === "answer"
      ? answer
      : status === "adjust"
        ? t("hintAdjust")
        : brush === "below"
          ? t("hint")
          : t("hintRange");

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
          <p aria-live="polite" className="min-h-8 text-xs text-muted-foreground sm:min-h-4">
            <motion.span
              key={status}
              className="block"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
            >
              {line}
            </motion.span>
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
              GRIP_CURSOR[released ? "new" : grip],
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
                className="pointer-events-none absolute top-0 left-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={FADE}
              >
                <div
                  ref={chipRef}
                  className="flex w-max items-center gap-1 whitespace-nowrap rounded-full border border-border bg-background py-0.5 pr-0.5 pl-2 font-mono text-[11px] tabular-nums text-foreground"
                >
                  <span aria-hidden="true">
                    {t("rangeChip", {
                      range: describeRange(range[0], range[1]),
                      count: selection.count,
                      unit,
                    })}
                  </span>
                  <Tooltip content={t("clear")}>
                    <button
                      type="button"
                      aria-label={t("clear")}
                      className={cn(
                        "relative grid size-5 place-items-center rounded-full text-muted-foreground outline-none transition-colors before:absolute before:-inset-2 hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                        !dragging && "pointer-events-auto",
                      )}
                      onClick={(event) => {
                        clear();
                        // Opened by keyboard: keep focus in the chart once this button is gone.
                        if (event.detail === 0) endInput.current?.focus();
                      }}
                    >
                      <X aria-hidden="true" className="size-3" />
                    </button>
                  </Tooltip>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
          <AnimatePresence>
            {hoverBin ? (
              <motion.div
                key="hover"
                ref={cardRef}
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 flex w-max flex-col gap-0.5 whitespace-nowrap rounded-lg border border-border bg-background px-2 py-1 font-mono text-[11px] leading-tight tabular-nums"
                style={{ x: cardX, y: cardY }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={FADE}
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
              </motion.div>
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
            ref={endInput}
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
