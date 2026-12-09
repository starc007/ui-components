"use client";

import { ArrowUp } from "lucide-react";
import {
  AnimatePresence,
  type HTMLMotionProps,
  motion,
  type Transition,
  useAnimate,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "motion/react";
import { type RefObject, useEffect, useState } from "react";
import { Tooltip } from "@/components/motion/tooltip";
import { EASE_OUT, SPRING_PRESS } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { PresenceGate } from "@/lib/presence-gate";
import { useSound } from "@/lib/sound";
import { liftSound } from "@/lib/sounds/lift";
import { cn } from "@/lib/utils";

export const backToTopMessages = {
  backToTop: "Back to top",
};

export type BackToTopMessages = typeof backToTopMessages;

export interface BackToTopProps
  extends Omit<HTMLMotionProps<"button">, "children" | "ref" | "style"> {
  /** The scroll container to watch and scroll. Default: the window */
  target?: RefObject<HTMLElement | null>;
  /** How far the content must scroll before the button shows, in px. Default: 300 */
  threshold?: number;
  /** Override any built-in string, e.g. for translation. */
  labels?: Partial<BackToTopMessages>;
  /** Play a rising lift when pressed. Off by default; a `SoundProvider` can mute it app-wide. */
  sound?: boolean;
}

// The button rises this far into place as it appears, and sinks back on exit.
const RISE = 8;
// Entrance stays under 300ms; the exit mirrors it, faster.
const ENTER = { duration: 0.22, ease: EASE_OUT } as const;
const EXIT = { duration: 0.15, ease: EASE_OUT } as const;
// The arrow nudges up once when pressed, matching the scroll direction.
const NUDGE: Transition = { duration: 0.32, ease: EASE_OUT, times: [0, 0.4, 1] };
// Ring geometry in a 40 by 40 view box: the stroke sits on the button's edge.
const RADIUS = 19;

/**
 * A round back to top button with a progress ring that fills as the page
 * (or a scroll container) scrolls. It fades and rises in once scrolled past
 * `threshold` and leaves below it. Pressing it nudges the arrow up and
 * scrolls smoothly to the top. It is not fixed by default: place it with
 * `className` (for example `fixed right-6 bottom-6`).
 */
export function BackToTop({ target, threshold = 300, ...rest }: BackToTopProps) {
  const { scrollY, scrollYProgress } = useScroll(target ? { container: target } : undefined);
  const [visible, setVisible] = useState(false);

  useMotionValueEvent(scrollY, "change", (y) => setVisible(y > threshold));
  // Pick up a position the page already had on mount (a reload mid page).
  useEffect(() => {
    const y = target ? (target.current?.scrollTop ?? 0) : window.scrollY;
    setVisible(y > threshold);
  }, [target, threshold]);

  return (
    <AnimatePresence initial={false}>
      {visible ? (
        <PresenceGate key="back-to-top">
          {({ gate }) => (
            <BackToTopButton target={target} progress={scrollYProgress} gate={gate} {...rest} />
          )}
        </PresenceGate>
      ) : null}
    </AnimatePresence>
  );
}

interface BackToTopButtonProps extends Omit<BackToTopProps, "threshold"> {
  progress: ReturnType<typeof useScroll>["scrollYProgress"];
  gate: { inert: boolean; style: { pointerEvents: "auto" | "none" } };
}

function BackToTopButton({
  target,
  progress,
  gate,
  labels,
  sound = false,
  className,
  onClick,
  ...rest
}: BackToTopButtonProps) {
  const t = useMessages("BackToTop", backToTopMessages, labels);
  const reduce = Boolean(useReducedMotion());
  const play = useSound(liftSound, { enabled: sound });
  const [arrow, animate] = useAnimate<HTMLSpanElement>();
  const label = t("backToTop");

  return (
    <Tooltip content={label} side="left">
      <motion.button
        type="button"
        aria-label={label}
        initial={{ opacity: 0, y: reduce ? 0 : RISE }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: reduce ? 0 : RISE, transition: EXIT }}
        whileTap={reduce ? undefined : { scale: 0.95 }}
        transition={{ default: ENTER, scale: SPRING_PRESS }}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented) return;
          play();
          if (!reduce && arrow.current) animate(arrow.current, { y: [0, -4, 0] }, NUDGE);
          const behavior: ScrollBehavior = reduce ? "auto" : "smooth";
          if (target) target.current?.scrollTo({ top: 0, behavior });
          else window.scrollTo({ top: 0, behavior });
        }}
        className={cn(
          "relative inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-background text-muted-foreground transition-colors duration-200 hover:text-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "disabled:pointer-events-none disabled:opacity-50",
          className,
        )}
        {...gate}
        {...rest}
      >
        <svg
          viewBox="0 0 40 40"
          fill="none"
          aria-hidden="true"
          className="-rotate-90 absolute inset-0 size-full"
        >
          <circle cx="20" cy="20" r={RADIUS} strokeWidth={2} className="stroke-border" />
          <motion.circle
            cx="20"
            cy="20"
            r={RADIUS}
            strokeWidth={2}
            strokeLinecap="round"
            className="stroke-primary"
            style={{ pathLength: progress }}
          />
        </svg>
        <span ref={arrow} className="relative inline-flex">
          <ArrowUp className="size-4" strokeWidth={2.25} aria-hidden="true" />
        </span>
      </motion.button>
    </Tooltip>
  );
}
