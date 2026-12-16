"use client";

import { AnimatePresence, motion, type PanInfo, useReducedMotion } from "motion/react";
import { type ReactNode, type Ref, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EASE_OUT } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { useSound } from "@/lib/sound";
import { errorSound } from "@/lib/sounds/error";
import { notifySound } from "@/lib/sounds/notify";
import { popSound } from "@/lib/sounds/pop";
import { successSound } from "@/lib/sounds/success";
import { cn } from "@/lib/utils";
import { TOAST_SURFACE, ToastBody, toastShape } from "./animated-toast-stack/toast-body";
import type {
  AnimatedToast,
  ToastClassNames,
  ToastPosition,
  ToastStatus,
} from "./animated-toast-stack/types";

export type {
  AnimatedToast,
  AnimatedToastAction,
  ToastClassNames,
  ToastInput,
  ToastPosition,
  ToastStatus,
  UseAnimatedToastStackOptions,
} from "./animated-toast-stack/types";
export { useAnimatedToastStack } from "./animated-toast-stack/use-animated-toast-stack";

/** English defaults. Override per instance with `labels`, or app-wide with `LocaleProvider`. */
export const animatedToastStackMessages = {
  dismiss: "Dismiss toast",
  region: "Notifications",
};

export type AnimatedToastStackMessages = typeof animatedToastStackMessages;

export interface AnimatedToastStackProps {
  /** Toasts to show, oldest first. Usually the `toasts` from `useAnimatedToastStack`. */
  toasts: AnimatedToast[];
  /** Called with the toast id on close or swipe. Swipe and close work only when set. */
  onDismiss?: (id: string) => void;
  /** Screen corner or edge the stack anchors to. Default: "bottom-center" */
  position?: ToastPosition;
  /** How the stack is positioned. Overrides `fixed` when set. */
  placement?: "static" | "fixed" | "absolute";
  /** Shorthand for `placement="fixed"`. Default: false */
  fixed?: boolean;
  /** Render into a portal. Defaults to true when the placement is fixed. */
  portal?: boolean;
  /** Element to portal into. Defaults to `document.body`. */
  portalRoot?: Element | null;
  /** How many toasts the stack holds on screen; the open list shows them all. Default: 3 */
  maxVisible?: number;
  /** Show a close button on every toast. A toast's own `closeButton` wins. Default: false */
  closeButton?: boolean;
  /** Classes merged onto the root element. */
  className?: string;
  /** Classes for each inner part, keyed by slot. */
  classNames?: ToastClassNames;
  /** Icons per status, used in place of the built-in ones. */
  icons?: Partial<Record<ToastStatus, ReactNode>>;
  /** Renders a toast's whole body in place of the built-in pill. */
  renderToast?: (toast: AnimatedToast) => ReactNode;
  /** Override any built-in string. */
  labels?: Partial<AnimatedToastStackMessages>;
  /**
   * Play a sound for each status: rising mallet notes for success, falling
   * wooden knocks for an error, a bell for info, warning and neutral, and a
   * soft pop when a loading toast appears. A loading toast that turns into
   * success or an error plays that result. One sound per update, error first.
   * Off by default; a `SoundProvider` can mute it app-wide. Default: false
   */
  sound?: boolean;
  /**
   * Called when the stack opens (hover, focus or a tap). Pass the hook's
   * `pause` so toasts don't run out while someone is reading them.
   */
  onPause?: () => void;
  /** Called when it closes again. Pass the hook's `resume`. */
  onResume?: () => void;
}

// Older toasts tuck behind the newest: each one 6px further back and 5% smaller.
const TUCK = 6;
const SHRINK = 0.05;
// Back layers drawn behind the newest toast while the stack is closed.
const BACK_LAYERS = 2;
// Toasts rise this far as they arrive and drop it again as they leave.
const RISE = 8;
// Closing waits a beat, so moving the pointer across the gap between two
// toasts never folds the list.
const COLLAPSE_DELAY = 120;
const ENTER = { duration: 0.22, ease: EASE_OUT } as const;
const EXIT = { duration: 0.16, ease: EASE_OUT } as const;
const FADE = { duration: 0.12, ease: EASE_OUT } as const;
// A swipe this far (px) or this fast (px/s) dismisses.
const SWIPE_DISTANCE = 64;
const SWIPE_SPEED = 480;

const POSITION_CLASS: Record<ToastPosition, string> = {
  "top-left": "left-4 top-4 sm:left-6 sm:top-6",
  "top-center": "left-1/2 top-4 -translate-x-1/2 sm:top-6",
  "top-right": "right-4 top-4 sm:right-6 sm:top-6",
  "bottom-left": "bottom-4 left-4 sm:bottom-6 sm:left-6",
  "bottom-center": "bottom-4 left-1/2 -translate-x-1/2 sm:bottom-6",
  "bottom-right": "bottom-4 right-4 sm:bottom-6 sm:right-6",
};

const ALIGN_CLASS: Record<ToastPosition, string> = {
  "top-left": "items-start",
  "top-center": "items-center",
  "top-right": "items-end",
  "bottom-left": "items-start",
  "bottom-center": "items-center",
  "bottom-right": "items-end",
};

const swiped = (info: PanInfo) =>
  Math.abs(info.offset.x) > SWIPE_DISTANCE || Math.abs(info.velocity.x) > SWIPE_SPEED;

/** Which status wins when one update brings several: an error is never drowned out. */
const SOUND_RANK: Record<ToastStatus, number> = {
  loading: 0,
  neutral: 1,
  info: 1,
  warning: 1,
  success: 2,
  error: 3,
};

export function AnimatedToastStack({
  toasts,
  onDismiss,
  position = "bottom-center",
  placement,
  fixed = false,
  portal,
  portalRoot,
  maxVisible = 3,
  closeButton = false,
  className,
  classNames,
  icons,
  renderToast,
  labels,
  sound = false,
  onPause,
  onResume,
}: AnimatedToastStackProps) {
  const t = useMessages("animatedToastStack", animatedToastStackMessages, labels);
  const [portalTarget, setPortalTarget] = useState<Element | null>(null);
  const playSuccess = useSound(successSound, { enabled: sound });
  const playError = useSound(errorSound, { enabled: sound });
  const playNotify = useSound(notifySound, { enabled: sound });
  const playLoading = useSound(popSound, { enabled: sound, volume: 0.6 });
  // Toasts present on the first render are already on screen, so only toasts
  // that arrive later, or change status later, make a sound: the most
  // important one per update, so a batch never plays a chord of sounds.
  const seen = useRef<Map<string, ToastStatus> | null>(null);
  useEffect(() => {
    const previous = seen.current;
    seen.current = new Map(toasts.map((toast) => [toast.id, toast.status ?? "neutral"]));
    if (!previous) return;
    let loudest = -1;
    for (const toast of toasts) {
      const status = toast.status ?? "neutral";
      const before = previous.get(toast.id);
      if (before === status) continue;
      // A status change only sounds once it settles on a result.
      if (before !== undefined && status === "loading") continue;
      loudest = Math.max(loudest, SOUND_RANK[status]);
    }
    if (loudest === SOUND_RANK.error) playError();
    else if (loudest === SOUND_RANK.success) playSuccess();
    else if (loudest === SOUND_RANK.info) playNotify();
    else if (loudest === SOUND_RANK.loading) playLoading();
  }, [toasts, playSuccess, playError, playNotify, playLoading]);

  const visible = toasts.slice(-Math.max(1, maxVisible));
  const resolvedPlacement = placement ?? (fixed ? "fixed" : "static");
  const shouldPortal = portal ?? resolvedPlacement === "fixed";

  useEffect(() => {
    setPortalTarget(shouldPortal ? (portalRoot ?? document.body) : null);
  }, [portalRoot, shouldPortal]);

  const layer = (
    <div
      className={cn(
        "pointer-events-none flex w-max max-w-[calc(100vw-2rem)] flex-col",
        ALIGN_CLASS[position],
        // Above dialogs and menus (z-[100]), so a toast fired from one shows;
        // below tooltips and popovers (z-[9999]).
        resolvedPlacement === "fixed" && "fixed z-[200]",
        resolvedPlacement === "absolute" && "absolute z-20",
        resolvedPlacement !== "static" && POSITION_CLASS[position],
        classNames?.root,
        className,
      )}
    >
      {/* The stack shows one toast at a time, so a hidden live region reads
          out every new toast, and every change to one, politely. */}
      <div className="sr-only" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => (
          <p key={toast.id}>
            {toast.title}
            {toast.description ? ". " : null}
            {toast.description}
          </p>
        ))}
      </div>
      <Stack
        toasts={visible}
        position={position}
        onDismiss={onDismiss}
        closeButton={closeButton}
        classNames={classNames}
        icons={icons}
        renderToast={renderToast}
        labels={{ dismiss: t("dismiss"), region: t("region") }}
        onPause={onPause}
        onResume={onResume}
      />
    </div>
  );

  if (shouldPortal && !portalTarget) return null;
  if (shouldPortal && portalTarget) return createPortal(layer, portalTarget);
  return layer;
}

type ExitContext = { ids: Set<string> };

function Stack({
  toasts,
  position,
  onDismiss,
  closeButton,
  classNames,
  icons,
  renderToast,
  labels,
  onPause,
  onResume,
}: {
  toasts: AnimatedToast[];
  position: ToastPosition;
  onDismiss?: (id: string) => void;
  closeButton: boolean;
  classNames?: ToastClassNames;
  icons?: Partial<Record<ToastStatus, ReactNode>>;
  renderToast?: (toast: AnimatedToast) => ReactNode;
  labels: { dismiss: string; region: string };
  onPause?: () => void;
  onResume?: () => void;
}) {
  const reduce = useReducedMotion() ?? false;
  const sectionRef = useRef<HTMLElement>(null);
  const fromBottom = position.startsWith("bottom");
  // +1 when the stack grows up from the bottom edge, -1 when it hangs from the top.
  const edge = fromBottom ? 1 : -1;
  const newest = toasts[toasts.length - 1];

  // The stack fans out into a list while it is hovered or focused, or after a
  // tap on a touch screen, and holds every countdown while open.
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [tapped, setTapped] = useState(false);
  const open = (hovered || focused || tapped) && toasts.length > 0;
  const collapseTimer = useRef<number | null>(null);

  const latest = useRef({ onPause, onResume });
  useLayoutEffect(() => {
    latest.current = { onPause, onResume };
  });
  useEffect(() => {
    if (open) latest.current.onPause?.();
    else latest.current.onResume?.();
  }, [open]);
  useEffect(
    () => () => {
      if (collapseTimer.current) window.clearTimeout(collapseTimer.current);
      latest.current.onResume?.();
    },
    [],
  );

  // With nothing left to read, the stack closes, so the next toast arrives
  // into a closed stack and its countdown runs.
  useEffect(() => {
    if (toasts.length > 0) return;
    setHovered(false);
    setTapped(false);
  }, [toasts.length]);

  // A tap anywhere else closes what a tap opened.
  useEffect(() => {
    if (!tapped) return;
    const onDown = (event: PointerEvent) => {
      if (!sectionRef.current?.contains(event.target as Node)) setTapped(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [tapped]);

  // Ids on screen in the last commit: a newest toast that was already among
  // them comes forward from the back, a new one rises in from the edge.
  const known = useRef<Set<string>>(new Set());
  useEffect(() => {
    known.current = new Set(toasts.map((toast) => toast.id));
  }, [toasts]);

  const ids = new Set(toasts.map((toast) => toast.id));
  // Newest first in the DOM; flex direction puts it at the anchored edge.
  const shown = open ? [...toasts].reverse() : newest ? [newest] : [];
  const backLayers = open ? 0 : Math.min(toasts.length - 1, BACK_LAYERS);

  return (
    <motion.section
      ref={sectionRef}
      aria-label={labels.region}
      // Reachable from the keyboard even when no toast has a button.
      tabIndex={toasts.length > 0 ? 0 : -1}
      onTap={(event) => {
        const pointer = (event as PointerEvent).pointerType;
        if (pointer !== "touch" && pointer !== "pen") return;
        // A tap on a toast's own button (close, action) is that button's.
        const target = event.target instanceof Element ? event.target : null;
        if (target?.closest("button")) return;
        setTapped((current) => !current);
      }}
      onPointerEnter={(event) => {
        if (event.pointerType === "touch") return;
        if (collapseTimer.current) window.clearTimeout(collapseTimer.current);
        setHovered(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "touch") return;
        if (collapseTimer.current) window.clearTimeout(collapseTimer.current);
        collapseTimer.current = window.setTimeout(() => setHovered(false), COLLAPSE_DELAY);
      }}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        setHovered(false);
        setTapped(false);
        (document.activeElement as HTMLElement | null)?.blur();
      }}
      className={cn(
        "pointer-events-auto relative flex max-w-full touch-pan-y flex-col rounded-[22px] outline-none",
        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground/20",
        ALIGN_CLASS[position],
      )}
    >
      <ol className={cn("relative flex max-w-full gap-2", fromBottom ? "flex-col-reverse" : "flex-col", ALIGN_CLASS[position])}>
        <AnimatePresence initial={false} mode="popLayout" custom={{ ids } satisfies ExitContext}>
          {shown.map((toast, depth) => (
            <Row
              key={toast.id}
              toast={toast}
              depth={depth}
              fresh={depth === 0 && !open && !known.current.has(toast.id)}
              backLayers={depth === 0 ? backLayers : 0}
              edge={edge}
              onDismiss={onDismiss}
              closeButton={closeButton}
              classNames={classNames}
              icons={icons}
              renderToast={renderToast}
              dismissLabel={labels.dismiss}
              reduce={reduce}
            />
          ))}
        </AnimatePresence>
      </ol>
    </motion.section>
  );
}

/** One toast, with the stack's back layers behind it when it is in front. */
function Row({
  ref,
  toast,
  depth,
  fresh,
  backLayers,
  edge,
  onDismiss,
  closeButton,
  classNames,
  icons,
  renderToast,
  dismissLabel,
  reduce,
}: {
  // popLayout pins a leaving row through this ref while the others close up.
  ref?: Ref<HTMLLIElement>;
  toast: AnimatedToast;
  // 0 is the newest toast, at the anchored edge.
  depth: number;
  // Just arrived, rather than already in the stack.
  fresh: boolean;
  backLayers: number;
  edge: 1 | -1;
  onDismiss?: (id: string) => void;
  closeButton: boolean;
  classNames?: ToastClassNames;
  icons?: Partial<Record<ToastStatus, ReactNode>>;
  renderToast?: (toast: AnimatedToast) => ReactNode;
  dismissLabel: string;
  reduce: boolean;
}) {
  const [flung, setFlung] = useState<-1 | 0 | 1>(0);
  const canSwipe = toast.dismissible !== false && Boolean(onDismiss);
  const tucked = { opacity: 0, y: -TUCK * edge, scale: 1 - SHRINK };

  const initial = reduce
    ? { opacity: 0 }
    : fresh
      ? { opacity: 0, y: RISE * edge }
      : depth === 0
        ? tucked
        : // Fanning out: each toast slides out from behind the one in front.
          { opacity: 0, y: RISE * 1.5 * edge, scale: 1 - SHRINK };

  const variants = {
    exit: ({ ids }: ExitContext) => {
      if (reduce) return { opacity: 0, transition: FADE };
      if (flung) return { opacity: 0, x: flung * 120, transition: EXIT };
      // Still in the stack: the front toast steps back for a newer one, and a
      // row of the open list folds back behind the front.
      if (ids.has(toast.id)) {
        return depth === 0
          ? { ...tucked, transition: EXIT }
          : { opacity: 0, y: RISE * 1.5 * edge, scale: 1 - SHRINK, transition: EXIT };
      }
      // Dismissed or timed out: it drops back the way it came in.
      return { opacity: 0, y: RISE * edge, transition: EXIT };
    },
  };

  return (
    <motion.li
      ref={ref}
      layout={reduce ? false : "position"}
      initial={initial}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      exit="exit"
      variants={variants}
      transition={reduce ? FADE : ENTER}
      drag={canSwipe ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.2}
      onDragEnd={(_, info) => {
        if (!canSwipe || !swiped(info)) return;
        setFlung(info.offset.x < 0 ? -1 : 1);
        onDismiss?.(toast.id);
      }}
      style={{ transformOrigin: edge === 1 ? "bottom center" : "top center" }}
      className={cn("relative max-w-[min(22.5rem,calc(100vw-2rem))]", classNames?.item)}
    >
      <AnimatePresence initial={false}>
        {/* Farthest first, so each layer paints behind the one nearer the front. */}
        {Array.from({ length: backLayers }, (_, index) => {
          const level = backLayers - index;
          return (
            <motion.div
              key={level}
              aria-hidden="true"
              initial={{ opacity: 0, y: 0, scale: 1 }}
              animate={{ opacity: level === 1 ? 1 : 0.6, y: -TUCK * level * edge, scale: 1 - SHRINK * level }}
              exit={{ opacity: 0, y: 0, scale: 1, transition: EXIT }}
              transition={reduce ? { duration: 0 } : ENTER}
              // Scaled from the edge that peeks out, so each layer shows exactly TUCK px.
              style={{ transformOrigin: edge === 1 ? "top center" : "bottom center" }}
              className={cn("absolute inset-0", TOAST_SURFACE, toastShape(toast))}
            />
          );
        })}
      </AnimatePresence>
      <div className="relative">
        <ToastBody
          toast={toast}
          onDismiss={onDismiss}
          closeButton={closeButton}
          dismissLabel={dismissLabel}
          classNames={classNames}
          icons={icons}
          renderToast={renderToast}
          reduce={reduce}
        />
      </div>
    </motion.li>
  );
}
