"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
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
import { EASE_OUT, SPRING_SWAP } from "@/lib/ease";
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
  /** A short word stamped across the receipt once it is out, such as "Paid". Leave it out for no stamp. */
  stamp?: ReactNode;
  /** About how long printing takes, in seconds. Default: 2.2 */
  duration?: number;
  /** Plays a soft feed sound while printing, a thump for the stamp and a rip on tearing. Default: false */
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

export interface ReceiptBarcodeProps {
  /** Printed under the bars, which are drawn from it. Decorative, so it does not scan. */
  value: string;
  /** Classes merged onto the barcode. */
  className?: string;
}

type Phase = "idle" | "printing" | "ready" | "retracting" | "torn";

/** Feeding back in, in seconds. */
const RETRACT = 0.55;
/** Blank paper left showing while the printer is empty, in px. */
const TIP = 13;
/** The feed eases in and out once per this much paper, like a printer laying down lines. */
const LINE = 26;
/** How deep that rhythm goes, 0 to 1. */
const RHYTHM = 0.6;
/** Fade that replaces every move under reduced motion, in ms. */
const REDUCED = 200;
/** Seconds the button's own pull takes before it lets go. */
const AUTO_PULL = 0.46;
/** Seconds after printing that the stamp comes down, and that it takes to land. */
const STAMP_AT = 0.3;
const STAMP_FALL = 0.14;
/** An empty printer sits this far down its space, in percent of it, and rises as the paper comes out, so the whole stays centered. */
const REST_LOW = 35;
/** The body on its feet: a stiff spring that lets jolts and tugs show. */
const BODY_SPRING = 420;
const BODY_DAMPING = 17;
/** Viewer distance, in px. Close enough that the curl reads as depth. */
const DEPTH = 900;
/** How far each slice runs on under the next, in px. Covers the widest gap a sideways bend opens. */
const OVERLAP = 5;
const TEETH = 30;
const TOOTH = 4;
const BARS = 12;
const BAR_OFF = 0.2;
/** Lines on the paper roll, in px apart. They show it turning. */
const ROLL_LINE = 7;
const SCRAPS = 18;
/** How far the print head's light reaches down the paper, in px. */
const GLOW = 30;
const HEAD_FADE = "linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)";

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

const stampSound = defineSound({
  name: "Receipt stamp",
  duration: 0.16,
  vary: 0.04,
  room: 0.1,
  build: (v) => {
    v.tone({ freq: 170, to: 75, decay: 0.11, gain: 0.7 });
    v.noise({ freq: 700, to: 300, q: 0.8, decay: 0.04, gain: 0.4 });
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

/** Bars and the number under them, for the foot of a receipt. */
export function ReceiptBarcode({ value, className }: ReceiptBarcodeProps) {
  // One gradient rather than an element per bar, since the receipt is drawn once per slice.
  const stops: string[] = [];
  let at = 0;
  for (const [i, char] of Array.from(value.repeat(Math.ceil(26 / Math.max(1, value.length)))).slice(0, 26).entries()) {
    const code = char.charCodeAt(0) * 7 + i * 13;
    const bar = 1 + (code % 3);
    const gap = 1 + ((code >> 2) % 3);
    stops.push(`currentColor ${at}px ${at + bar}px`, `transparent ${at + bar}px ${at + bar + gap}px`);
    at += bar + gap;
  }
  return (
    <div className={cn("flex flex-col items-center gap-1", className)}>
      <div aria-hidden="true" className="h-9" style={{ width: at, background: `linear-gradient(90deg, ${stops.join(", ")})` }} />
      <span className="text-[10px] text-muted-foreground leading-4 tracking-[0.2em]">{value}</span>
    </div>
  );
}

const sheetClass = (className?: string) =>
  cn("flex flex-col gap-1.5 px-5 pt-8 pb-6 font-mono text-xs leading-5", className);

/** Lands when an ancestor `group/paper` gets `data-stamped`. Every slice holds a copy, and they all land together. */
function Stamp({ children }: { children: ReactNode }) {
  return (
    <span
      className={cn(
        "absolute top-[40%] left-1/2 -ml-12 w-28 -rotate-12 rounded-lg border-[3px] border-current p-[3px] text-center font-bold font-sans text-xl uppercase leading-none tracking-widest",
        "scale-[2.4] opacity-0 group-data-[stamped]/paper:scale-100 group-data-[stamped]/paper:opacity-80",
        "motion-safe:group-data-[stamped]/paper:transition-[scale,opacity] motion-reduce:scale-100",
      )}
      style={{ color: "#c43d2b", transitionDuration: `${STAMP_FALL * 1000}ms`, transitionTimingFunction: "ease-in" }}
    >
      <span className="block rounded-[4px] border border-current py-1.5 pl-[0.1em]">{children}</span>
    </span>
  );
}

/** The same receipt once per slice, each showing its own 12px. Memoized, so printing never re-renders it. */
const Slices = memo(function Slices({
  count,
  className,
  stamp,
  children,
}: {
  count: number;
  className?: string;
  stamp?: ReactNode;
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
        {stamp ? <Stamp>{stamp}</Stamp> : null}
      </div>
      {/* Shade at the slice's two edges, blended between them, so the bend looks round. */}
      <div className="absolute inset-0 opacity-0" style={{ background: `linear-gradient(#000, transparent ${SLICE}px)` }} />
      <div className="absolute inset-0 opacity-0" style={{ background: `linear-gradient(transparent, #000 ${SLICE}px)` }} />
    </div>
  ));
});

/** Shade for a tilt, lit from slightly below the viewer. */
const shade = (tilt: number) => Math.max(0.03, Math.min(0.5, 0.035 + 0.13 * tilt + 0.3 * (1 - Math.cos(tilt))));

/** A bit of paper knocked loose by the rip. */
interface Scrap {
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  spin: number;
  age: number;
}

/** A value on a spring, stepped by hand. */
interface Sprung {
  at: number;
  speed: number;
}

const settle = (value: Sprung, to: number, stiff: number, damp: number, delta: number) => {
  // Halved, so a slow frame cannot throw the spring off.
  for (let i = 0; i < 4; i++) {
    value.speed += (stiff * (to - value.at) - damp * value.speed) * (delta / 4);
    value.at += value.speed * (delta / 4);
  }
  return Math.abs(to - value.at) > 0.02 || Math.abs(value.speed) > 0.05;
};

/**
 * A small printer with a receipt that behaves like paper. It feeds out and
 * hangs from the slot, curls at the end and sways. Pull it and it goes taut,
 * tugs the printer, rips from one side to the other, and flutters down when
 * you let go. Its space is always reserved, so nothing around it moves.
 */
export function ReceiptPrinter({
  printed,
  onPrint,
  onTear,
  onPrinted,
  children,
  stamp,
  duration = 2.2,
  sound = false,
  labels,
  className,
  paperClassName,
}: ReceiptPrinterProps) {
  const t = useMessages("ReceiptPrinter", receiptPrinterMessages, labels);
  const reduce = useReducedMotion() ?? false;
  const still = useHydratedReducedMotion();
  const playFeed = useSound(feedSound, { enabled: sound, volume: 0.5 });
  const playRip = useSound(ripSound, { enabled: sound });
  const playStamp = useSound(stampSound, { enabled: sound });

  const [phase, setPhase] = useState<Phase>(printed ? "ready" : "idle");
  const phaseRef = useRef(phase);
  const go = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);
  const [stamped, setStamped] = useState(printed);
  const [count, setCount] = useState(0);
  const [startsLow] = useState(!printed);
  const bends = count > 0 && !still;

  const groupRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const clipRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const scrapsRef = useRef<HTMLDivElement>(null);
  const barsRef = useRef<HTMLDivElement>(null);
  const rollRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  const paper = useRef<PaperStrip | null>(null);
  const body = useRef({ y: { at: 0, speed: 0 }, lean: { at: 0, speed: 0 }, low: { at: printed ? 0 : 1, speed: 0 } });
  const scraps = useRef<Scrap[]>([]);
  const frame = useRef(0);
  const last = useRef(0);
  const clock = useRef(0);
  const from = useRef(0);
  const heard = useRef(0);
  /** 0 waiting, 1 coming down, 2 landed. */
  const stamping = useRef(printed ? 2 : 0);
  const auto = useRef<number | null>(null);
  /** Asked to print while the last receipt was still falling. */
  const again = useRef(false);

  const live = useRef({ onTear, onPrinted, duration, hasStamp: Boolean(stamp) });
  useLayoutEffect(() => {
    live.current = { onTear, onPrinted, duration, hasStamp: Boolean(stamp) };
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

    const { y, lean, low } = body.current;
    if (groupRef.current) {
      groupRef.current.style.translate = `0 ${low.at * REST_LOW}%`;
      groupRef.current.style.transform = `translateY(${y.at}px) rotate(${lean.at}deg)`;
    }
    if (rollRef.current) rollRef.current.style.transform = `translateY(${held ? p.out % ROLL_LINE : 0}px)`;
    const done = held ? (p.out - TIP) / (p.length - TIP) : 0;
    const bars = barsRef.current;
    for (let i = 0; bars && i < BARS; i++) {
      const lit = Math.max(0, Math.min(1, done * BARS - i));
      (bars.children[i] as HTMLElement).style.opacity = String(BAR_OFF + (1 - BAR_OFF) * lit);
    }
    // The print head heats the whole line at once: brightest as the paper moves, dimmer as it rests.
    const heat = 0.5 - 0.5 * Math.sin((p.out / LINE) * Math.PI * 2);
    if (headRef.current) headRef.current.style.opacity = String(0.45 + 0.55 * heat);
    if (glowRef.current) {
      glowRef.current.style.opacity = String(0.35 + 0.65 * heat);
      // Never longer than the paper it falls on.
      glowRef.current.style.transform = `scaleY(${Math.min(1, Math.max(0, p.out - TOOTH) / GLOW)})`;
    }

    const bits = scrapsRef.current;
    for (let i = 0; bits && i < SCRAPS; i++) {
      const bit = bits.children[i] as HTMLElement;
      const scrap = scraps.current[i];
      bit.style.opacity = scrap ? String(Math.max(0, Math.min(1, (0.75 - scrap.age) * 4))) : "0";
      if (scrap) {
        bit.style.transform = `translate(${scrap.x}px, ${scrap.y}px) rotate(${scrap.turn}rad) rotateX(${scrap.turn * 1.7}rad)`;
      }
    }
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
    clock.current = 0;
    heard.current = Math.floor((paper.current?.out ?? 0) / LINE);
    stamping.current = 0;
    setStamped(false);
    auto.current = null;
    go("printing");
    wake();
  }, [go, wake]);

  /** Back to an empty printer, with a fresh end of paper on its way out. */
  const empty = () => {
    const old = paper.current;
    if (old) paper.current = new PaperStrip(old.count, old.width);
    setStamped(false);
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
      const { y, lean, low } = body.current;

      if (phaseRef.current === "printing") {
        busy = true;
        // Mean speed of the rhythm below is this times sqrt(1 - RHYTHM²), and the soft start and stop cost a bit more.
        const pace = (p.length / Math.max(0.2, live.current.duration) / Math.sqrt(1 - RHYTHM * RHYTHM)) * 1.15;
        const ease = Math.min(1, 0.25 + clock.current * 5, 0.1 + (p.length - p.out) / 26);
        const speed = pace * ease * (1 - RHYTHM * Math.sin((p.out / LINE) * Math.PI * 2));
        p.out = Math.min(p.length, p.out + speed * delta);
        const line = Math.floor(p.out / LINE);
        if (line > heard.current) {
          heard.current = line;
          playFeed();
          // Each line nudges the sheet and the printer, which is what keeps both alive.
          p.puff(p.count - 1 - Math.floor(p.out / SLICE / 2), line % 2 ? 0.5 : -0.35);
          y.speed += 26;
          lean.speed += line % 2 ? 5 : -5;
        }
        if (p.length - p.out < 0.3) {
          p.out = p.length;
          clock.current = 0;
          go("ready");
          live.current.onPrinted?.();
        }
      } else if (phaseRef.current === "retracting") {
        busy = true;
        const k = Math.min(1, clock.current / RETRACT);
        p.out = TIP + (from.current - TIP) * (1 - k * k * (3 - 2 * k));
        if (k === 1) {
          stamping.current = 0;
          setStamped(false);
          go("idle");
        }
      } else if (phaseRef.current === "idle" && p.out < TIP) {
        busy = true;
        p.out = Math.min(TIP, p.out + 70 * delta);
      } else if (phaseRef.current === "ready" && live.current.hasStamp && stamping.current < 2) {
        busy = true;
        if (stamping.current === 0 && clock.current > STAMP_AT) {
          stamping.current = 1;
          setStamped(true);
        } else if (stamping.current === 1 && clock.current > STAMP_AT + STAMP_FALL) {
          stamping.current = 2;
          playStamp();
          // The blow bends the paper back and knocks the printer down.
          p.puff(Math.floor(p.count * 0.46), -5);
          y.speed += 110;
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

      // A held sheet drags the printer after the hand, until it rips and the printer springs back.
      const tug = p.mode === "held" ? p.pulling : null;
      const tugY = tug ? Math.max(-3, Math.min(7, tug.dy * 0.07)) : 0;
      const tugLean = tug ? Math.max(-2.2, Math.min(2.2, tug.dx * -0.035)) : 0;
      const showing = (p.out - TIP) / (p.length - TIP);
      const phaseNow = phaseRef.current;
      const lowTo = phaseNow === "idle" ? 1 : phaseNow === "printing" || phaseNow === "retracting" ? 1 - showing : 0;
      const springs = [
        settle(y, tugY, BODY_SPRING, BODY_DAMPING, delta),
        settle(lean, tugLean, BODY_SPRING, BODY_DAMPING, delta),
      ];
      settle(low, lowTo, 90, 19, delta);
      const rising = Math.abs(low.at - lowTo) > 0.0005;

      scraps.current = scraps.current.filter((scrap) => scrap.age < 0.75);
      for (const scrap of scraps.current) {
        scrap.age += delta;
        scrap.vy += 620 * delta;
        scrap.vx *= 1 - 1.6 * delta;
        scrap.x += scrap.vx * delta;
        scrap.y += scrap.vy * delta;
        scrap.turn += scrap.spin * delta;
      }

      if (p.mode === "falling" && p.opacity <= 0) {
        busy = true;
        empty();
      }
      draw();
      if (busy || moving || rising || scraps.current.length > 0 || springs.some(Boolean)) {
        frame.current = requestAnimationFrame(() => start.current());
      }
    };
  });

  /** Plays the rip as it crosses the paper, throws bits off it, and notices when it is through. */
  const rippedFrom = (before: number) => {
    const p = paper.current;
    if (!p || p.ripped === before) return;
    const steps = Math.floor(p.ripped * 7) - Math.floor(before * 7);
    if (steps > 0 || p.ripped === 1) {
      playRip({ volume: p.ripped === 1 ? 1 : 0.55, pitch: 0.9 + p.ripped * 0.25 });
      // Random only here, in an event, so it never reaches a render.
      for (let i = 0; i < steps * 2 + (p.ripped === 1 ? 4 : 0) && scraps.current.length < SCRAPS; i++) {
        const along = before + (p.ripped - before) * Math.random();
        scraps.current.push({
          x: p.ripSide * (p.width / 2 - along * p.width),
          y: 2,
          vx: (Math.random() - 0.5) * 190,
          vy: -30 - Math.random() * 110,
          turn: Math.random() * 6,
          spin: (Math.random() - 0.5) * 22,
          age: Math.random() * 0.15,
        });
      }
      body.current.y.speed -= 24;
    }
    if (p.mode === "loose" && phaseRef.current === "ready") {
      // The last fibre goes and the printer recoils.
      body.current.y.speed -= 150;
      body.current.lean.speed += p.ripSide * 40;
      go("torn");
    }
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
      strip.rest(phaseRef.current === "ready" || phaseRef.current === "printing" ? strip.length : TIP);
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
      setStamped(printed);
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
  const printing = phase === "printing";
  const out = ready || printing;
  const status = printing ? t("printing") : ready ? t("printed") : t("idle");
  const canPrint = onPrint !== undefined && !printed && (phase === "idle" || phase === "torn");
  const active = canPrint || ready;
  const action = canPrint ? t("print") : t("tear");
  const swap = {
    initial: { opacity: 0, y: reduce ? 0 : 12 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: reduce ? 0 : -12 },
    transition: reduce ? { duration: 0.15 } : SPRING_SWAP,
  };

  return (
    <div className={cn("w-76 max-w-full", className)}>
      <div
        ref={groupRef}
        className="relative flex origin-top flex-col items-center motion-reduce:translate-none!"
        style={{ translate: startsLow ? `0 ${REST_LOW}%` : "0 0" }}
      >
        {/* The paper roll, behind the body. Its lines pass by as it turns. */}
        <div aria-hidden="true" className="relative -mb-2.5 flex h-8 w-[66%] items-stretch">
          <div className="my-0.5 w-2 rounded-l-md border border-border bg-muted" />
          <div className="relative flex-1 overflow-hidden bg-[#f4f4f0]">
            <div
              ref={rollRef}
              className="absolute inset-x-0 -top-2 -bottom-2"
              style={{ background: `repeating-linear-gradient(#0000 0 ${ROLL_LINE - 1}px, #0000001f ${ROLL_LINE - 1}px ${ROLL_LINE}px)` }}
            />
            <div className="absolute inset-0 bg-linear-to-b from-black/35 via-45% via-transparent to-black/45" />
          </div>
          <div className="my-0.5 w-2 rounded-r-md border border-border bg-muted" />
        </div>

        <div className="relative w-full rounded-[26px] border border-border bg-linear-to-b from-card to-[color-mix(in_oklab,var(--muted)_92%,black)] p-3 shadow-[inset_0_1px_0_rgb(255_255_255/0.14)]">
          <div className="flex items-center gap-2.5">
            {/* A small lit screen, dark in both themes. */}
            <div className="relative flex h-10 min-w-0 flex-1 items-center justify-between gap-2 overflow-hidden rounded-[14px] bg-[#0c0f0d] px-3 font-medium font-mono text-[11px] text-success uppercase tracking-wider ring-1 ring-black/50 ring-inset">
              <span role="status" className="sr-only">
                {status}
              </span>
              <span aria-hidden="true" className="relative flex min-w-0 items-center">
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.span key={status} {...swap} className="block truncate">
                    {status}
                  </motion.span>
                </AnimatePresence>
              </span>
              <span aria-hidden="true" className="relative flex h-4 items-center">
                <AnimatePresence initial={false} mode="popLayout">
                  {ready ? (
                    <motion.svg key="done" {...swap} viewBox="0 0 16 16" fill="none" className="size-4">
                      <motion.path
                        d="M3 8.5l3.4 3.4L13 4.8"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ pathLength: reduce ? 1 : 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.28, delay: 0.08, ease: EASE_OUT }}
                      />
                    </motion.svg>
                  ) : (
                    <motion.span key="bars" {...swap} className="block">
                      <span ref={barsRef} className="flex h-3.5 items-stretch gap-[2px]">
                        {Array.from({ length: BARS }, (_, i) => (
                          // biome-ignore lint/suspicious/noArrayIndexKey: a bar is its position
                          <span key={i} className="w-[3px] rounded-full bg-success" style={{ opacity: BAR_OFF }} />
                        ))}
                      </span>
                    </motion.span>
                  )}
                </AnimatePresence>
              </span>
            </div>
            {/* One key for both jobs, and aria-disabled, not disabled, so keyboard focus stays put. */}
            <button
              type="button"
              aria-disabled={!active}
              aria-label={action}
              onClick={canPrint ? onPrint : tear}
              className={cn(
                "relative -top-px h-9 min-w-22 overflow-visible rounded-full bg-primary px-4 font-medium text-primary-foreground text-xs outline-none",
                "shadow-[0_3px_0_0_color-mix(in_oklab,var(--primary)_55%,var(--muted))] transition-[translate,box-shadow,opacity] duration-100",
                "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-card",
                active
                  ? "active:translate-y-[3px] active:shadow-[0_0_0_0_transparent]"
                  : "translate-y-[2px] cursor-default opacity-45 shadow-[0_1px_0_0_color-mix(in_oklab,var(--primary)_55%,var(--muted))]",
              )}
            >
              <span aria-hidden="true" className="relative flex justify-center">
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.span key={action} {...swap} className="block whitespace-nowrap">
                    {action}
                  </motion.span>
                </AnimatePresence>
              </span>
            </button>
          </div>

          <div aria-hidden="true" className="relative mt-3.5 h-2.5 overflow-hidden rounded-full bg-black ring-1 ring-border">
            {/* The lit edge inside the slot, just above the paper. */}
            <div className={cn("absolute inset-x-4 top-0 h-1/2 transition-opacity duration-300", printing && !still ? "opacity-100" : "opacity-0")}>
              <div
                ref={headRef}
                className="h-full"
                style={{ background: "linear-gradient(transparent, color-mix(in oklab, var(--success) 75%, transparent))", maskImage: HEAD_FADE }}
              />
            </div>
          </div>
        </div>

        <div
          data-stamped={stamped ? "" : undefined}
          className="group/paper relative z-10 -mt-[18px] w-[calc(100%-3.5rem)]"
          style={count ? { height: count * SLICE - TAIL } : undefined}
        >
          {/* The receipt itself: read by screen readers, measured for the slices, and shown flat under reduced motion. */}
          <figure
            ref={sheetRef}
            aria-label={t("receipt")}
            className={cn(
              sheetClass(paperClassName),
              "pointer-events-none relative transition-[opacity,visibility]",
              !out && "invisible",
              (bends || !out) && "opacity-0",
            )}
            style={{ ...PAPER_INK, marginTop: -TAIL, clipPath: CUT_BOTTOM, transitionDuration: still ? `${REDUCED}ms` : "0ms" }}
          >
            {children}
            {stamp ? <Stamp>{stamp}</Stamp> : null}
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
                <Slices count={count} className={paperClassName} stamp={stamp}>
                  {children}
                </Slices>
              </div>
              {/* A hot line where the paper leaves the slot, and its light fading down the fresh print. */}
              <div className={cn("absolute inset-x-0 top-0 transition-opacity duration-300", printing ? "opacity-100" : "opacity-0")}>
                <div
                  ref={glowRef}
                  className="origin-top"
                  style={{
                    height: GLOW,
                    background:
                      "linear-gradient(color-mix(in oklab, var(--success) 42%, transparent), color-mix(in oklab, var(--success) 14%, transparent) 35%, transparent)",
                  }}
                />
                <div
                  className="absolute inset-x-0 top-0 h-[1.5px]"
                  style={{ background: "color-mix(in oklab, var(--success) 70%, white)", maskImage: HEAD_FADE }}
                />
              </div>
              <div ref={scrapsRef} className="absolute top-0 left-1/2">
                {Array.from({ length: SCRAPS }, (_, i) => (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: a scrap is its position
                    key={i}
                    className="absolute bg-[#f6f6f2] opacity-0 ring-[0.5px] ring-black/15"
                    style={{ width: 3 + (i % 4) * 1.5, height: 2.5 + (i % 3) * 1.5 }}
                  />
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
