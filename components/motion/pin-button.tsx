"use client";

import { Pin } from "lucide-react";
import {
  type HTMLMotionProps,
  motion,
  type Transition,
  useAnimate,
  useReducedMotion,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { TextMorph } from "@/components/motion/text-morph";
import { Tooltip } from "@/components/motion/tooltip";
import { EASE_OUT, SPRING_PRESS } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { useSound } from "@/lib/sound";
import { liftSound } from "@/lib/sounds/lift";
import { snapSound } from "@/lib/sounds/snap";
import { cn } from "@/lib/utils";

export const pinButtonMessages = {
  pin: "Pin",
  pinned: "Pinned",
  pinName: "Pin {name}",
};

export type PinButtonMessages = typeof pinButtonMessages;

export interface PinButtonProps
  extends Omit<HTMLMotionProps<"button">, "children" | "onChange"> {
  /** Whether the item is pinned, for controlled use. */
  pinned?: boolean;
  /** Whether it starts pinned when uncontrolled. Default: false */
  defaultPinned?: boolean;
  /** Called with the next state when the pin is toggled. */
  onPinnedChange?: (pinned: boolean) => void;
  /** Show Pin / Pinned next to the icon. Icon only, with a tooltip, when false. Default: true */
  showLabel?: boolean;
  /** What is being pinned, for the accessible name ("Pin {name}"). */
  name?: string;
  /** Override any built-in string, e.g. for translation. */
  labels?: Partial<PinButtonMessages>;
  /** Play a snap on pin and a soft lift on unpin. Off by default; a `SoundProvider` can mute it app-wide. */
  sound?: boolean;
}

// How high the pin lifts (px) and how far it leans (deg) before it drops,
// and how high and far it pops when pulled out.
const LIFT = -7;
const LEAN = -22;
const POP = -6;
const POP_LEAN = 18;
// The wind-up before the drop: quick, so the press still feels instant.
const WIND_UP = { duration: 0.12, ease: EASE_OUT } as const;
// The drop lands on an underdamped spring so the pin bounces as it seats.
// Tuned for a 7px fall; the shared springs are too damped to show it.
const LAND = { type: "spring", stiffness: 640, damping: 12, mass: 0.6 } as const;
// The shadow under the tip: small and faint while the pin is up, full as it
// lands, then gone once it has seated.
const SHADOW_UP = { duration: 0.12, ease: EASE_OUT } as const;
const SHADOW_LAND = { duration: 0.14, ease: EASE_OUT } as const;
const SHADOW_OUT = { duration: 0.3, ease: EASE_OUT, delay: 0.12 } as const;
// Pulling out is one quicker pop and back, no bounce.
const UNPIN: Transition = { duration: 0.24, ease: EASE_OUT, times: [0, 0.4, 1] };
// The tip ring pulses once as the pin lands.
const RING = { duration: 0.4, ease: EASE_OUT } as const;
const FILL = { duration: 0.2, ease: EASE_OUT } as const;
const DRAIN = { duration: 0.12, ease: EASE_OUT } as const;

/**
 * A pin toggle. Pinning lifts the pin and leans it back, then drops it
 * straight into place with a small bounce while a ring pulses at its tip and
 * the head fills. Unpinning pops it up and back to the outline, faster,
 * while the label morphs between Pin and Pinned.
 */
export function PinButton({
  pinned: pinnedProp,
  defaultPinned = false,
  onPinnedChange,
  showLabel = true,
  name,
  labels,
  sound = false,
  className,
  onClick,
  ...rest
}: PinButtonProps) {
  const t = useMessages("PinButton", pinButtonMessages, labels);
  const reduce = Boolean(useReducedMotion());
  const [internal, setInternal] = useState(defaultPinned);
  const pinned = pinnedProp ?? internal;
  const playPin = useSound(snapSound, { enabled: sound });
  const playUnpin = useSound(liftSound, { enabled: sound });
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const previous = useRef(pinned);

  // Runs on every change of state, controlled or not, and never on mount.
  useEffect(() => {
    if (previous.current === pinned) return;
    previous.current = pinned;
    if (reduce) return;
    const head = scope.current?.querySelector<HTMLElement>("[data-pin-head]");
    const ring = scope.current?.querySelector<HTMLElement>("[data-pin-ring]");
    const shadow = scope.current?.querySelector<HTMLElement>("[data-pin-shadow]");
    if (!head || !ring || !shadow) return;
    let cancelled = false;
    if (pinned) {
      void (async () => {
        animate(shadow, { scale: 0.5, opacity: 0.25 }, SHADOW_UP);
        await animate(head, { y: LIFT, rotate: LEAN }, WIND_UP);
        if (cancelled) return;
        animate(ring, { scale: [0.4, 2.6], opacity: [0.9, 0] }, { ...RING, delay: 0.06 });
        void (async () => {
          await animate(shadow, { scale: 1, opacity: 0.6 }, SHADOW_LAND);
          if (!cancelled) animate(shadow, { opacity: 0 }, SHADOW_OUT);
        })();
        await animate(head, { y: 0, rotate: 0 }, LAND);
      })();
    } else {
      animate(ring, { opacity: 0 }, { duration: 0 });
      // The shadow shrinks away as the pin yanks up, then is gone.
      animate(shadow, { scale: [1, 0.4], opacity: [0.5, 0] }, UNPIN);
      animate(head, { y: [0, POP, 0], rotate: [0, POP_LEAN, 0] }, UNPIN);
    }
    return () => {
      cancelled = true;
    };
  }, [pinned, reduce, animate, scope]);

  const label = name ? t("pinName", { name }) : t("pin");

  const button = (
    <motion.button
      type="button"
      aria-pressed={pinned}
      // One steady name; the state is announced through aria-pressed.
      aria-label={label}
      whileTap={reduce ? undefined : { scale: 0.95 }}
      transition={SPRING_PRESS}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        const next = !pinned;
        if (next) playPin();
        else playUnpin();
        if (pinnedProp === undefined) setInternal(next);
        onPinnedChange?.(next);
      }}
      className={cn(
        "inline-flex h-8 items-center rounded-full border text-sm font-medium transition-colors duration-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:pointer-events-none disabled:opacity-50",
        showLabel ? "pr-2 pl-2.5" : "w-8 justify-center",
        pinned
          ? "border-primary/30 bg-primary/10 text-primary"
          : "border-border text-muted-foreground hover:bg-muted/60 hover:text-foreground",
        className,
      )}
      {...rest}
    >
      <span ref={scope} aria-hidden="true" className="relative inline-flex size-4 shrink-0">
        {/* The shadow and ring sit on the surface at the tip, outside the moving pin. */}
        <span
          data-pin-shadow=""
          className="pointer-events-none absolute top-[94%] left-1/2 h-1 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current opacity-0 blur-[1px]"
        />
        <span
          data-pin-ring=""
          className="pointer-events-none absolute top-[92%] left-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary opacity-0"
        />
        <span
          data-pin-head=""
          className="relative inline-flex size-4"
          // Leans about the tip, so the needle stays over the spot it lands on.
          style={{ transformOrigin: "50% 92%" }}
        >
          <Pin className="size-4" />
          <motion.span
            className="absolute inset-0 inline-flex"
            initial={false}
            animate={{ opacity: pinned ? 1 : 0 }}
            transition={pinned ? { ...FILL, delay: reduce ? 0 : 0.12 } : DRAIN}
          >
            <Pin className="size-4 fill-current" />
          </motion.span>
        </span>
      </span>
      {showLabel ? (
        <span aria-hidden="true" className="px-1.5">
          <TextMorph>{pinned ? t("pinned") : t("pin")}</TextMorph>
        </span>
      ) : null}
    </motion.button>
  );

  if (showLabel) return button;
  return (
    <Tooltip content={label} side="top">
      {button}
    </Tooltip>
  );
}
