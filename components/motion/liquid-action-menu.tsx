"use client";

import { Plus, X } from "lucide-react";
import {
  animate,
  cubicBezier,
  type MotionValue,
  motion,
  motionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { type ReactNode, useCallback, useId, useLayoutEffect, useRef, useState } from "react";
import { EASE_OUT } from "@/lib/ease";
import { useControllable } from "@/lib/hooks/use-controllable";
import { useDismiss } from "@/lib/hooks/use-dismiss";
import { useMessages } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const liquidActionMenuMessages = {
  trigger: "Actions",
};

export type LiquidActionMenuMessages = typeof liquidActionMenuMessages;

/** One action in the menu. */
export interface LiquidActionItem {
  /** Stable key for the action. */
  id: string;
  /** Text shown in the pill. */
  label: string;
  /** Icon shown before the label, about 16px. */
  icon?: ReactNode;
  /** Called when the action is picked. */
  onSelect?: () => void;
  /** Shows the action but blocks picking it. Default: false. */
  disabled?: boolean;
}

export interface LiquidActionMenuProps {
  /** Actions, listed top to bottom. */
  items: LiquidActionItem[];
  /** Whether the menu is open (controlled). */
  open?: boolean;
  /** Initial open state when uncontrolled. Default: false. */
  defaultOpen?: boolean;
  /** Called when the menu opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Side of the trigger the actions rise toward. Default: "top". */
  side?: "top" | "bottom";
  /** How the pills line up against the trigger. Default: "end". */
  align?: "start" | "center" | "end";
  /** Space between pills and between the trigger and the nearest pill, in px. Default: 10. */
  gap?: number;
  /** Close the menu after an action is picked. Default: true. */
  closeOnSelect?: boolean;
  /** Icon in the trigger, turned 45 degrees while open. Default: a plus. */
  icon?: ReactNode;
  /** Translated strings. */
  labels?: Partial<LiquidActionMenuMessages>;
  /** Class names for the root. */
  className?: string;
  /** Class names for the trigger button. */
  triggerClassName?: string;
  /** Class names for every action pill. */
  itemClassName?: string;
}

type Box = { x: number; y: number; w: number; h: number };
type Geometry = { width: number; height: number; trigger: Box; items: Box[] };

// Each drop's progress runs linearly in time; the phases below carry their
// own easing. Closing plays exactly the same path backwards, at the same
// pace, wobble and bounce included, so the exit mirrors the entrance.
const DURATION = 0.65;
// Drops pinch off one at a time, farthest first, this far apart, so each
// shows its own neck as it tears away from the trigger.
const STAGGER = 0.05;
// Blur and alpha cut of the goo. At rest the gap (10px) stays clear of
// bridges; within about 5px two shapes melt into one with a neck.
const GOO_BLUR = 5;
const GOO_MATRIX = "1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9";
// While drops are moving the goo thickens to this blur, so drops 10px apart
// stay joined by threads (a stream up the column, a neck to the trigger).
// It eases back to GOO_BLUR as each drop settles, so resting pills never
// bridge and nothing pops when a drop hides.
const GOO_BLUR_ACTIVE = 7.5;
// The trigger's liquid swells by this share as a drop tears off it or is
// swallowed back, while that drop is within NECK of the rise from it.
const SWELL = 0.1;
const NECK = 0.35;
// A drop is a small capsule, this share of the trigger's width and height.
// It rises straight up the trigger's axis (until RISE of the progress), then
// spreads sideways into its pill (SPREAD to SPREAD_END) and wobbles there
// like jelly until the end.
const DROP_W = 0.42;
const DROP_H = 0.62;
const RISE = 0.36;
const SPREAD = 0.32;
const SPREAD_END = 0.53;
// Elastic landing: the drop rises this many px past its row and drops back
// (over BOUNCE_AT), then the pill swings wider and flatter by up to JELLY of
// its size and back narrower and taller, JELLY_SWINGS times, fading out by
// the end (from JELLY_FROM to 1). Width and height move against each other,
// so it reads as one volume. At the narrowest swing (about 6%) the label
// still clears the pill's padding.
const BOUNCE = 7;
const BOUNCE_AT = [0.29, 0.52] as const;
const JELLY = 0.17;
const JELLY_SWINGS = 1.5;
const JELLY_FROM = 0.5;
// Height gives this share of the width's change back, keeping the volume.
const JELLY_SQUASH = 0.7;
// Pressing a pill squashes its surface, which springs back wobbling. Much
// bouncier than SPRING_PRESS on purpose: it is the jelly, not a button
// press, and it only moves the pill's background, never its text.
const JELLY_PRESS = { type: "spring", stiffness: 650, damping: 13, mass: 0.6 } as const;
// The rise is held back at first, as if surface tension keeps the drop on a
// neck, then it snaps free and glides to a stop. Specific to this pull, so
// it is not one of the shared ease tokens.
const RISE_EASE = cubicBezier(0.5, 0, 0.15, 1);
// Px a drop pulls longer at full speed (it also thins a little), and px it
// flattens as it lands, just before it spreads.
const STRETCH = 9;
const LAND = 3;
// Pill reveal, as shares of progress: the outline first (the drop already
// has the pill's colour), then the icon, then the label, each from a blur.
const REVEAL = 0.51;
const SURFACE_IN = 0.58;
const ICON_IN = [0.53, 0.65] as const;
const LABEL_IN = [0.56, 0.7] as const;
const CONTENT_BLUR = 4;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOutCubic = (v: number) => 1 - (1 - v) ** 3;

/** A blur that clears over `[from, to]` and is dropped entirely at the end, so text renders crisp. */
function blurBetween(p: number, [from, to]: readonly [number, number]) {
  const k = clamp01((p - from) / (to - from));
  return k >= 1 ? "none" : `blur(${((1 - k) * CONTENT_BLUR).toFixed(2)}px)`;
}

const ALIGN = { start: "items-start", center: "items-center", end: "items-end" } as const;

function measure(root: HTMLElement, trigger: HTMLElement, rows: (HTMLElement | null)[]): Geometry {
  const box = (el: HTMLElement): Box => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
  return {
    width: root.offsetWidth,
    height: root.offsetHeight,
    trigger: box(trigger),
    items: rows.map((row) => (row ? box(row) : { x: 0, y: 0, w: 0, h: 0 })),
  };
}

function sameGeometry(a: Geometry | null, b: Geometry) {
  return a !== null && JSON.stringify(a) === JSON.stringify(b);
}

/** How far a drop has risen (0 to 1) and spread into its pill (0 to 1) at progress `p`. */
function phases(p: number) {
  return { rise: RISE_EASE(clamp01(p / RISE)), spread: easeOutCubic(clamp01((p - SPREAD) / (SPREAD_END - SPREAD))) };
}

/** Px past its row the drop has bounced at progress `p`. */
function bounceAt(p: number) {
  return BOUNCE * Math.sin(Math.PI * clamp01((p - BOUNCE_AT[0]) / (BOUNCE_AT[1] - BOUNCE_AT[0])));
}

/** The pill's jelly at progress `p`: positive is wider and flatter, negative
 * narrower and taller, fading out to exactly 0 at rest. */
function jellyAt(p: number) {
  const x = clamp01((p - JELLY_FROM) / (1 - JELLY_FROM));
  return JELLY * Math.sin(2 * JELLY_SWINGS * Math.PI * x) * (1 - x) ** 1.6;
}

/** Rise speed at progress `p`, 0 at rest and 1 at its fastest. */
function riseSpeed(p: number) {
  const x = clamp01(p / RISE);
  const slope = (RISE_EASE(Math.min(1, x + 0.02)) - RISE_EASE(Math.max(0, x - 0.02))) / 0.04;
  return clamp01(slope / 2.4);
}

/** The drop's outline at progress `p`, as a clip on a layer that covers the root. */
function clipFor(geo: Geometry, target: Box, p: number) {
  const t = geo.trigger;
  const { rise, spread } = phases(p);
  const fromX = t.x + t.w / 2;
  const fromY = t.y + t.h / 2;
  const toY = target.y + target.h / 2;
  // Up the trigger's own axis first (a little past its row and back), then
  // across into the pill's place.
  const cx = fromX + (target.x + target.w / 2 - fromX) * spread;
  const cy = fromY + (toY - fromY) * rise + Math.sign(toY - fromY) * bounceAt(p);
  const jelly = jellyAt(p);
  const dropW = t.w * DROP_W;
  const dropH = t.h * DROP_H;
  // Long and thin while fast, round as it slows, a little flat as it lands.
  const stretch = STRETCH * riseSpeed(p) * (1 - spread);
  const land = LAND * Math.sin(Math.PI * clamp01((p - (RISE - 0.1)) / 0.22)) * (1 - spread);
  const w = (dropW + (target.w - dropW) * spread - stretch * 0.3 + land) * (1 + jelly);
  const h = (dropH + (target.h - dropH) * spread + stretch - land) * (1 - jelly * JELLY_SQUASH);
  const r = Math.min(w, h) / 2;
  const top = cy - h / 2;
  const left = cx - w / 2;
  return `inset(${top}px ${geo.width - left - w}px ${geo.height - top - h}px ${left}px round ${r}px)`;
}

/**
 * A round trigger that opens a stack of action pills. Each pill buds off the
 * trigger as a drop of liquid, travels to its place and spreads into shape
 * before its label fades in; closing pulls them back in.
 */
export function LiquidActionMenu({
  items,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  side = "top",
  align = "end",
  gap = 10,
  closeOnSelect = true,
  icon,
  labels,
  className,
  triggerClassName,
  itemClassName,
}: LiquidActionMenuProps) {
  const t = useMessages("LiquidActionMenu", liquidActionMenuMessages, labels);
  const [open, setOpen] = useControllable(openProp, defaultOpen, onOpenChange);
  const reduce = useReducedMotion() ?? false;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const rowRefs = useRef<(HTMLLIElement | null)[]>([]);
  const [geo, setGeo] = useState<Geometry | null>(null);
  const id = useId();
  const listId = `${id}-list`;
  const gooId = `goo-${id.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  // Pills stay laid out while closed, so the root never changes size and the
  // blobs know where to go before the first open.
  useLayoutEffect(() => {
    const root = rootRef.current;
    const trigger = triggerRef.current;
    if (!root || !trigger) return;
    const update = () => {
      const next = measure(root, trigger, rowRefs.current.slice(0, items.length));
      setGeo((current) => (sameGeometry(current, next) ? current : next));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(root);
    for (const row of rowRefs.current) if (row) observer.observe(row);
    return () => observer.disconnect();
  }, [items]);

  // The action just picked, which pulls back last so the choice reads.
  const [picked, setPicked] = useState<string | null>(null);

  const close = useCallback(
    (refocus: boolean, pickedId: string | null = null) => {
      setPicked(pickedId);
      setOpen(false);
      if (refocus && rootRef.current?.contains(document.activeElement)) triggerRef.current?.focus();
    },
    [setOpen],
  );
  const dismiss = useCallback((reason: string) => close(reason === "escape"), [close]);
  useDismiss(open, dismiss, rootRef);

  // One progress value per action, shared by its blob in the goo layer and
  // its pill in the list. Created once per id and kept for the menu's life.
  const progressMap = useRef(new Map<string, MotionValue<number>>());
  const progressFor = (key: string) => {
    let value = progressMap.current.get(key);
    if (!value) {
      value = motionValue(open ? 1 : 0);
      progressMap.current.set(key, value);
    }
    return value;
  };

  // The goo follows the drops: thicker while any is moving, and the trigger
  // swells while one is tearing off it or merging back. Written straight to
  // the filter and the trigger's copy each frame, outside React.
  const blurRef = useRef<SVGFEGaussianBlurElement>(null);
  const discRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!geo || reduce) return;
    const values = items.flatMap((item) => progressMap.current.get(item.id) ?? []);
    const update = () => {
      let moving = 0;
      let leaving = 0;
      for (const value of values) {
        const p = value.get();
        moving = Math.max(moving, Math.sin(Math.PI * clamp01(p)));
        const { rise } = phases(p);
        if (p > 0.001 && rise < NECK) leaving = Math.max(leaving, Math.sin((Math.PI * rise) / NECK));
      }
      blurRef.current?.setAttribute("stdDeviation", (GOO_BLUR + (GOO_BLUR_ACTIVE - GOO_BLUR) * moving).toFixed(2));
      if (discRef.current) discRef.current.style.transform = `scale(${(1 + SWELL * leaving).toFixed(4)})`;
    };
    update();
    const stops = values.map((value) => value.on("change", update));
    return () => {
      for (const stop of stops) stop();
    };
  }, [items, geo, reduce]);

  const count = items.length;
  // Stagger slots. Opening: farthest leaves first. Closing: nearest goes
  // home first, except a picked action, which goes last.
  const nearestFirst = items.map((_, index) => (side === "top" ? count - 1 - index : index));
  const pickedIndex = picked === null ? -1 : items.findIndex((item) => item.id === picked);
  const slotFor = (index: number) => {
    if (open) return count - 1 - nearestFirst[index];
    if (pickedIndex === -1) return nearestFirst[index];
    if (index === pickedIndex) return count - 1;
    return nearestFirst[index] - (nearestFirst[index] > nearestFirst[pickedIndex] ? 1 : 0);
  };

  return (
    <div
      ref={rootRef}
      style={{ gap }}
      className={cn("pointer-events-none relative isolate inline-flex flex-col", ALIGN[align], className)}
    >
      {/* Goo layer: a copy of the trigger and one blob per action, blurred
          and cut back to solid shapes so they melt together up close. */}
      {geo ? (
        <div
          aria-hidden
          className="absolute inset-0 -z-10"
          style={{ filter: reduce ? undefined : `url(#${gooId})` }}
        >
          <svg width="0" height="0" className="absolute">
            <title>Liquid action menu effects</title>
            <defs>
              <filter id={gooId} x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
                <feGaussianBlur ref={blurRef} in="SourceGraphic" stdDeviation={GOO_BLUR} result="blur" />
                <feColorMatrix in="blur" type="matrix" values={GOO_MATRIX} result="goo" />
                <feComposite in="SourceGraphic" in2="goo" operator="atop" />
              </filter>
            </defs>
          </svg>
          <div
            ref={discRef}
            className="absolute rounded-full bg-primary"
            style={{ left: geo.trigger.x, top: geo.trigger.y, width: geo.trigger.w, height: geo.trigger.h }}
          />
          {reduce
            ? null
            : items.map((item, index) => {
                const target = geo.items[index];
                return target ? (
                  <Blob key={item.id} progress={progressFor(item.id)} geo={geo} target={target} />
                ) : null;
              })}
        </div>
      ) : null}

      {/* First in the DOM so Tab goes from the trigger into the actions;
          flex order puts it below or above them on screen. */}
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={t("trigger")}
        onClick={() => {
          if (open) return close(false);
          setPicked(null);
          setOpen(true);
        }}
        className={cn(
          "pointer-events-auto relative order-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full",
          "bg-primary text-primary-foreground outline-none",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          triggerClassName,
        )}
      >
        <motion.span
          aria-hidden
          className="inline-flex"
          initial={false}
          animate={{ rotate: open && !reduce ? 45 : 0 }}
          transition={{ duration: 0.3, ease: EASE_OUT }}
        >
          {icon ?? (reduce && open ? <X className="size-4" /> : <Plus className="size-4" />)}
        </motion.span>
      </button>

      <ul
        id={listId}
        inert={!open}
        style={{ gap }}
        className={cn(
          "flex flex-col",
          ALIGN[align],
          side === "top" ? "order-1" : "order-3",
          open && "pointer-events-auto",
        )}
      >
        {items.map((item, index) => (
          <Action
            key={item.id}
            ref={(node) => {
              rowRefs.current[index] = node;
            }}
            item={item}
            open={open}
            reduce={reduce}
            progress={progressFor(item.id)}
            delay={slotFor(index) * STAGGER}
            className={itemClassName}
            onPick={() => {
              item.onSelect?.();
              if (closeOnSelect) close(true, item.id);
            }}
          />
        ))}
      </ul>
    </div>
  );
}

function Action({
  ref,
  item,
  open,
  reduce,
  progress,
  delay,
  className,
  onPick,
}: {
  ref: (node: HTMLLIElement | null) => void;
  item: LiquidActionItem;
  open: boolean;
  reduce: boolean;
  progress: MotionValue<number>;
  delay: number;
  className?: string;
  onPick: () => void;
}) {
  // The pill's outline fades in over its landed drop, then the icon and the
  // label come out of a light blur; closing takes them away in reverse
  // before the drop lifts off.
  const opacity = useTransform(progress, reduce ? [0, 1] : [REVEAL, SURFACE_IN], [0, 1]);
  const iconOpacity = useTransform(progress, reduce ? [0, 1] : [...ICON_IN], [0, 1]);
  const iconFilter = useTransform(progress, (p) => (reduce ? "blur(0px)" : blurBetween(p, ICON_IN)));
  const labelOpacity = useTransform(progress, reduce ? [0, 1] : [...LABEL_IN], [0, 1]);
  const labelFilter = useTransform(progress, (p) => (reduce ? "blur(0px)" : blurBetween(p, LABEL_IN)));
  // The surface (fill and border) keeps the drop's jelly once the pill is
  // up; the icon and label sit on it unscaled, so text never warps.
  const surfaceX = useTransform(progress, (p) => (reduce ? 1 : 1 + jellyAt(p)));
  const surfaceY = useTransform(progress, (p) => (reduce ? 1 : 1 - jellyAt(p) * JELLY_SQUASH));

  useLayoutEffect(() => {
    const from = progress.get();
    const to = open ? 1 : 0;
    // Turned around mid-flight: carry on from here at once, over the share
    // of the trip that is left, instead of waiting out the stagger.
    const midFlight = from > 0.001 && from < 0.999;
    const full = reduce ? 0.15 : DURATION;
    const controls = animate(progress, to, {
      duration: midFlight ? full * Math.abs(to - from) : full,
      ease: "linear",
      delay: reduce || midFlight ? 0 : delay,
    });
    return () => controls.stop();
  }, [open, reduce, delay, progress]);

  return (
    <li ref={ref} className="flex">
      <motion.button
        type="button"
        disabled={item.disabled}
        onClick={onPick}
        style={{ opacity }}
        initial={false}
        animate="rest"
        whileTap={reduce ? undefined : "pressed"}
        className={cn(
          "group relative isolate inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-sm text-foreground outline-none",
          "focus-visible:ring-2 focus-visible:ring-ring",
          "disabled:pointer-events-none disabled:text-muted-foreground",
          "[&_svg]:size-4 [&_svg]:shrink-0",
          className,
        )}
      >
        {/* Press squash on the outer layer, landing jelly on the inner one;
            the two scales multiply. */}
        <motion.span
          aria-hidden
          className="absolute inset-0 -z-10"
          variants={{ rest: { scaleX: 1, scaleY: 1 }, pressed: { scaleX: 1.06, scaleY: 0.88 } }}
          transition={JELLY_PRESS}
        >
          <motion.span
            className="absolute inset-0 rounded-full border border-border-strong bg-background transition-colors duration-150 group-hover:bg-muted"
            style={{ scaleX: surfaceX, scaleY: surfaceY }}
          />
        </motion.span>
        {item.icon ? (
          <motion.span
            className="inline-flex"
            style={{ opacity: iconOpacity, filter: iconFilter }}
          >
            {item.icon}
          </motion.span>
        ) : null}
        <motion.span style={{ opacity: labelOpacity, filter: labelFilter }}>
          {item.label}
        </motion.span>
      </motion.button>
    </li>
  );
}

/**
 * One action's drop in the goo layer. It covers the root and is clipped to
 * the drop's outline each frame, so the outline keeps exact round ends.
 */
function Blob({ progress, geo, target }: { progress: MotionValue<number>; geo: Geometry; target: Box }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const blob = ref.current;
    if (!blob) return;
    const write = (p: number) => {
      blob.style.clipPath = clipFor(geo, target, p);
      // The drop takes the pill's colour as it spreads, done by REVEAL.
      const tint = clamp01(phases(p).spread / phases(REVEAL).spread);
      blob.style.backgroundColor = `color-mix(in oklab, var(--background) ${(tint * 100).toFixed(1)}%, var(--primary))`;
      // Once landed the pill covers it; hidden, it can't tint the pill's border.
      blob.style.visibility = p >= 0.999 ? "hidden" : "";
    };
    write(progress.get());
    return progress.on("change", write);
  }, [geo, target, progress]);
  return <div ref={ref} className="absolute inset-0" />;
}
