"use client";

import {
  type CSSProperties,
  memo,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useHydratedReducedMotion } from "@/lib/hooks/use-hydrated";
import { useMessages } from "@/lib/i18n";
import { PaperStrip, SLICE, TAIL } from "@/lib/paper-strip";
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
  print: "Print",
  tear: "Tear off",
};

export type ReceiptPrinterMessages = typeof receiptPrinterMessages;

export interface ReceiptPrinterProps {
  /** Whether the receipt is out. Turning it on prints the receipt; turning it off feeds it back in, unless it was torn off. */
  printed: boolean;
  /** Shows a Print button on the printer while it is empty, and runs when it is pressed. Set `printed` to true here. */
  onPrint?: () => void;
  /** Called when the torn receipt is let go, by a drag or the button. Set `printed` to false here so it can print again. */
  onTear?: () => void;
  /** Called when the whole receipt is out. */
  onPrinted?: () => void;
  /** The receipt, as static content. It is drawn in slices so it can bend, so links and inputs inside it do not work. */
  children: ReactNode;
  /** About how long printing takes, in seconds. Default: 2.2 */
  duration?: number;
  /** Plays a soft feed sound while printing and a rip on tearing. Default: false */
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

/** Feeding back in, in seconds. */
const RETRACT = 0.55;
/** The feed eases in and out once per this much paper, like a printer laying down lines. */
const LINE = 26;
/** How deep that rhythm goes, 0 to 1. */
const RHYTHM = 0.6;
/** Fade that replaces every move under reduced motion, in ms. */
const REDUCED = 200;
/** Seconds the button's own pull takes before it lets go. */
const AUTO_PULL = 0.46;
/** Viewer distance, in px. Close enough that the curl reads as depth. */
const DEPTH = 900;
/** How far each slice runs on under the next, in px. Covers the widest gap a sideways bend opens. */
const OVERLAP = 5;
const TEETH = 30;
const TOOTH = 4;

const feedSound = defineSound({
  name: "Receipt feed",
  duration: 0.1,
  vary: 0.06,
  room: 0.05,
  build: (v) => {
    v.noise({ freq: 1300, to: 1900, q: 1.2, attack: 0.02, decay: 0.07, gain: 0.26 });
  },
});

const ripSound = defineSound({
  name: "Receipt rip",
  duration: 0.12,
  vary: 0.12,
  room: 0.08,
  build: (v) => {
    v.noise({ freq: 2600, to: 4800, q: 0.7, attack: 0.006, decay: 0.09, gain: 0.45 });
    for (let i = 0; i < 4; i++) v.click({ freq: 3200 + i * 420, q: 1.5, at: i * 0.014, decay: 0.006, gain: 0.3 });
  },
});

/** The serrated cut, along the top or the bottom of a slice. */
const cut = (edge: "top" | "bottom") => {
  const points = Array.from({ length: TEETH * 2 + 1 }, (_, i) => {
    const deep = i % 2 === 0;
    const x = `${(i / (TEETH * 2)) * 100}%`;
    if (edge === "top") return `${x} ${deep ? TOOTH : 0}px`;
    return `${x} ${deep ? `calc(100% - ${TOOTH}px)` : "100%"}`;
  });
  const rest = edge === "top" ? ["100% 100%", "0% 100%"] : ["100% 0%", "0% 0%"];
  return `polygon(${[...points, ...rest].join(", ")})`;
};
const CUT_TOP = cut("top");
const CUT_BOTTOM = cut("bottom");

/** Paper is white in both themes, so text and borders on it use fixed inks. */
const PAPER_INK = {
  "--foreground": "#1c1c1a",
  "--muted-foreground": "#6a6a65",
  "--border": "#cfcfc9",
  backgroundColor: "#fdfdfb",
  color: "#1c1c1a",
} as CSSProperties;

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

const sheetClass = (className?: string) =>
  cn("flex flex-col gap-1.5 px-5 pt-9 pb-7 font-mono text-xs leading-5", className);

/** The same receipt once per slice, each showing its own 12px. Memoized, so printing never re-renders it. */
const Slices = memo(function Slices({
  count,
  className,
  children,
}: {
  count: number;
  className?: string;
  children: ReactNode;
}) {
  return Array.from({ length: count }, (_, i) => (
    <div
      // biome-ignore lint/suspicious/noArrayIndexKey: a slice is its position
      key={i}
      className="absolute inset-x-0 top-0 origin-top overflow-hidden will-change-transform"
      style={{
        // The extra slides under the next slice, so no gap opens at a bend.
        height: i === count - 1 ? SLICE : SLICE + OVERLAP,
        clipPath: i === 0 ? CUT_TOP : i === count - 1 ? CUT_BOTTOM : undefined,
      }}
    >
      <div
        className={cn("absolute inset-x-0", sheetClass(className))}
        style={{ ...PAPER_INK, top: -i * SLICE, height: count * SLICE }}
      >
        {children}
      </div>
      {/* Shade at the slice's two edges, blended between them, so the bend looks round. */}
      <div className="absolute inset-0 opacity-0" style={{ background: `linear-gradient(#000, transparent ${SLICE}px)` }} />
      <div className="absolute inset-0 opacity-0" style={{ background: `linear-gradient(transparent, #000 ${SLICE}px)` }} />
    </div>
  ));
});

/** Shade for a tilt, lit from slightly below the viewer. */
const shade = (tilt: number) => Math.max(0.03, Math.min(0.5, 0.035 + 0.13 * tilt + 0.3 * (1 - Math.cos(tilt))));

/**
 * A small printer with a receipt that behaves like paper. It feeds out and
 * hangs from the slot, curls at the end and sways. Pull it and it goes taut,
 * rips from one side to the other, and flutters down when you let go. Its
 * space is always reserved, so nothing around it moves.
 */
export function ReceiptPrinter({
  printed,
  onPrint,
  onTear,
  onPrinted,
  children,
  duration = 2.2,
  sound = false,
  labels,
  className,
  paperClassName,
}: ReceiptPrinterProps) {
  const t = useMessages("ReceiptPrinter", receiptPrinterMessages, labels);
  const still = useHydratedReducedMotion();
  const playFeed = useSound(feedSound, { enabled: sound, volume: 0.5 });
  const playRip = useSound(ripSound, { enabled: sound });

  const [phase, setPhase] = useState<Phase>(printed ? "ready" : "idle");
  const phaseRef = useRef(phase);
  const go = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);
  const [count, setCount] = useState(0);
  const bends = count > 0 && !still;

  const sheetRef = useRef<HTMLElement>(null);
  const clipRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const paper = useRef<PaperStrip | null>(null);
  const frame = useRef(0);
  const last = useRef(0);
  const clock = useRef(0);
  const from = useRef(0);
  const heard = useRef(0);
  const auto = useRef<number | null>(null);
  /** Asked to print while the last receipt was still falling. */
  const again = useRef(false);

  const live = useRef({ onTear, onPrinted, duration });
  useLayoutEffect(() => {
    live.current = { onTear, onPrinted, duration };
  });

  const draw = useCallback(() => {
    const p = paper.current;
    const strip = stripRef.current;
    const clip = clipRef.current;
    const shadow = shadowRef.current;
    if (!p || !strip || !clip || !shadow) return;
    const held = p.mode === "held";
    clip.style.visibility = p.out > 0 ? "visible" : "hidden";
    // Hides what is still inside the printer. A loose sheet is in front of it.
    clip.style.clipPath = held ? "inset(0 -100vw -100vh -100vw)" : "none";
    const attached = 1 - p.freed;
    const pivot = (-p.ripSide * p.width) / 2;
    strip.style.opacity = String(p.opacity);
    strip.style.transformOrigin = `calc(50% + ${pivot}px) 0`;
    strip.style.transform = `translate(${p.offsetX}px, ${p.offsetY}px) rotate(${p.hinge}rad)`;
    for (let i = 0; i < p.count; i++) {
      const slice = strip.children[i] as HTMLElement | undefined;
      if (!slice) return;
      slice.style.transform = `perspective(${DEPTH}px) translate3d(${p.x[i]}px, ${p.y[i]}px, ${p.z[i]}px) rotateZ(${p.turn[i]}rad) rotateX(${p.tilt[i]}rad)`;
      const before = p.tilt[Math.max(0, i - 1)];
      const after = p.tilt[Math.min(p.count - 1, i + 1)];
      // The printer's lip keeps the light off the first few px.
      const lip = 0.3 * attached * Math.exp(-Math.max(0, p.y[i]) / 9);
      const lipEnd = 0.3 * attached * Math.exp(-Math.max(0, p.y[i] + SLICE) / 9);
      (slice.children[1] as HTMLElement).style.opacity = String(shade((before + p.tilt[i]) / 2) + lip);
      (slice.children[2] as HTMLElement).style.opacity = String(shade((after + p.tilt[i]) / 2) + lipEnd);
    }
    const end = p.count - 1;
    const seen = (i: number, y: number) => (y * DEPTH) / (DEPTH - p.z[i]);
    const top = held ? 0 : seen(0, p.y[0]);
    const reach = Math.max(0, seen(end, p.y[end] + SLICE) - top);
    const lift = 4 + p.freed * 6;
    shadow.style.opacity = String(p.opacity * (1 - p.freed * 0.35));
    shadow.style.transform = `translate(${p.offsetX + p.x[0] + lift * 0.5}px, ${p.offsetY + top + lift}px) rotate(${p.turn[end] * 0.8 + p.hinge}rad) scaleY(${reach / (p.count * SLICE)})`;
  }, []);

  const start = useRef<() => void>(() => {});
  const wake = useCallback(() => {
    if (frame.current) return;
    last.current = performance.now();
    frame.current = requestAnimationFrame(() => start.current());
  }, []);

  const print = useCallback(() => {
    if (phaseRef.current === "torn") {
      again.current = true;
      return;
    }
    const old = paper.current;
    if (old && phaseRef.current !== "retracting") paper.current = new PaperStrip(old.count, old.width);
    clock.current = 0;
    heard.current = 0;
    auto.current = null;
    go("printing");
    wake();
  }, [go, wake]);

  const finish = () => {
    const old = paper.current;
    if (old) paper.current = new PaperStrip(old.count, old.width);
    draw();
    go("idle");
    if (!again.current) return;
    again.current = false;
    print();
  };

  useLayoutEffect(() => {
    start.current = () => {
      frame.current = 0;
      const p = paper.current;
      if (!p) return;
      const now = performance.now();
      const delta = Math.min(0.05, (now - last.current) / 1000);
      last.current = now;
      clock.current += delta;
      let busy = false;

      if (phaseRef.current === "printing") {
        busy = true;
        // Mean speed of the rhythm below is this times sqrt(1 - RHYTHM²), and the soft start and stop cost a bit more.
        const pace = p.length / Math.max(0.2, live.current.duration) / Math.sqrt(1 - RHYTHM * RHYTHM) * 1.15;
        const ease = Math.min(1, 0.25 + clock.current * 5, 0.1 + (p.length - p.out) / 26);
        const speed = pace * ease * (1 - RHYTHM * Math.sin((p.out / LINE) * Math.PI * 2));
        p.out = Math.min(p.length, p.out + speed * delta);
        const line = Math.floor(p.out / LINE);
        if (line > heard.current) {
          heard.current = line;
          playFeed();
          // Each line nudges the sheet, which is what keeps it alive while it prints.
          p.puff(p.count - 1 - Math.floor(p.out / SLICE / 2), line % 2 ? 0.5 : -0.35);
        }
        if (p.length - p.out < 0.3) {
          p.out = p.length;
          go("ready");
          live.current.onPrinted?.();
        }
      } else if (phaseRef.current === "retracting") {
        busy = true;
        const k = Math.min(1, clock.current / RETRACT);
        p.out = from.current * (1 - k * k * (3 - 2 * k));
        if (k === 1) {
          finish();
          return;
        }
      }

      const before = p.ripped;
      if (auto.current !== null) {
        busy = true;
        auto.current += delta;
        const k = Math.min(1, auto.current / AUTO_PULL);
        p.pull(44 * k, 150 * k * k);
        if (k === 1) {
          auto.current = null;
          letGo();
        }
      }
      rippedFrom(before);

      const moving = p.advance(delta);
      if (bodyRef.current) {
        // The printer gives a little with the feed and with the pull.
        const shake = phaseRef.current === "printing" ? 0.5 * Math.sin((p.out / LINE) * Math.PI * 2) : 0;
        bodyRef.current.style.transform = `translateY(${shake}px)`;
      }
      draw();
      if (p.mode === "falling" && p.opacity <= 0) {
        finish();
        return;
      }
      if (busy || moving) frame.current = requestAnimationFrame(() => start.current());
    };
  });

  /** Plays the rip as it crosses the paper, and notices when it is through. */
  const rippedFrom = (before: number) => {
    const p = paper.current;
    if (!p || p.ripped === before) return;
    if (Math.floor(p.ripped * 7) > Math.floor(before * 7) || p.ripped === 1) {
      playRip({ volume: p.ripped === 1 ? 1 : 0.55, pitch: 0.9 + p.ripped * 0.25 });
    }
    if (p.mode === "loose" && phaseRef.current === "ready") go("torn");
  };

  const letGo = () => {
    const p = paper.current;
    if (!p) return;
    p.release();
    if (p.mode === "falling") live.current.onTear?.();
    wake();
  };

  // Measure the sheet, and cut it into slices that fit.
  useLayoutEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    const measure = () => {
      const next = Math.ceil(sheet.offsetHeight / SLICE);
      const width = sheet.offsetWidth;
      const old = paper.current;
      if (!next || (old?.count === next && old.width === width)) return;
      const strip = new PaperStrip(next, width);
      if (phaseRef.current === "ready" || phaseRef.current === "printing") strip.rest(strip.length);
      paper.current = strip;
      setCount(next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(sheet);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (bends && count) draw();
  }, [bends, count, draw]);

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    },
    [],
  );

  const was = useRef(printed);
  useEffect(() => {
    if (was.current === printed) return;
    was.current = printed;
    if (still) {
      go(printed ? "ready" : "idle");
      if (printed) live.current.onPrinted?.();
      return;
    }
    if (printed) {
      print();
      return;
    }
    again.current = false;
    // A torn receipt is already on its way down.
    if (phaseRef.current === "torn" || phaseRef.current === "idle") return;
    paper.current?.release();
    auto.current = null;
    from.current = paper.current?.out ?? 0;
    clock.current = 0;
    go("retracting");
    wake();
  }, [printed, still, print, go, wake]);

  const tear = () => {
    const p = paper.current;
    if (phaseRef.current !== "ready" || auto.current !== null) return;
    if (still || !p) {
      go("idle");
      onTear?.();
      return;
    }
    p.hold(Math.floor(p.count * 0.7), 1);
    auto.current = 0;
    wake();
  };

  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const hover = useRef<{ x: number; at: number } | null>(null);
  const slotPoint = (event: PointerEvent<HTMLDivElement>) => {
    const box = clipRef.current?.getBoundingClientRect();
    return { x: event.clientX - (box?.left ?? 0), y: event.clientY - (box?.top ?? 0) };
  };
  const grab = (event: PointerEvent<HTMLDivElement>) => {
    const p = paper.current;
    if (!p || phaseRef.current !== "ready" || auto.current !== null || event.button !== 0) return;
    const at = slotPoint(event);
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    capturePointer(event.currentTarget, event.pointerId);
    p.hold(p.sliceAt(at.y), at.x < p.width / 2 ? -1 : 1);
    wake();
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const p = paper.current;
    if (!p) return;
    if (drag.current) {
      if (drag.current.id !== event.pointerId) return;
      const before = p.ripped;
      p.pull(event.clientX - drag.current.x, event.clientY - drag.current.y);
      rippedFrom(before);
      wake();
      return;
    }
    if (event.pointerType === "touch" || phaseRef.current !== "ready") return;
    // A passing pointer stirs the paper.
    const now = performance.now();
    const passed = hover.current;
    hover.current = { x: event.clientX, at: now };
    if (!passed || now - passed.at > 80) return;
    const speed = Math.abs(event.clientX - passed.x) / Math.max(8, now - passed.at);
    p.puff(p.sliceAt(slotPoint(event).y), -Math.min(0.3, speed * 0.1));
    wake();
  };
  const drop = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    letGo();
  };

  const ready = phase === "ready";
  const out = ready || phase === "printing";
  const status = phase === "printing" ? t("printing") : ready ? t("printed") : t("idle");
  const canPrint = onPrint !== undefined && !printed && (phase === "idle" || phase === "torn");
  const active = canPrint || ready;

  return (
    <div className={cn("relative flex w-72 max-w-full flex-col items-center", className)}>
      <div ref={bodyRef} className="w-full rounded-2xl border border-border bg-card px-3 pt-3 pb-2.5">
        <div className="flex items-center justify-between gap-3 pl-1">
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
          {/* One button for both jobs, and aria-disabled, not disabled, so keyboard focus stays put. */}
          <button
            type="button"
            aria-disabled={!active}
            onClick={canPrint ? onPrint : tear}
            className={cn(
              "h-7 rounded-full border border-border px-3 font-medium text-xs outline-none transition-[opacity,background-color] duration-150 focus-visible:ring-2 focus-visible:ring-ring",
              active ? "text-foreground hover:bg-muted" : "cursor-default text-muted-foreground opacity-50",
            )}
          >
            {canPrint ? t("print") : t("tear")}
          </button>
        </div>
        <div aria-hidden="true" className="mt-3 h-1.5 rounded-full bg-black/85 ring-1 ring-border" />
      </div>

      <div className="relative z-10 -mt-3.5 w-[calc(100%-2.75rem)]" style={count ? { height: count * SLICE - TAIL } : undefined}>
        {/* The receipt itself: read by screen readers, measured for the slices, and shown flat under reduced motion. */}
        <figure
          ref={sheetRef}
          aria-label={t("receipt")}
          className={cn(
            sheetClass(paperClassName),
            "pointer-events-none transition-[opacity,visibility]",
            !out && "invisible",
            (bends || !out) && "opacity-0",
          )}
          style={{ ...PAPER_INK, marginTop: -TAIL, clipPath: CUT_BOTTOM, transitionDuration: still ? `${REDUCED}ms` : "0ms" }}
        >
          {children}
        </figure>
        {bends ? (
          <div ref={clipRef} aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div
              ref={shadowRef}
              className="absolute inset-x-1 top-0 origin-top bg-black/20 blur-[7px] will-change-transform"
              style={{ height: count * SLICE }}
            />
            <div
              ref={stripRef}
              onPointerDown={grab}
              onPointerMove={move}
              onPointerUp={drop}
              onPointerCancel={drop}
              className={cn(
                "absolute inset-0",
                TOUCH_GESTURE_CLASS,
                // On touch, pulling down tears. Swiping up still scrolls the page where the browser can tell them apart.
                (ready || phase === "torn") &&
                  "pointer-events-auto cursor-grab touch-none active:cursor-grabbing supports-[touch-action:pan-down]:touch-pan-down",
              )}
            >
              <Slices count={count} className={paperClassName}>
                {children}
              </Slices>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
