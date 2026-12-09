"use client";

import { Check, LoaderCircle, RotateCw } from "lucide-react";
import { AnimatePresence, type HTMLMotionProps, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { DigitSwap } from "@/components/motion/digit-swap";
import { TextMorph } from "@/components/motion/text-morph";
import { EASE_OUT, SPRING_PRESS, SPRING_SWAP } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { useSound } from "@/lib/sound";
import { pingSound } from "@/lib/sounds/ping";
import { sendSound } from "@/lib/sounds/send";
import { cn } from "@/lib/utils";

/** English defaults. Override per instance with `labels`, or app-wide with `LocaleProvider`. */
export const resendButtonMessages = {
  resend: "Resend code",
  cooldown: "Resend in {time}",
  sending: "Sending",
  sent: "Code sent",
  wait: "Available in {time}",
  available: "You can resend the code now",
};

export type ResendButtonMessages = typeof resendButtonMessages;

export interface ResendButtonProps
  extends Omit<HTMLMotionProps<"button">, "children" | "onChange"> {
  /** Length of the cooldown, in seconds. Default: 30 */
  seconds?: number;
  /** Sends the code again. Return a promise to show Sending until it settles; Code sent shows once it resolves, then the cooldown restarts. */
  onResend?: () => unknown;
  /** Start in the cooldown, as right after the first code was sent. Default: true */
  startOnMount?: boolean;
  /** Called once the cooldown ends and the button can be pressed again. */
  onAvailable?: () => void;
  /** Override any built-in string, e.g. for translation. */
  labels?: Partial<ResendButtonMessages>;
  /** Play a send on press and a ping once it can resend. Off by default; a `SoundProvider` can mute it app-wide. */
  sound?: boolean;
}

type Phase = "cooling" | "ready" | "sending" | "sent";

// Checks the clock a few times a second, so a late timer never skips a digit.
const TICK_MS = 200;
// Sending shows at least this long, so a fast request still reads as one.
const SENDING_MS = 500;
// How long Code sent holds before the next cooldown starts.
const SENT_MS = 1200;

const EXIT = { duration: 0.12, ease: EASE_OUT } as const;
const FADE = { duration: 0.16, ease: EASE_OUT } as const;
// The countdown growing in or out beside the label, as the pill resizes.
const RESIZE = { duration: 0.24, ease: EASE_OUT } as const;
// One turn per 0.8s, evenly: a spinner should never ease.
const SPIN = { duration: 0.8, ease: "linear", repeat: Number.POSITIVE_INFINITY } as const;
// The arrow's full turn as the button wakes, and the check's pop on sent:
// softer than SPRING_SWAP so the overshoot and wobble read. Specific to
// these two celebratory beats.
const WAKE_SPRING = { type: "spring", stiffness: 300, damping: 12, mass: 0.8 } as const;
const POP_SPRING = { type: "spring", stiffness: 520, damping: 14, mass: 0.6 } as const;

// The charge, clipped from the right so the pill's own rounding stays.
const EMPTY = "inset(0 100% 0 0)";
const FULL = "inset(0 0% 0 0)";
const charged = (left: number) => `inset(0 ${Math.round(left * 100)}% 0 0)`;

function formatTime(total: number) {
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { then?: unknown }).then === "function"
  );
}

/**
 * A resend-code button that is its own timer. During the cooldown a primary
 * tint charges across the pill from left to right while the seconds roll
 * down. Fully charged, the button turns solid primary, the arrow spins a
 * full turn and the label morphs to Resend code. Pressing shows a spinner
 * while the code sends, pops a check with Code sent, then charges again.
 */
export function ResendButton({
  seconds = 30,
  onResend,
  startOnMount = true,
  onAvailable,
  labels,
  sound = false,
  className,
  onClick,
  ...rest
}: ResendButtonProps) {
  const t = useMessages("ResendButton", resendButtonMessages, labels);
  const reduce = Boolean(useReducedMotion());
  const playSend = useSound(sendSound, { enabled: sound });
  const playReady = useSound(pingSound, { enabled: sound });
  const descriptionId = useId();

  const [phase, setPhase] = useState<Phase>(startOnMount ? "cooling" : "ready");
  // The length of the running cooldown, fixed when it starts.
  const [total, setTotal] = useState(seconds);
  const [remaining, setRemaining] = useState(seconds);
  // Counts cooldowns, so each one remounts the charge and starts it empty.
  const [cycle, setCycle] = useState(0);
  const [announcement, setAnnouncement] = useState("");

  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // The latest callbacks, so the clock never restarts when they change.
  const latest = useRef({ onAvailable, playReady, available: t("available") });
  useEffect(() => {
    latest.current = { onAvailable, playReady, available: t("available") };
  });

  useEffect(() => {
    if (phase !== "cooling") return;
    const end = Date.now() + total * 1000;
    const id = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setRemaining(left);
      if (left > 0) return;
      window.clearInterval(id);
      setPhase("ready");
      setAnnouncement(latest.current.available);
      latest.current.playReady();
      latest.current.onAvailable?.();
    }, TICK_MS);
    return () => window.clearInterval(id);
    // Every cooldown is entered from another phase, so `phase` restarts the clock.
  }, [phase, total]);

  const startCooldown = () => {
    setTotal(seconds);
    setRemaining(seconds);
    setCycle((count) => count + 1);
    setPhase("cooling");
  };

  // Code sent holds a beat, then the next cooldown starts charging.
  const confirmSent = () => {
    setPhase("sent");
    setAnnouncement(t("sent"));
    window.setTimeout(() => {
      if (mounted.current) startCooldown();
    }, SENT_MS);
  };

  const resend = async () => {
    setAnnouncement("");
    playSend();
    const result = onResend?.();
    if (!isThenable(result)) {
      confirmSent();
      return;
    }
    setPhase("sending");
    const started = Date.now();
    try {
      await result;
    } catch {
      if (mounted.current) setPhase("ready");
      return;
    }
    const wait = Math.max(0, SENDING_MS - (Date.now() - started));
    window.setTimeout(() => {
      if (mounted.current) confirmSent();
    }, wait);
  };

  const ready = phase === "ready";
  const filled = phase !== "cooling";
  const [before, after = ""] = t("cooldown").split("{time}");
  const time = formatTime(remaining);
  const left = total > 0 ? remaining / total : 0;
  const text =
    phase === "cooling"
      ? before
      : phase === "sending"
        ? t("sending")
        : phase === "sent"
          ? t("sent")
          : t("resend");

  const swap = {
    initial: { opacity: 0, scale: reduce ? 1 : 0.5 },
    animate: { opacity: 1, scale: 1, transition: reduce ? FADE : SPRING_SWAP },
    exit: { opacity: 0, scale: reduce ? 1 : 0.5, transition: EXIT },
  };

  return (
    <>
      <motion.button
        type="button"
        aria-label={t("resend")}
        aria-disabled={!ready || undefined}
        aria-busy={phase === "sending" || undefined}
        aria-describedby={phase === "cooling" ? descriptionId : undefined}
        whileTap={reduce || !ready ? undefined : { scale: 0.95 }}
        transition={SPRING_PRESS}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented || !ready) return;
          void resend();
        }}
        className={cn(
          "relative inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors duration-200",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "disabled:pointer-events-none disabled:opacity-50",
          filled
            ? "border-primary bg-primary text-primary-foreground"
            : // A faint track, so the uncharged end still reads as part of the pill.
              "cursor-not-allowed border-border-strong bg-foreground/[0.04] text-muted-foreground",
          ready && "hover:bg-primary/90",
          className,
        )}
        {...rest}
      >
        {/* The charge: a primary tint filling the pill left to right as the
            cooldown runs. Reduced motion steps it once a second instead. */}
        <AnimatePresence initial={false}>
          {phase === "cooling" ? (
            <motion.span
              key={cycle}
              aria-hidden="true"
              className="pointer-events-none absolute -inset-px rounded-full bg-primary/15"
              initial={{ clipPath: reduce ? charged(1) : EMPTY, opacity: 1 }}
              animate={{ clipPath: reduce ? charged(left) : FULL, opacity: 1 }}
              exit={{ opacity: 0, transition: FADE }}
              transition={reduce ? { duration: 0 } : { duration: total, ease: "linear" }}
            />
          ) : null}
        </AnimatePresence>

        {/* Arrow, spinner and check trade places in one fixed slot. The
            arrow stays mounted from cooldown to ready, so it can wake up. */}
        <span aria-hidden="true" className="relative size-4 shrink-0">
          <AnimatePresence initial={false}>
            {phase === "cooling" || phase === "ready" ? (
              <motion.span
                key="arrow"
                className="absolute inset-0"
                initial={swap.initial}
                animate={{
                  opacity: ready ? 1 : 0.5,
                  scale: 1,
                  rotate: ready && !reduce ? 360 : 0,
                  transition: {
                    default: reduce ? FADE : SPRING_SWAP,
                    rotate: ready ? WAKE_SPRING : { duration: 0 },
                  },
                }}
                exit={swap.exit}
              >
                <RotateCw className="size-4" strokeWidth={2.25} />
              </motion.span>
            ) : phase === "sending" ? (
              <motion.span
                key="spinner"
                className="absolute inset-0"
                initial={swap.initial}
                animate={swap.animate}
                exit={swap.exit}
              >
                <motion.span
                  className="block size-4"
                  animate={reduce ? { rotate: 0 } : { rotate: 360 }}
                  transition={reduce ? { duration: 0 } : SPIN}
                >
                  <LoaderCircle className="size-4" strokeWidth={2.25} />
                </motion.span>
              </motion.span>
            ) : (
              <motion.span
                key="check"
                className="absolute inset-0"
                initial={reduce ? swap.initial : { opacity: 0, scale: 0.3, rotate: -45 }}
                animate={
                  reduce
                    ? swap.animate
                    : {
                        opacity: 1,
                        scale: 1,
                        rotate: 0,
                        transition: { default: POP_SPRING, opacity: FADE },
                      }
                }
                exit={swap.exit}
              >
                <Check className="size-4" strokeWidth={2.75} />
              </motion.span>
            )}
          </AnimatePresence>
        </span>

        {/* The pill fits the current label: TextMorph springs its own width
            as the words change, and the countdown grows in and out beside it.
            The digits are tabular, so the width holds while the seconds roll. */}
        <span aria-hidden="true" className="relative inline-flex items-baseline whitespace-pre tabular-nums">
          <TextMorph>{text}</TextMorph>
          <AnimatePresence initial={false}>
            {phase === "cooling" ? (
              <motion.span
                key="time"
                className="inline-flex items-baseline overflow-hidden text-foreground"
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: "auto", opacity: 1, transition: reduce ? FADE : RESIZE }}
                exit={{ width: 0, opacity: 0, transition: reduce ? EXIT : RESIZE }}
              >
                <DigitSwap value={time} direction="down" />
                {after}
              </motion.span>
            ) : null}
          </AnimatePresence>
        </span>

        {phase === "cooling" ? (
          <span id={descriptionId} className="sr-only">
            {t("wait", { time })}
          </span>
        ) : null}
      </motion.button>
      {/* Speaks when the button wakes up and when a code is sent, never on each second. */}
      <span aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </>
  );
}
