"use client";

import { Hand } from "lucide-react";
import {
  AnimatePresence,
  type HTMLMotionProps,
  motion,
  type Transition,
  useAnimate,
  useReducedMotion,
} from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { DigitSwap } from "@/components/motion/digit-swap";
import { EASE_OUT, SPRING_PRESS } from "@/lib/ease";
import { formatNumber, useLocale, useMessages } from "@/lib/i18n";
import { useSound } from "@/lib/sound";
import { popSound } from "@/lib/sounds/pop";
import { tapSound } from "@/lib/sounds/tap";
import { cn } from "@/lib/utils";

export const clapButtonMessages = {
  label: "Clap, {count} claps",
  labelMax: "Clap, {count} claps, limit reached",
  streak: "+{count}",
  max: "{max} max",
};

export type ClapButtonMessages = typeof clapButtonMessages;

export interface ClapButtonProps
  extends Omit<HTMLMotionProps<"button">, "children" | "onChange"> {
  /** Total claps from everyone, including the viewer's, for controlled use. */
  count?: number;
  /** Total claps it starts with when uncontrolled. Default: 0 */
  defaultCount?: number;
  /** Called with the new total after each clap. */
  onCountChange?: (count: number) => void;
  /** Claps from this viewer, for controlled use. */
  claps?: number;
  /** Claps from this viewer it starts with when uncontrolled. Default: 0 */
  defaultClaps?: number;
  /** Called with the viewer's new clap count after each clap. */
  onClapsChange?: (claps: number) => void;
  /** Most claps one viewer can give. At the cap a press shakes the hands instead. Default: 50 */
  maxClaps?: number;
  /** Override any built-in string, e.g. for translation. */
  labels?: Partial<ClapButtonMessages>;
  /** Play a pop per clap, rising with the streak, and a low tap at the cap. Off by default; a `SoundProvider` can mute it app-wide. */
  sound?: boolean;
}

// The streak bubble stays up this long after the last clap, in ms.
const STREAK_IDLE = 1000;
// Holding the button starts auto-clapping after this delay, then claps at a
// steady rate, in ms. Long enough that a slow tap never repeats.
const HOLD_DELAY = 380;
const HOLD_RATE = 120;

// Five short lines fanning upward from the top of the hands, in degrees
// from straight up.
const RAYS = [-64, -32, 0, 32, 64];

// The hands' pop is a deliberate celebratory beat, a little longer than
// plain press feedback so rapid taps still read as separate claps.
const POP = { duration: 0.26, ease: EASE_OUT } as const;
// Each hand swings in until the fingertips smack together, then springs
// back out: fast in, slower out, like a real clap.
const SMACK: Transition = { duration: 0.24, ease: EASE_OUT, times: [0, 0.3, 1] };
const SWING = 14;
const CLOSE = 1.8;
// The bubble lands with a bounce, and kicks on every clap of a streak.
// Looser than the shared springs so the overshoot reads at this size.
const BUBBLE_SPRING = { type: "spring", stiffness: 520, damping: 15, mass: 0.6 } as const;
const KICK: Transition = { duration: 0.22, ease: EASE_OUT, times: [0, 0.35, 1] };
const SHAKE = { duration: 0.32, ease: EASE_OUT } as const;
const RAY = { duration: 0.36, ease: EASE_OUT } as const;
const BUBBLE_IN = { duration: 0.24, ease: EASE_OUT } as const;
const BUBBLE_OUT = { duration: 0.16, ease: EASE_OUT } as const;

// Clapping hands: two open palms leaning in until their fingertips meet. The
// right one is mirrored so the thumbs face out, like a real clap.
const HAND_CLASS = "absolute size-3.5 transition-[fill-opacity] duration-200";

type Bubble = { kind: "streak"; value: number } | { kind: "max" };

/**
 * A clap button with a count. Each tap pops the hands, fans out a small
 * burst of lines and floats a +N bubble showing this streak's claps, while
 * the total rolls up. Holding the button claps at a steady rate. At the cap
 * the hands shake instead and the bubble shows the cap.
 */
export function ClapButton({
  count: countProp,
  defaultCount = 0,
  onCountChange,
  claps: clapsProp,
  defaultClaps = 0,
  onClapsChange,
  maxClaps = 50,
  labels,
  sound = false,
  className,
  disabled,
  onClick,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  onContextMenu,
  ...rest
}: ClapButtonProps) {
  const t = useMessages("ClapButton", clapButtonMessages, labels);
  const { locale } = useLocale();
  const reduce = Boolean(useReducedMotion());
  const [internalCount, setInternalCount] = useState(defaultCount);
  const [internalClaps, setInternalClaps] = useState(defaultClaps);
  const count = countProp ?? internalCount;
  const claps = clapsProp ?? internalClaps;
  const maxed = claps >= maxClaps;
  const [bubble, setBubble] = useState<Bubble | null>(null);
  // Each clap gets its own burst; 0 means none has played yet.
  const [burst, setBurst] = useState(0);
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const bubbleRef = useRef<HTMLSpanElement>(null);
  const playPop = useSound(popSound, { enabled: sound });
  const playCap = useSound(tapSound, { enabled: sound });

  const streak = useRef(0);
  const idleTimer = useRef<number | undefined>(undefined);
  const holdTimer = useRef<number | undefined>(undefined);
  const holdLoop = useRef<number | undefined>(undefined);
  // Set once a hold has clapped, so the click on release adds no extra clap.
  const held = useRef(false);

  // What the timers read: the latest values and props.
  const latest = useRef({ count, claps, maxClaps, reduce, countProp, clapsProp });
  const callbacks = useRef({ onCountChange, onClapsChange, playPop, playCap, animate });
  useLayoutEffect(() => {
    latest.current = { count, claps, maxClaps, reduce, countProp, clapsProp };
    callbacks.current = { onCountChange, onClapsChange, playPop, playCap, animate };
  });

  const stopHold = () => {
    window.clearTimeout(holdTimer.current);
    window.clearInterval(holdLoop.current);
    holdTimer.current = undefined;
    holdLoop.current = undefined;
  };

  const clap = () => {
    const state = latest.current;
    const fx = callbacks.current;
    window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => {
      streak.current = 0;
      setBubble(null);
    }, STREAK_IDLE);

    if (state.claps >= state.maxClaps) {
      stopHold();
      setBubble({ kind: "max" });
      fx.playCap({ pitch: 0.7 });
      if (!state.reduce && scope.current) {
        fx.animate(scope.current, { x: [0, -2.5, 2.5, -1.5, 1.5, 0], scale: 1, rotate: 0 }, SHAKE);
      }
      return;
    }

    const nextClaps = state.claps + 1;
    const nextCount = state.count + 1;
    streak.current += 1;
    setBubble({ kind: "streak", value: streak.current });
    fx.playPop({ pitch: 1 + Math.min(streak.current, 12) * 0.025 });
    if (!state.reduce) {
      setBurst((value) => value + 1);
      if (scope.current) {
        fx.animate(scope.current, { scale: [1, 1.14, 1], rotate: [0, -6, 0], x: 0 }, POP);
        fx.animate("[data-hand='left']", { rotate: [0, SWING, 0], x: [0, CLOSE, 0] }, SMACK);
        fx.animate("[data-hand='right']", { rotate: [0, -SWING, 0], x: [0, -CLOSE, 0] }, SMACK);
      }
      // A kick on the bubble already up; a new bubble springs in on its own.
      if (streak.current > 1 && bubbleRef.current) {
        fx.animate(bubbleRef.current, { y: [0, -4, 0], scale: [1, 1.1, 1] }, KICK);
      }
    }
    if (state.clapsProp === undefined) setInternalClaps(nextClaps);
    if (state.countProp === undefined) setInternalCount(nextCount);
    // Seen by a hold tick that lands before the next render.
    latest.current = { ...state, claps: nextClaps, count: nextCount };
    fx.onClapsChange?.(nextClaps);
    fx.onCountChange?.(nextCount);
  };

  useEffect(
    () => () => {
      window.clearTimeout(idleTimer.current);
      window.clearTimeout(holdTimer.current);
      window.clearInterval(holdLoop.current);
    },
    [],
  );

  useEffect(() => {
    if (disabled) {
      window.clearTimeout(holdTimer.current);
      window.clearInterval(holdLoop.current);
    }
  }, [disabled]);

  const formatted = formatNumber(count, locale);
  const bubbleText =
    bubble === null
      ? ""
      : bubble.kind === "max"
        ? t("max", { max: formatNumber(maxClaps, locale) })
        : t("streak", { count: formatNumber(bubble.value, locale) });

  return (
    <span className="relative inline-flex">
      <motion.button
        type="button"
        disabled={disabled}
        aria-label={maxed ? t("labelMax", { count: formatted }) : t("label", { count: formatted })}
        whileTap={reduce ? undefined : { scale: 0.95 }}
        transition={SPRING_PRESS}
        onPointerDown={(event) => {
          onPointerDown?.(event);
          if (event.defaultPrevented || event.button !== 0) return;
          held.current = false;
          stopHold();
          holdTimer.current = window.setTimeout(() => {
            held.current = true;
            clap();
            holdLoop.current = window.setInterval(clap, HOLD_RATE);
          }, HOLD_DELAY);
        }}
        onPointerUp={(event) => {
          onPointerUp?.(event);
          stopHold();
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          stopHold();
        }}
        onPointerCancel={(event) => {
          onPointerCancel?.(event);
          stopHold();
        }}
        onContextMenu={(event) => {
          onContextMenu?.(event);
          // A long touch would otherwise open the context menu mid-hold.
          if (held.current || holdTimer.current !== undefined) event.preventDefault();
        }}
        onClick={(event) => {
          onClick?.(event);
          if (held.current) {
            held.current = false;
            return;
          }
          if (event.defaultPrevented) return;
          clap();
        }}
        className={cn(
          "inline-flex h-9 touch-manipulation select-none items-center gap-1.5 rounded-full border pr-3.5 pl-3 text-sm font-medium tabular-nums transition-colors duration-200 [-webkit-touch-callout:none]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "disabled:pointer-events-none disabled:opacity-50",
          claps > 0
            ? "border-primary/30 bg-primary/10 text-primary"
            : "border-border text-muted-foreground hover:bg-muted/60 hover:text-foreground",
          className,
        )}
        {...rest}
      >
        <span className="relative inline-flex size-4 shrink-0 items-center justify-center">
          {burst > 0 && !reduce ? (
            <span key={burst} aria-hidden="true" className="pointer-events-none absolute inset-0">
              {RAYS.map((angle) => (
                <span
                  key={angle}
                  className="absolute top-1/2 left-1/2 size-0"
                  style={{ rotate: `${angle}deg` }}
                >
                  <motion.span
                    className="absolute top-0 left-0 h-[5px] w-[1.5px] rounded-full bg-primary"
                    style={{ translate: "-50% -50%" }}
                    initial={{ opacity: 0, y: -9, scaleY: 0.4 }}
                    animate={{ opacity: [0, 1, 0], y: -15, scaleY: 1 }}
                    transition={RAY}
                  />
                </span>
              ))}
            </span>
          ) : null}
          <span ref={scope} aria-hidden="true" className="relative inline-flex size-4">
            {/* Each hand swings about its wrist, so the fingertips meet. */}
            <span data-hand="left" className="absolute inset-0" style={{ transformOrigin: "30% 100%" }}>
              <Hand
                strokeWidth={2}
                fill="currentColor"
                fillOpacity={claps > 0 ? 0.2 : 0}
                className={cn(HAND_CLASS, "top-0.5 -left-1 -rotate-[18deg]")}
              />
            </span>
            <span data-hand="right" className="absolute inset-0" style={{ transformOrigin: "70% 100%" }}>
              <Hand
                strokeWidth={2}
                fill="currentColor"
                fillOpacity={claps > 0 ? 0.2 : 0}
                className={cn(HAND_CLASS, "top-0.5 -right-1 rotate-[18deg] -scale-x-100")}
              />
            </span>
          </span>
        </span>
        <span aria-hidden="true">
          <DigitSwap value={formatted} direction="up" />
        </span>
      </motion.button>
      {/* Decorative: the accessible name already carries the count. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2"
      >
        <AnimatePresence>
          {bubble ? (
            <motion.span
              key="bubble"
              className="inline-flex"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.6 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              // A float keeps rising as it fades, quicker than it arrived.
              exit={reduce ? { opacity: 0, transition: BUBBLE_OUT } : { opacity: 0, y: -6, transition: BUBBLE_OUT }}
              transition={reduce ? BUBBLE_IN : { default: BUBBLE_SPRING, opacity: BUBBLE_IN }}
              style={{ originY: 1 }}
            >
              {/* Inner layer takes the per-clap kick, so it never fights the entrance. */}
              <span
                ref={bubbleRef}
                className="relative inline-flex h-7 items-center whitespace-nowrap rounded-full bg-primary px-2.5 text-[13px] font-semibold tracking-tight tabular-nums text-primary-foreground"
                style={{ transformOrigin: "50% 100%" }}
              >
                {/* A small tail pointing at the button, so it reads as the
                    button speaking rather than a loose chip. */}
                <span className="-bottom-[3px] -translate-x-1/2 absolute left-1/2 size-2 rotate-45 rounded-[2px] bg-primary" />
                <span className="relative">
                  <DigitSwap value={bubbleText} direction="up" />
                </span>
              </span>
            </motion.span>
          ) : null}
        </AnimatePresence>
      </span>
    </span>
  );
}
