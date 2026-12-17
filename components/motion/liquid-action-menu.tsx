"use client";

import { Plus, X } from "lucide-react";
import { animate, type MotionValue, motion, motionValue, useReducedMotion, useTransform } from "motion/react";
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

// Opening reads as liquid only with some travel time; closing is quicker.
const OPEN = 0.42;
const CLOSE = 0.28;
// Farthest pill leaves first, the next follows this much later.
const STAGGER = 0.035;
// Blur and alpha cut of the goo. At rest the gap (10px) stays clear of
// bridges; within about 5px two shapes melt into one with a neck.
const GOO_BLUR = 5;
const GOO_MATRIX = "1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9";
// A drop leaves the trigger at this share of its size, and stretches by this
// many px along its path at mid-flight. It keeps that size for most of the
// trip (growth follows progress cubed), so neighbouring drops stay apart and
// only spread into pills as they land.
const DROP = 0.42;
const STRETCH = 6;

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

/** The blob's outline at progress `p`, as a clip on a layer that covers the root. */
function clipFor(geo: Geometry, target: Box, p: number) {
  const t = geo.trigger;
  const drop = Math.min(t.w, t.h) * DROP;
  const fromX = t.x + t.w / 2;
  const fromY = t.y + t.h / 2;
  const toX = target.x + target.w / 2;
  const toY = target.y + target.h / 2;
  const cx = fromX + (toX - fromX) * p;
  const cy = fromY + (toY - fromY) * p;
  const grow = p ** 3;
  const w = drop + (target.w - drop) * grow;
  const h = drop + (target.h - drop) * grow + STRETCH * Math.sin(Math.PI * p);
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

  const close = useCallback(
    (refocus: boolean) => {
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

  const count = items.length;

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
                <feGaussianBlur in="SourceGraphic" stdDeviation={GOO_BLUR} result="blur" />
                <feColorMatrix in="blur" type="matrix" values={GOO_MATRIX} result="goo" />
                <feComposite in="SourceGraphic" in2="goo" operator="atop" />
              </filter>
            </defs>
          </svg>
          <div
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
        onClick={() => setOpen(!open)}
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
          transition={{ duration: open ? 0.3 : 0.22, ease: EASE_OUT }}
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
            // Farthest from the trigger leaves first and comes home last.
            delay={(open ? (side === "top" ? index : count - 1 - index) : side === "top" ? count - 1 - index : index) * STAGGER}
            className={itemClassName}
            onPick={() => {
              item.onSelect?.();
              if (closeOnSelect) close(true);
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
  // The label arrives once the drop has landed and leaves before it lifts off.
  const opacity = useTransform(progress, reduce ? [0, 1] : [0.85, 1], [0, 1]);

  useLayoutEffect(() => {
    const controls = animate(
      progress,
      open ? 1 : 0,
      reduce
        ? { duration: open ? 0.15 : 0.12, ease: "linear" }
        : { duration: open ? OPEN : CLOSE, ease: EASE_OUT, delay },
    );
    return () => controls.stop();
  }, [open, reduce, delay, progress]);

  return (
    <li ref={ref} className="flex">
      <motion.button
        type="button"
        disabled={item.disabled}
        onClick={onPick}
        style={{ opacity }}
        className={cn(
          "inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-full border border-border-strong bg-background px-3.5 text-sm text-foreground outline-none",
          "transition-colors duration-150 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
          "disabled:pointer-events-none disabled:text-muted-foreground",
          "[&_svg]:size-4 [&_svg]:shrink-0",
          className,
        )}
      >
        {item.icon}
        {item.label}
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
      // Once landed the pill covers it; hidden, it can't tint the pill's border.
      blob.style.visibility = p >= 0.999 ? "hidden" : "";
    };
    write(progress.get());
    return progress.on("change", write);
  }, [geo, target, progress]);
  return <div ref={ref} className="absolute inset-0 bg-primary" />;
}
