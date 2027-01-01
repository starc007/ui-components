"use client";

import {
  type AnimationPlaybackControlsWithThen,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { EASE_IN, EASE_IN_OUT, EASE_OUT } from "@/lib/ease";
import { useHydratedReducedMotion } from "@/lib/hooks/use-hydrated";
import { useMessages } from "@/lib/i18n";
import { useSound } from "@/lib/sound";
import { defineSound } from "@/lib/sounds/engine";
import { capturePointer, TOUCH_GESTURE_CLASS } from "@/lib/touch";
import { cn } from "@/lib/utils";

/** English defaults. Override per instance with `labels`, or app-wide with `LocaleProvider`. */
export const receiptPrinterMessages = {
  receipt: "Receipt",
  idle: "Ready",
  printing: "Printing",
  printed: "Printed",
  tear: "Tear off",
};

export type ReceiptPrinterMessages = typeof receiptPrinterMessages;

export interface ReceiptPrinterProps {
  /** Whether the receipt is out. Turning it on prints the receipt; turning it off feeds it back in, unless it was torn off. */
  printed: boolean;
  /** Called when the receipt is torn off, by a drag or the button. Set `printed` to false here so it can print again. */
  onTear?: () => void;
  /** Called when the last line has come out. */
  onPrinted?: () => void;
  /** The receipt. Each direct child is one line, and the paper stops after each one. */
  children: ReactNode;
  /** Seconds per line, pause included. Default: 0.15 */
  lineDuration?: number;
  /** Plays a soft feed sound per line and a rip on tearing. Default: false */
  sound?: boolean;
  /** Translated strings, merged over the English defaults. */
  labels?: Partial<ReceiptPrinterMessages>;
  /** Classes merged onto the root. Set the width here. */
  className?: string;
  /** Classes merged onto the paper. */
  paperClassName?: string;
}

export interface ReceiptRowProps {
  /** Left side, such as an item name. */
  label: ReactNode;
  /** Right side, such as a price. */
  value?: ReactNode;
  /** Classes merged onto the row. */
  className?: string;
}

type Phase = "idle" | "printing" | "ready" | "retracting" | "torn";

/** Share of a line's time the paper moves for; it rests for the remainder. */
const MOVE_SHARE = 0.6;
/** Feeding back in, in seconds. Quicker than printing. */
const RETRACT = 0.35;
/** Distance of a drag that rips the paper, in px. */
const TEAR_AT = 52;
/** Paper the slot still grips once printing is done, in px. Covers the give, the lean and the teeth, so the cut edge only shows after the rip. */
const GRIP = 18;
/** Most the paper gives before it rips, in px. */
const GIVE = 7;
/** Most the paper leans with the drag, in degrees, before and after the rip. */
const LEAN_HELD = 2;
const LEAN_LOOSE = 12;
/** Falling away after the rip: seconds, and distance in px. */
const FALL = 0.6;
const FALL_DISTANCE = 340;
/** Cross-fade that replaces every move under reduced motion, in seconds. */
const REDUCED = 0.2;
/** How far the paper nods forward when a line stops, in degrees. */
const NOD = 7;
const TEETH = 28;
const TOOTH = 5;

/** Loose paper under a finger: light, quick, with a trace of overshoot. Softer than the shared springs, which are tuned for controls. */
const SPRING_PAPER = { type: "spring", stiffness: 420, damping: 26, mass: 0.6 } as const;

const feedSound = defineSound({
  name: "Receipt feed",
  duration: 0.07,
  vary: 0.05,
  room: 0.05,
  build: (v) => {
    v.noise({ freq: 1500, to: 2100, q: 1.4, attack: 0.008, decay: 0.05, gain: 0.3 });
    v.click({ freq: 2600, q: 2, at: 0.05, decay: 0.004, gain: 0.3 });
  },
});

const ripSound = defineSound({
  name: "Receipt rip",
  duration: 0.2,
  vary: 0.06,
  room: 0.1,
  build: (v) => {
    v.noise({ freq: 2400, to: 5200, q: 0.7, attack: 0.01, decay: 0.16, gain: 0.55 });
    for (let i = 0; i < 9; i++) v.click({ freq: 3200 + i * 260, q: 1.5, at: i * 0.016, decay: 0.006, gain: 0.35 });
  },
});

/** The serrated cut at both ends of the paper. */
const PAPER_EDGE = (() => {
  const points: string[] = [];
  for (let i = 0; i <= TEETH * 2; i++) points.push(`${(i / (TEETH * 2)) * 100}% ${i % 2 ? 0 : TOOTH}px`);
  for (let i = TEETH * 2; i >= 0; i--) {
    points.push(`${(i / (TEETH * 2)) * 100}% ${i % 2 ? "100%" : `calc(100% - ${TOOTH}px)`}`);
  }
  return `polygon(${points.join(", ")})`;
})();

/** Paper is white in both themes, so text and borders on it use fixed inks. */
const PAPER_INK = {
  "--foreground": "#1c1c1a",
  "--muted-foreground": "#6a6a65",
  "--border": "#cfcfc9",
  backgroundColor: "#fcfcfa",
  color: "#1c1c1a",
  clipPath: PAPER_EDGE,
} as CSSProperties;

const limit = (value: number, most: number) => Math.max(-most, Math.min(most, value));

/** One line with a label on the left and a value on the right. */
export function ReceiptRow({ label, value, className }: ReceiptRowProps) {
  return (
    <div className={cn("flex items-baseline justify-between gap-4", className)}>
      <span className="min-w-0">{label}</span>
      {value === undefined ? null : <span className="shrink-0 tabular-nums">{value}</span>}
    </div>
  );
}

/** A dashed line across the receipt. */
export function ReceiptRule({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("border-border border-t border-dashed", className)} />;
}

/**
 * A small printer that feeds a receipt up out of its slot one line at a time.
 * Once it is out, pull the paper until it rips, or press the button, and it
 * falls away. The space for the paper is always reserved, so nothing around
 * it moves.
 */
export function ReceiptPrinter({
  printed,
  onTear,
  onPrinted,
  children,
  lineDuration = 0.15,
  sound = false,
  labels,
  className,
  paperClassName,
}: ReceiptPrinterProps) {
  const t = useMessages("ReceiptPrinter", receiptPrinterMessages, labels);
  const reduce = useReducedMotion() ?? false;
  const still = useHydratedReducedMotion();
  const playFeed = useSound(feedSound, { enabled: sound, volume: 0.6 });
  const playRip = useSound(ripSound, { enabled: sound });

  const [phase, setPhase] = useState<Phase>(printed ? "ready" : "idle");
  const phaseRef = useRef(phase);
  const go = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const paperRef = useRef<HTMLDivElement>(null);
  const linesRef = useRef<HTMLDivElement>(null);
  /** Paper still inside the printer, in px. */
  const feed = useMotionValue(GRIP);
  const pullX = useMotionValue(0);
  const pullY = useMotionValue(0);
  const lean = useMotionValue(0);
  const nod = useMotionValue(0);
  const opacity = useMotionValue(1);
  const shake = useMotionValue(0);
  const y = useTransform(() => feed.get() + pullY.get());

  /** Feed positions that still have a line to announce, next one first. */
  const stops = useRef<number[]>([]);
  const running = useRef(new Set<AnimationPlaybackControlsWithThen>());
  const play = useCallback((controls: AnimationPlaybackControlsWithThen) => {
    running.current.add(controls);
    controls.then(() => running.current.delete(controls));
    return controls;
  }, []);
  const stopAll = useCallback(() => {
    for (const controls of running.current) controls.stop();
    running.current.clear();
  }, []);
  useEffect(() => stopAll, [stopAll]);

  const live = useRef({ onTear, onPrinted, lineDuration, reduce });
  useLayoutEffect(() => {
    live.current = { onTear, onPrinted, lineDuration, reduce };
  });

  useMotionValueEvent(feed, "change", (value) => {
    if (phaseRef.current !== "printing") return;
    let passed = false;
    while (stops.current.length && value <= stops.current[0] + 0.5) {
      stops.current.shift();
      passed = true;
    }
    if (!passed) return;
    playFeed();
    play(animate(shake, [0, 1.5, 0], { duration: 0.12, ease: EASE_OUT }));
    play(animate(nod, [nod.get(), NOD, 0], { duration: 0.3, times: [0, 0.25, 1], ease: EASE_OUT }));
  });

  const print = useCallback(() => {
    const paper = paperRef.current;
    const lines = linesRef.current;
    if (!paper || !lines) return;
    stopAll();
    const height = paper.offsetHeight;
    // A receipt that was feeding back in turns around from where it is.
    const from = phaseRef.current === "retracting" ? feed.get() : height;
    pullX.set(0);
    pullY.set(0);
    lean.set(0);
    nod.set(0);
    go("printing");
    const done = () => {
      if (phaseRef.current !== "printing") return;
      go("ready");
      live.current.onPrinted?.();
    };
    if (live.current.reduce) {
      feed.set(GRIP);
      opacity.set(0);
      play(animate(opacity, 1, { duration: REDUCED, ease: EASE_OUT })).then(done);
      return;
    }
    opacity.set(1);
    feed.set(from);

    const ends = Array.from(lines.children, (line) => {
      const box = line as HTMLElement;
      return height - (lines.offsetTop + box.offsetTop + box.offsetHeight);
    }).filter((end) => end > GRIP && end < from - 1);
    ends.push(GRIP);
    stops.current = [...ends];

    const keyframes = [from];
    const times = [0];
    const ease: (typeof EASE_OUT | "linear")[] = [];
    ends.forEach((end, index) => {
      keyframes.push(end, end);
      times.push((index + MOVE_SHARE) / ends.length, (index + 1) / ends.length);
      ease.push(EASE_OUT, "linear");
    });
    play(
      animate(feed, keyframes, { duration: ends.length * Math.max(0.03, live.current.lineDuration), times, ease: ease as never }),
    ).then(done);
  }, [feed, go, lean, nod, opacity, play, pullX, pullY, stopAll]);

  const retract = useCallback(() => {
    const paper = paperRef.current;
    if (!paper) return;
    stopAll();
    go("retracting");
    const done = () => {
      if (phaseRef.current === "retracting") go("idle");
    };
    if (live.current.reduce) {
      play(animate(opacity, 0, { duration: REDUCED, ease: EASE_OUT })).then(done);
      return;
    }
    play(animate(pullX, 0, SPRING_PAPER));
    play(animate(pullY, 0, SPRING_PAPER));
    play(animate(lean, 0, SPRING_PAPER));
    play(animate(nod, 0, { duration: 0.1 }));
    play(animate(feed, paper.offsetHeight, { duration: RETRACT, ease: EASE_IN_OUT })).then(done);
  }, [feed, go, lean, nod, opacity, play, pullX, pullY, stopAll]);

  const was = useRef(printed);
  useEffect(() => {
    if (was.current === printed) return;
    was.current = printed;
    if (printed) print();
    // A torn receipt is already on its way down.
    else if (phaseRef.current !== "torn" && phaseRef.current !== "idle") retract();
  }, [printed, print, retract]);

  const rip = () => {
    go("torn");
    playRip();
    play(animate(shake, [0, 2, 0], { duration: 0.16, ease: EASE_OUT }));
  };

  /** Lets go of a torn receipt: it drops in front of the printer and fades. */
  const fall = (direction: number) => {
    const done = () => {
      if (phaseRef.current === "torn") go("idle");
    };
    if (live.current.reduce) {
      play(animate(opacity, 0, { duration: REDUCED, ease: EASE_OUT })).then(done);
    } else {
      play(animate(pullX, pullX.get() + direction * 50, { duration: FALL, ease: "linear" }));
      play(animate(lean, lean.get() + direction * 16, { duration: FALL, ease: EASE_IN }));
      play(animate(opacity, 0, { duration: FALL * 0.45, delay: FALL * 0.55, ease: "linear" }));
      play(animate(pullY, pullY.get() + FALL_DISTANCE, { duration: FALL, ease: EASE_IN })).then(done);
    }
    live.current.onTear?.();
  };

  const tear = () => {
    if (phaseRef.current !== "ready") return;
    stopAll();
    rip();
    if (live.current.reduce) {
      fall(1);
      return;
    }
    // The same pull a hand gives it: up and to one side, then let go.
    play(animate(pullX, 14, SPRING_PAPER));
    play(animate(lean, 5, SPRING_PAPER));
    play(animate(pullY, -34, { duration: 0.18, ease: EASE_OUT })).then(() => {
      if (phaseRef.current === "torn") fall(1);
    });
  };

  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const grab = (event: PointerEvent<HTMLDivElement>) => {
    if (reduce || phaseRef.current !== "ready" || event.button !== 0) return;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    capturePointer(event.currentTarget, event.pointerId);
  };
  const pull = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    const distance = Math.hypot(dx, dy);
    if (phaseRef.current === "ready" && distance > TEAR_AT) rip();
    if (phaseRef.current === "torn") {
      // Free of the slot, the paper catches up with the pointer.
      play(animate(pullX, dx, SPRING_PAPER));
      play(animate(pullY, dy, SPRING_PAPER));
      play(animate(lean, limit(dx * 0.08, LEAN_LOOSE), SPRING_PAPER));
      return;
    }
    if (phaseRef.current !== "ready") return;
    // Held by the slot: it gives less the further it is pulled, and never down into the printer.
    const give = GIVE * (1 - Math.exp(-distance / 40));
    pullX.set(distance ? (dx / distance) * give * 0.4 : 0);
    pullY.set(distance ? Math.min(0, dy / distance) * give : 0);
    lean.set(limit(dx * 0.06, LEAN_HELD));
  };
  const letGo = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    if (phaseRef.current === "torn") {
      stopAll();
      fall(pullX.get() < 0 ? -1 : 1);
      return;
    }
    if (phaseRef.current !== "ready") return;
    play(animate(pullX, 0, SPRING_PAPER));
    play(animate(pullY, 0, SPRING_PAPER));
    play(animate(lean, 0, SPRING_PAPER));
  };

  const ready = phase === "ready";
  const loose = phase === "torn";
  const status = phase === "printing" ? t("printing") : ready ? t("printed") : t("idle");

  return (
    <div className={cn("relative flex w-72 max-w-full flex-col items-center", className)}>
      {/* Hides only what is below the slot, so the paper can lean past the sides. */}
      <div
        className="relative z-10 -mb-[17px] w-[calc(100%-3rem)]"
        style={loose ? undefined : { clipPath: "inset(-100vh -100vw 0 -100vw)" }}
      >
        <motion.div
          ref={paperRef}
          role="group"
          aria-label={t("receipt")}
          inert={loose || phase === "retracting"}
          onPointerDown={grab}
          onPointerMove={pull}
          onPointerUp={letGo}
          onPointerCancel={letGo}
          style={{ x: pullX, y, rotate: lean, rotateX: nod, opacity, transformPerspective: 600, transformOrigin: "50% 100%" }}
          className={cn(
            "drop-shadow-[0_1px_3px_rgb(0_0_0/0.16)]",
            phase === "idle" && "invisible",
            // Sideways drags pull the paper on touch; vertical ones still scroll the page.
            ready && !still && "touch-pan-y cursor-grab active:cursor-grabbing",
            (ready || loose) && !still && TOUCH_GESTURE_CLASS,
            loose && "pointer-events-auto",
          )}
        >
          <div style={PAPER_INK} className={cn("relative px-5 pt-6 pb-9 font-mono text-xs leading-5", paperClassName)}>
            <div ref={linesRef} className="relative flex flex-col gap-1.5">
              {children}
            </div>
            {/* The roll's curl, as light falling off the top edge. */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-linear-to-b from-black/8 to-transparent" />
          </div>
        </motion.div>
      </div>

      <motion.div style={{ y: shake }} className="w-full rounded-2xl border border-border bg-card px-3 pt-3 pb-3">
        <div aria-hidden="true" className="h-2 rounded-full bg-black/85 ring-1 ring-border" />
        <div className="mt-3 flex items-center justify-between gap-3 pl-1">
          <span role="status" className="flex items-center gap-2 text-muted-foreground text-xs">
            <span
              aria-hidden="true"
              className={cn(
                "size-1.5 rounded-full transition-colors duration-150",
                phase === "printing" ? "bg-primary motion-safe:animate-pulse" : ready ? "bg-primary" : "bg-muted-foreground/40",
              )}
            />
            {status}
          </span>
          {/* aria-disabled, not disabled, so pressing it does not drop keyboard focus. */}
          <button
            type="button"
            aria-disabled={!ready}
            onClick={tear}
            className={cn(
              "h-7 rounded-full border border-border px-3 font-medium text-xs outline-none transition-[opacity,background-color] duration-150 focus-visible:ring-2 focus-visible:ring-ring",
              ready ? "text-foreground hover:bg-muted" : "cursor-default text-muted-foreground opacity-50",
            )}
          >
            {t("tear")}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
