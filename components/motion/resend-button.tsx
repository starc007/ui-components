"use client";

import { LoaderCircle, RotateCw } from "lucide-react";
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

export const resendButtonMessages = {
  resend: "Resend code",
  cooldown: "Resend in {time}",
  sending: "Sending",
  wait: "Available in {time}",
  available: "You can resend the code now",
};

export type ResendButtonMessages = typeof resendButtonMessages;

export interface ResendButtonProps
  extends Omit<HTMLMotionProps<"button">, "children" | "onChange"> {
  /** Length of the cooldown, in seconds. Default: 30 */
  seconds?: number;
  /** Sends the code again. Return a promise to show Sending until it settles; the cooldown restarts once it resolves. */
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

type Phase = "cooling" | "sending" | "ready";

// Checks the clock a few times a second, so a late timer never skips a digit.
const TICK_MS = 200;
// Sending shows at least this long, so a fast request still reads as one.
const SENDING_MS = 500;

const EXIT = { duration: 0.12, ease: EASE_OUT } as const;
// One turn per 0.8s, evenly: a spinner should never ease.
const SPIN = { duration: 0.8, ease: "linear", repeat: Number.POSITIVE_INFINITY } as const;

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
 * A resend-code button with a cooldown. While it cools down a small ring
 * drains around the clock and the seconds roll down one digit at a time.
 * When the time runs out the ring fades into a resend arrow, the label
 * morphs to Resend code and the button wakes up. Pressing shows a spinner
 * while the code sends, then the cooldown starts again.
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
    setPhase("cooling");
  };

  const resend = async () => {
    setAnnouncement("");
    playSend();
    const result = onResend?.();
    if (!isThenable(result)) {
      startCooldown();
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
      if (mounted.current) startCooldown();
    }, wait);
  };

  const ready = phase === "ready";
  const [before, after = ""] = t("cooldown").split("{time}");
  const time = formatTime(remaining);
  const left = total > 0 ? remaining / total : 0;
  const text = phase === "cooling" ? before : phase === "sending" ? t("sending") : t("resend");

  const swap = {
    initial: { opacity: 0, scale: reduce ? 1 : 0.6 },
    animate: { opacity: 1, scale: 1, transition: reduce ? { duration: 0.16 } : SPRING_SWAP },
    exit: { opacity: 0, scale: reduce ? 1 : 0.6, transition: EXIT },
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
        "inline-flex h-9 items-center gap-2 rounded-full border pr-3.5 pl-3 text-sm font-medium transition-colors duration-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:pointer-events-none disabled:opacity-50",
        ready
          ? "border-primary/30 bg-primary/10 text-primary hover:bg-primary/15"
          : "cursor-not-allowed border-border text-muted-foreground",
        className,
      )}
      {...rest}
    >
      {/* Ring, spinner and arrow trade places in one fixed slot. */}
      <span aria-hidden="true" className="relative size-4 shrink-0">
        <AnimatePresence initial={false}>
          {phase === "cooling" ? (
            <motion.span
              key="ring"
              className="absolute inset-0"
              initial={swap.initial}
              animate={swap.animate}
              exit={swap.exit}
            >
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="size-4">
                <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity={0.2} strokeWidth={2} />
                <g transform="rotate(-90 8 8)">
                  <motion.circle
                    cx="8"
                    cy="8"
                    r="6"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    initial={{ pathLength: reduce ? left : 1 }}
                    animate={{ pathLength: reduce ? left : 0 }}
                    transition={reduce ? { duration: 0 } : { duration: total, ease: "linear" }}
                  />
                </g>
              </svg>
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
              key="arrow"
              className="absolute inset-0"
              initial={swap.initial}
              animate={swap.animate}
              exit={swap.exit}
            >
              <RotateCw className="size-4" strokeWidth={2.25} />
            </motion.span>
          )}
        </AnimatePresence>
      </span>

      {/* Every label is stacked invisibly in one cell, so the button is as
          wide as the longest and never shifts while the label changes. */}
      <span aria-hidden="true" className="inline-grid whitespace-pre tabular-nums">
        <span className="invisible col-start-1 row-start-1">{`${before}${formatTime(seconds)}${after}`}</span>
        <span className="invisible col-start-1 row-start-1">{t("resend")}</span>
        <span className="invisible col-start-1 row-start-1">{t("sending")}</span>
        <span className="col-start-1 row-start-1 inline-flex items-baseline">
          <TextMorph>{text}</TextMorph>
          <AnimatePresence initial={false} mode="popLayout">
            {phase === "cooling" ? (
              <motion.span
                key="time"
                className="inline-flex items-baseline"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { duration: 0.16, ease: EASE_OUT } }}
                exit={{ opacity: 0, transition: EXIT }}
              >
                <DigitSwap value={time} direction="down" />
                {after}
              </motion.span>
            ) : null}
          </AnimatePresence>
        </span>
      </span>

      {phase === "cooling" ? (
        <span id={descriptionId} className="sr-only">
          {t("wait", { time })}
        </span>
      ) : null}
    </motion.button>
    {/* Speaks only when the button wakes up, never on each second. */}
    <span aria-live="polite" className="sr-only">
      {announcement}
    </span>
    </>
  );
}
