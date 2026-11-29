"use client";

import { ChevronDown, LoaderCircle, Shrink, TriangleAlert } from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
  type MotionValue,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type Transition,
  type Variants,
} from "motion/react";
import { type ComponentProps, useCallback, useEffect, useId, useRef, useState } from "react";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { Tooltip } from "@/components/motion/tooltip";
import { EASE_OUT } from "@/lib/ease";
import { useDismiss, type DismissReason } from "@/lib/hooks/use-dismiss";
import { useMessages } from "@/lib/i18n";
import { PresenceGate } from "@/lib/presence-gate";
import { cn } from "@/lib/utils";

/** English defaults. Override per instance with `labels`, or app-wide with `LocaleProvider`. */
export const contextMeterMessages = {
  trigger: "Context window: {percent}% used, {used} of {limit} tokens",
  collapse: "Hide context breakdown",
  tokens: "/ {limit} tokens",
  free: "Free",
  warning: "Nearing the limit. Compact to free up space.",
  danger: "Almost full. Older messages may be dropped.",
  compact: "Compact",
  compacting: "Compacting",
  warningReached: "Context window {percent}% full",
};

export type ContextMeterMessages = typeof contextMeterMessages;

export interface ContextSegment {
  /** Stable id for the segment, used as its React key. */
  key: string;
  /** Name shown in the breakdown, e.g. "System prompt" or "Messages". */
  label: string;
  /** Tokens this segment takes up. */
  tokens: number;
}

export interface ContextMeterProps
  extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  /** What fills the context window, in display order. The meter shows their sum. */
  segments: ContextSegment[];
  /** Size of the context window in tokens. */
  limit: number;
  /** Share of the window (0 to 1) where the meter turns to the warning color. Default: 0.8 */
  warnAt?: number;
  /** Share of the window (0 to 1) where the meter turns to the danger color. Default: 0.95 */
  dangerAt?: number;
  /** Shows a Compact button in the panel and calls this when it is pressed. Shrink the segments yourself. */
  onCompact?: () => void;
  /** Shows the Compact button as busy and disables it while your compaction runs. Default: false */
  compacting?: boolean;
  /** Formats a token count for display. Default: compact notation, e.g. 42.1k */
  formatTokens?: (tokens: number) => string;
  /** Which way the pill grows into the panel. Default: "top" */
  side?: "top" | "bottom";
  /** The pill's edge the panel stays lined up with as it grows. Default: "start" */
  align?: "start" | "end";
  /** Override any built-in string, e.g. for translation. */
  labels?: Partial<ContextMeterMessages>;
}

type Level = "normal" | "warning" | "danger";

// The pill grows into the panel with a light overshoot that settles fast,
// a touch springier than SPRING_MORPH because this panel is a small readout
// rather than a menu. Local: only this morph wants it.
const MORPH_OPEN = { type: "spring", duration: 0.5, bounce: 0.2 } as const;
// Folding back lands on the pill with just a hint of give. Gentler than
// the open: the same bounce would pinch the 32px pill.
const MORPH_CLOSE = { type: "spring", duration: 0.4, bounce: 0.12 } as const;
// From the keyboard, or with reduced motion: no morph at all.
const INSTANT = { duration: 0 } as const;
// The ring and bar spring to new values with a slight settle. The bar's
// track clips at 100%, so an overshoot near full never draws past the end.
const FILL = { type: "spring", duration: 0.55, bounce: 0.18 } as const;
// On open the bar's segments spring out from zero one after another,
// starting once the panel has mostly grown.
const BAR_DELAY = 0.12;
const BAR_STAGGER = 0.05;
// The content fades out fast as the panel folds, so the fold reads clean.
const CONTENT_OUT = { duration: 0.12, ease: EASE_OUT } as const;
// The closed pill is fully round (half its h-8); the panel is rounded-2xl.
const PILL_RADIUS = 16;
const PANEL_RADIUS = 16;
// The pill and the panel's header share this row, so the morph is seamless.
const ROW = "flex h-8 items-center gap-1.5 pr-3 pl-2 text-xs font-medium";

// Ring geometry, in px: a 16px icon with a 2px stroke.
const RING = 16;
const STROKE = 2;
const R = (RING - STROKE) / 2;

// Segment shades, darkest first: one hue, so the meter matches any theme.
const SHADES = ["bg-primary", "bg-primary/65", "bg-primary/40", "bg-primary/25"];

const LEVEL_TEXT: Record<Level, string> = {
  normal: "text-primary",
  warning: "text-warning",
  danger: "text-destructive",
};

const LIST: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.03, delayChildren: 0.06 } },
};
const ITEM: Variants = {
  hidden: { opacity: 0, y: 4, filter: "blur(2px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.22, ease: EASE_OUT } },
};

const compactFormat = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

function defaultFormat(tokens: number) {
  return compactFormat.format(tokens).toLowerCase();
}

function shade(index: number) {
  return SHADES[Math.min(index, SHADES.length - 1)];
}

function Ring({ progress, level }: { progress: MotionValue<number>; level: Level }) {
  // A round cap draws a dot at 0, so the arc hides until there is something to show.
  const arcOpacity = useTransform(progress, (value) => (value > 0.001 ? 1 : 0));
  return (
    <svg
      width={RING}
      height={RING}
      viewBox={`0 0 ${RING} ${RING}`}
      aria-hidden="true"
      className={cn("shrink-0 -rotate-90 transition-colors duration-200", LEVEL_TEXT[level])}
    >
      <circle
        cx={RING / 2}
        cy={RING / 2}
        r={R}
        fill="none"
        stroke="currentColor"
        strokeWidth={STROKE}
        className="opacity-20"
      />
      <motion.circle
        cx={RING / 2}
        cy={RING / 2}
        r={R}
        fill="none"
        stroke="currentColor"
        strokeWidth={STROKE}
        strokeLinecap="round"
        style={{ pathLength: progress, opacity: arcOpacity }}
      />
    </svg>
  );
}

interface MeterBarProps {
  segments: ContextSegment[];
  /** Where each segment ends along the bar, 0 to 1. */
  ends: number[];
  fill: Transition;
  /** Spring each segment out from zero, one after another, as the bar mounts. */
  springIn: boolean;
}

/**
 * Each segment is a full-width layer scaled to where it ends, earlier ones on
 * top, and the gaps between them ride on translateX, so the bar animates on
 * transform alone. It mounts with each open, so the staggered spring out from
 * zero plays once per open and later changes spring without a delay.
 */
function MeterBar({ segments, ends, fill, springIn }: MeterBarProps) {
  const [entered, setEntered] = useState(!springIn);
  const delay = (index: number) => (entered ? 0 : BAR_DELAY + index * BAR_STAGGER);
  const last = segments.length - 1;
  return (
    <div aria-hidden="true" className="relative h-2 overflow-hidden rounded-full bg-muted">
      {segments
        .map((segment, index) => ({ segment, index }))
        .reverse()
        .map(({ segment, index }) => (
          <motion.div
            key={segment.key}
            className={cn("absolute inset-0 origin-left", shade(index))}
            initial={springIn ? { scaleX: 0 } : false}
            animate={{ scaleX: ends[index] }}
            transition={{ ...fill, delay: delay(index) }}
            onAnimationComplete={index === last ? () => setEntered(true) : undefined}
          />
        ))}
      {segments.map((segment, index) => (
        <motion.div
          key={segment.key}
          className="absolute inset-0"
          initial={springIn ? { x: "0%" } : false}
          animate={{ x: `${ends[index] * 100}%` }}
          transition={{ ...fill, delay: delay(index) }}
        >
          <span className="absolute inset-y-0 -left-px w-0.5 bg-background" />
        </motion.div>
      ))}
    </div>
  );
}

/**
 * A pill with a ring that shows how much of a model's context window a chat
 * uses. Pressing it grows the pill itself into a breakdown by segment with
 * what is left and, near the limit, a Compact action; it folds back into the
 * pill on close. The app owns the counting: pass the segments in and shrink
 * them when it compacts.
 */
export function ContextMeter({
  segments,
  limit,
  warnAt = 0.8,
  dangerAt = 0.95,
  onCompact,
  compacting = false,
  formatTokens = defaultFormat,
  side = "top",
  align = "start",
  labels,
  className,
  ...props
}: ContextMeterProps) {
  const t = useMessages("contextMeter", contextMeterMessages, labels);
  const reduce = useReducedMotion() ?? false;
  const baseId = useId();
  const surfaceId = `${baseId}-surface`;
  const panelId = `${baseId}-panel`;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpenState] = useState(false);
  // Opened or closed from the keyboard: skip the morph and move focus.
  const [instant, setInstant] = useState(false);
  // Set when the panel closes holding focus: the pill is unmounted while
  // open, so focus can only go back once it has mounted again.
  const restoreFocus = useRef(false);

  const used = segments.reduce((sum, segment) => sum + Math.max(0, segment.tokens), 0);
  const share = limit > 0 ? Math.min(1, used / limit) : 0;
  const percent = Math.round(share * 100);
  // From the rounded percent, so the color always agrees with the number shown.
  const level: Level =
    percent >= dangerAt * 100 ? "danger" : percent >= warnAt * 100 ? "warning" : "normal";
  const usedText = formatTokens(used);
  const limitText = formatTokens(limit);

  const setOpen = useCallback((next: boolean, now: boolean) => {
    if (!next && rootRef.current?.contains(document.activeElement)) restoreFocus.current = true;
    setInstant(now);
    setOpenState(next);
  }, []);

  const dismiss = useCallback(
    (reason: DismissReason) => setOpen(false, reason === "escape"),
    [setOpen],
  );
  useDismiss(open, dismiss, rootRef);

  useEffect(() => {
    if (open) {
      if (instant) headerRef.current?.focus();
      return;
    }
    if (!restoreFocus.current) return;
    restoreFocus.current = false;
    triggerRef.current?.focus();
  }, [open, instant]);

  // The ring's arc follows the share on one tween; reduced motion jumps.
  const progress = useMotionValue(share);
  useEffect(() => {
    if (reduce) {
      progress.set(share);
      return;
    }
    const controls = animate(progress, share, FILL);
    return () => controls.stop();
  }, [share, reduce, progress]);

  // Announce crossing into warning or danger, not every change in between.
  const [announcement, setAnnouncement] = useState("");
  const lastLevel = useRef(level);
  useEffect(() => {
    if (level === lastLevel.current) return;
    const rising = level !== "normal" && (lastLevel.current === "normal" || level === "danger");
    lastLevel.current = level;
    setAnnouncement(rising ? t("warningReached", { percent }) : "");
  }, [level, percent, t]);

  // Where each segment ends along the bar, 0 to 1.
  let running = 0;
  const ends = segments.map((segment) => {
    running += Math.max(0, segment.tokens);
    return limit > 0 ? Math.min(1, running / limit) : 0;
  });

  const morph = reduce || instant ? INSTANT : MORPH_OPEN;
  const fold = reduce || instant ? INSTANT : MORPH_CLOSE;
  const fill = reduce ? INSTANT : FILL;
  // Both surfaces sit on the same corner, so the panel grows away from it.
  const anchor = cn(
    "absolute",
    side === "top" ? "bottom-0" : "top-0",
    align === "start" ? "left-0" : "right-0",
  );

  const pillContent = (
    <>
      <Ring progress={progress} level={level} />
      {/* Fixed width so 9% and 100% take the same room and nothing shifts. */}
      <span className="w-[4ch] text-right tabular-nums">{percent}%</span>
    </>
  );
  // Points the way the panel folds back: down toward a pill below it, up otherwise.
  const chevron = (
    <ChevronDown
      aria-hidden="true"
      className={cn("size-4 text-muted-foreground", side === "bottom" && "rotate-180")}
    />
  );

  return (
    <div ref={rootRef} className={cn("relative inline-flex", className)} {...props}>
      {/* Reserves the pill's room: both surfaces are absolute, so the page
          around the meter never moves while it opens. */}
      <div aria-hidden inert className={cn(ROW, "invisible rounded-full border border-transparent")}>
        {pillContent}
      </div>

      <AnimatePresence initial={false} mode="popLayout">
        {!open ? (
          <motion.button
            key="pill"
            ref={triggerRef}
            layoutId={surfaceId}
            type="button"
            aria-expanded={false}
            aria-controls={panelId}
            aria-label={t("trigger", { percent, used: usedText, limit: limitText })}
            // `detail` is 0 for a click the keyboard made (Enter, Space): no morph.
            onClick={(event) => setOpen(true, event.detail === 0)}
            // The pill is what the panel folds back into, so its transition is the close.
            transition={fold}
            style={{ borderRadius: PILL_RADIUS }}
            className={cn(
              ROW,
              anchor,
              "z-10 border border-border bg-background text-foreground outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring",
            )}
          >
            <motion.span layout="position" className="flex items-center gap-1.5">
              {pillContent}
            </motion.span>
          </motion.button>
        ) : (
          <motion.div
            key="panel"
            layoutId={surfaceId}
            transition={morph}
            style={{ borderRadius: PANEL_RADIUS }}
            className={cn(
              anchor,
              "pointer-events-none z-30 w-72 max-w-[calc(100vw-2rem)] overflow-hidden border border-border bg-background text-foreground",
            )}
          >
            {/* The panel covers the returning pill for the whole fold, so its
                contents stop taking clicks and focus as soon as it leaves. */}
            <PresenceGate>
              {({ gate, isPresent }) => (
                <div
                  {...gate}
                  id={panelId}
                  className={cn("flex", side === "top" ? "flex-col-reverse" : "flex-col")}
                >
                  {/* Mirrors the pill on the edge it grew from, so the morph
                      reads as one surface; pressing it folds the panel back. */}
                  <motion.button
                    ref={headerRef}
                    type="button"
                    layout="position"
                    aria-expanded
                    aria-controls={panelId}
                    aria-label={t("collapse")}
                    onClick={(event) => setOpen(false, event.detail === 0)}
                    className={cn(ROW, "w-full outline-none focus-visible:bg-muted/60")}
                  >
                    {/* The ring and percent stay where they sat in the pill:
                        at the start edge, or the end edge for align="end". */}
                    {align === "end" && chevron}
                    {align === "end" && <span className="flex-1" />}
                    {pillContent}
                    {align === "start" && <span className="flex-1" />}
                    {align === "start" && chevron}
                  </motion.button>

                  {/* layout="position" keeps the content at its own size
                      while the surface scales, so nothing squashes in the
                      morph; it fades out fast as the panel folds back. */}
                  <motion.div
                    layout="position"
                    initial={false}
                    animate={{ opacity: isPresent ? 1 : 0 }}
                    transition={{ layout: morph, opacity: CONTENT_OUT }}
                  >
                  <motion.div
                    // A keyboard open or reduced motion shows the rows at once.
                    initial={reduce || instant ? false : "hidden"}
                    animate="show"
                    variants={LIST}
                    className="px-3 pt-1 pb-3"
                  >
                    <motion.div variants={ITEM} className="flex items-center gap-2">
                    <p className="flex min-w-0 flex-1 items-baseline gap-1.5 tabular-nums">
                      <AnimatedNumber
                        value={used}
                        format={(tokens) => formatTokens(Math.round(tokens))}
                        duration={reduce || instant ? 0 : 0.6}
                        startOnView={false}
                        className="text-xl font-semibold tracking-tight"
                      />
                      <span className="text-xs text-muted-foreground">
                        {t("tokens", { limit: limitText })}
                      </span>
                    </p>
                    {onCompact && (
                      <Tooltip content={compacting ? t("compacting") : t("compact")} side="top">
                        <button
                          type="button"
                          disabled={compacting}
                          aria-busy={compacting}
                          aria-label={compacting ? t("compacting") : t("compact")}
                          onClick={onCompact}
                          className={cn(
                            "inline-flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none",
                            level !== "normal" && LEVEL_TEXT[level],
                          )}
                        >
                          {compacting ? (
                            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                          ) : (
                            <Shrink aria-hidden="true" className="size-4" />
                          )}
                        </button>
                      </Tooltip>
                    )}
                    </motion.div>

                    <motion.div variants={ITEM} className="mt-2">
                      <MeterBar
                        segments={segments}
                        ends={ends}
                        fill={fill}
                        springIn={!(reduce || instant)}
                      />
                    </motion.div>

                    <ul className="mt-3 space-y-1.5 text-xs">
                      {segments.map((segment, index) => {
                        const tokens = Math.max(0, segment.tokens);
                        return (
                          <motion.li key={segment.key} variants={ITEM} className="flex items-center gap-2">
                            <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", shade(index))} />
                            <span className="min-w-0 flex-1 truncate">{segment.label}</span>
                            <span className="text-muted-foreground tabular-nums">{formatTokens(tokens)}</span>
                            <span className="w-[4ch] text-right text-muted-foreground tabular-nums">
                              {limit > 0 ? Math.round((tokens / limit) * 100) : 0}%
                            </span>
                          </motion.li>
                        );
                      })}
                      <motion.li variants={ITEM} className="flex items-center gap-2 text-muted-foreground">
                        <span aria-hidden="true" className="size-2 shrink-0 rounded-full border border-border" />
                        <span className="min-w-0 flex-1 truncate">{t("free")}</span>
                        <span className="tabular-nums">{formatTokens(Math.max(0, limit - used))}</span>
                        <span className="w-[4ch] text-right tabular-nums">{100 - percent}%</span>
                      </motion.li>
                    </ul>

                    {level !== "normal" && (
                      <motion.p
                        variants={ITEM}
                        className={cn("mt-3 flex items-start gap-1.5 text-xs", LEVEL_TEXT[level])}
                      >
                        <TriangleAlert aria-hidden="true" className="mt-px size-3.5 shrink-0" />
                        {level === "danger" ? t("danger") : t("warning")}
                      </motion.p>
                    )}

                  </motion.div>
                  </motion.div>
                </div>
              )}
            </PresenceGate>
          </motion.div>
        )}
      </AnimatePresence>

      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}
