"use client";

import { useReducedMotion } from "motion/react";
import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { EASE_IN, EASE_OUT } from "@/lib/ease";
import { useSound } from "@/lib/sound";
import { tickSound } from "@/lib/sounds/tick";
import { cn } from "@/lib/utils";

/** The order of the flaps on every tile, like the drum of a real board. */
export const SPLIT_FLAP_CHARACTERS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:.,-/!?&'+";

export type SplitFlapAlign = "left" | "right" | "center";

export interface SplitFlapProps {
  /** Text the board shows. Letters are shown in upper case. */
  value: string;
  /** Number of tiles. Shorter text is padded with blanks and longer text is cut. Default: the length of `value`. */
  length?: number;
  /** Where the text sits when it is shorter than `length`. Default: "left". */
  align?: SplitFlapAlign;
  /** Text the tiles show on the first render, flipping to `value` once mounted. Default: `value`, so nothing flips on mount. */
  initialValue?: string;
  /** Flap order on every tile. A tile only flips forward through it, wrapping at the end. Default: `SPLIT_FLAP_CHARACTERS`. */
  characters?: string;
  /** Most flaps a tile turns per change; the rest of the drum is skipped. Default: 10. */
  maxFlips?: number;
  /** Seconds for one flap to fall. Default: 0.08. */
  flipDuration?: number;
  /** Seconds between neighbouring tiles starting. Default: 0.03. */
  stagger?: number;
  /** Seconds before the first tile starts, to cascade several rows. Default: 0. */
  delay?: number;
  /** Plays a soft click as flaps land. Default: false. */
  sound?: boolean;
  /** Called once every tile has settled on `value`. */
  onSettled?: () => void;
  /** Classes merged onto the root element. */
  className?: string;
  /** Classes merged onto every tile, for size, colour and radius. */
  tileClassName?: string;
}

// Shortest gap between two clicks, so a whole row landing at once reads as
// a rattle instead of one loud burst.
const SOUND_GAP_MS = 28;

function toEasing(curve: readonly number[]) {
  return `cubic-bezier(${curve.join(", ")})`;
}

const FALL_EASING = toEasing(EASE_IN);
const LAND_EASING = toEasing(EASE_OUT);
// The bottom half picks up the falling flap mid-swing, so it starts fast
// and keeps accelerating until it hits the stop. Specific to this hinge.
const SWING_EASING = "cubic-bezier(0.3, 0.3, 0.8, 0.6)";

// Flaps before the last one turn at this share of `flipDuration`, like a
// drum that is already spinning.
const SPIN_PACE = 0.7;
// The last flap's landing, bounce included, takes this many falls.
const LAND_STRETCH = 1.9;
// How far the last flap kicks back up off the stop, in degrees.
const BOUNCE_DEG = 14;
// Each flap's speed varies by up to this share either way, so a row never
// turns in lockstep.
const JITTER = 0.14;

/** A steady pseudo-random factor around 1 for a tile and flap number. */
function jitter(seed: number, step: number) {
  const noise = Math.sin(seed * 12.9898 + step * 78.233) * 43758.5453;
  return 1 + ((noise - Math.floor(noise)) * 2 - 1) * JITTER;
}

function layout(text: string, length: number, align: SplitFlapAlign) {
  const upper = text.toUpperCase().slice(0, length);
  const space = length - upper.length;
  const before = align === "right" ? space : align === "center" ? Math.floor(space / 2) : 0;
  return " ".repeat(before) + upper + " ".repeat(space - before);
}

/** Next flap on the way from `from` to `to`, skipping ahead so at most `maxFlips` remain. */
function nextCharacter(from: string, to: string, characters: string, maxFlips: number) {
  const size = characters.length;
  const target = characters.indexOf(to);
  if (target === -1) return to;
  const current = characters.indexOf(from);
  const distance = current === -1 ? size : (target - current + size) % size;
  if (distance > maxFlips) return characters[(target - maxFlips + 1 + size) % size];
  return characters[(current + 1) % size];
}

type TileOptions = {
  characters: string;
  maxFlips: number;
  flipDuration: number;
  startDelay: number;
  reduceMotion: boolean;
};

type TileProps = TileOptions & {
  /** The tile's position, so neighbours turn at slightly different speeds. */
  seed: number;
  initial: string;
  target: string;
  className?: string;
  onFlip: () => void;
  onSettled: () => void;
};

function Half({
  side,
  flap,
  shade,
  textRef,
  shadeRef,
  flapRef,
  initial,
}: {
  side: "top" | "bottom";
  flap?: boolean;
  shade?: boolean;
  textRef: RefObject<HTMLSpanElement | null>;
  shadeRef?: RefObject<HTMLSpanElement | null>;
  flapRef?: RefObject<HTMLSpanElement | null>;
  initial: string;
}) {
  const top = side === "top";
  return (
    <span
      ref={flapRef}
      className={cn(
        "absolute inset-x-0 h-1/2 overflow-hidden bg-inherit [backface-visibility:hidden]",
        top
          ? "top-0 origin-bottom rounded-t-[inherit]"
          : "bottom-0 origin-top rounded-b-[inherit]",
        flap && "invisible",
      )}
    >
      <span
        ref={textRef}
        className={cn(
          "absolute inset-x-0 flex h-[200%] items-center justify-center",
          top ? "top-0" : "bottom-0",
        )}
      >
        {initial}
      </span>
      {shade ? <span ref={shadeRef} className="absolute inset-0 bg-black opacity-0" /> : null}
    </span>
  );
}

/**
 * One tile. The four halves are written to directly and animated with the
 * Web Animations API, so a flip never re-renders React; a render only
 * happens when the target character changes.
 */
function Tile({
  seed,
  initial,
  target,
  className,
  onFlip,
  onSettled,
  characters,
  maxFlips,
  flipDuration,
  startDelay,
  reduceMotion,
}: TileProps) {
  const staticTop = useRef<HTMLSpanElement>(null);
  const staticBottom = useRef<HTMLSpanElement>(null);
  const fallFlap = useRef<HTMLSpanElement>(null);
  const fallText = useRef<HTMLSpanElement>(null);
  const fallShade = useRef<HTMLSpanElement>(null);
  const landFlap = useRef<HTMLSpanElement>(null);
  const landText = useRef<HTMLSpanElement>(null);
  const landShade = useRef<HTMLSpanElement>(null);
  const topShade = useRef<HTMLSpanElement>(null);
  const bottomShade = useRef<HTMLSpanElement>(null);

  // What the tile shows right now, and whether a run is in progress. Kept
  // outside React so a new target mid-run just redirects the running loop.
  const shown = useRef(initial);
  const goal = useRef(target);
  const running = useRef(false);
  const options = useRef<TileOptions & { onFlip: () => void; onSettled: () => void }>({
    characters,
    maxFlips,
    flipDuration,
    startDelay,
    reduceMotion,
    onFlip,
    onSettled,
  });
  useLayoutEffect(() => {
    options.current = {
      characters,
      maxFlips,
      flipDuration,
      startDelay,
      reduceMotion,
      onFlip,
      onSettled,
    };
  });

  // Ends a run in progress on unmount. A new target never cancels a run:
  // the loop reads `goal` before every flap, so it just steers toward it.
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  useEffect(() => {
    goal.current = target;
    if (running.current) return;
    if (shown.current === target) {
      options.current.onSettled();
      return;
    }

    let cancelled = false;
    const animations: Animation[] = [];
    running.current = true;

    const setText = (ref: RefObject<HTMLSpanElement | null>, text: string) => {
      if (ref.current) ref.current.textContent = text;
    };
    const setFlaps = (visible: boolean) => {
      for (const flap of [fallFlap.current, landFlap.current]) {
        if (flap) flap.style.visibility = visible ? "visible" : "hidden";
      }
    };
    const timers = new Set<ReturnType<typeof setTimeout>>();
    // Waits on a timer rather than `animation.finished`, which only settles
    // when the browser paints: in a background tab the run would stall
    // mid-flip, while a timer keeps the letters right and the board settles.
    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = setTimeout(() => {
          timers.delete(id);
          resolve();
        }, ms);
        timers.add(id);
      });
    const play = (element: HTMLElement | null, keyframes: Keyframe[], duration: number) => {
      if (element && typeof element.animate === "function") {
        animations.push(element.animate(keyframes, { duration, fill: "forwards" }));
      }
      return sleep(duration);
    };
    const clear = () => {
      for (const animation of animations.splice(0)) animation.cancel();
    };

    /**
     * One flap turning over. The top half falls toward the viewer, speeding
     * up, and the bottom half keeps that speed through the hinge, so the turn
     * reads as one motion. Its shadow falls across the old letter and lifts
     * off the new one. The last flap of a run turns slower and bounces once
     * off the stop; the ones before it are quicker, like a drum spinning up.
     */
    const flipOnce = async (from: string, to: string, last: boolean, step: number) => {
      const { flipDuration: seconds, reduceMotion: still } = options.current;
      if (still) {
        setText(staticTop, to);
        setText(staticBottom, to);
        return;
      }
      const pace = seconds * 1000 * jitter(seed, step);
      const fall = last ? pace : pace * SPIN_PACE;
      const land = last ? pace * LAND_STRETCH : pace * SPIN_PACE;
      setText(staticTop, to);
      setText(staticBottom, from);
      setText(fallText, from);
      setText(landText, to);
      setFlaps(true);
      await Promise.all([
        play(fallFlap.current, [
          { transform: "rotateX(0deg)", easing: FALL_EASING },
          { transform: "rotateX(-90deg)" },
        ], fall),
        play(fallShade.current, [{ opacity: 0, easing: FALL_EASING }, { opacity: 0.4 }], fall),
        play(topShade.current, [{ opacity: 0.3, easing: FALL_EASING }, { opacity: 0 }], fall),
        play(bottomShade.current, [{ opacity: 0, easing: FALL_EASING }, { opacity: 0.25 }], fall),
      ]);
      if (cancelled) return;
      await Promise.all([
        play(
          landFlap.current,
          last
            ? [
                { transform: "rotateX(90deg)", easing: SWING_EASING },
                { transform: "rotateX(0deg)", offset: 0.55, easing: LAND_EASING },
                { transform: `rotateX(${BOUNCE_DEG}deg)`, offset: 0.75, easing: FALL_EASING },
                { transform: "rotateX(0deg)" },
              ]
            : [{ transform: "rotateX(90deg)", easing: SWING_EASING }, { transform: "rotateX(0deg)" }],
          land,
        ),
        play(
          landShade.current,
          last
            ? [{ opacity: 0.4, easing: SWING_EASING }, { opacity: 0, offset: 0.55 }, { opacity: 0.08, offset: 0.75 }, { opacity: 0 }]
            : [{ opacity: 0.4, easing: SWING_EASING }, { opacity: 0 }],
          land,
        ),
      ]);
      if (cancelled) return;
      setText(staticBottom, to);
      setFlaps(false);
      clear();
    };

    const run = async () => {
      const wait = options.current.reduceMotion ? 0 : options.current.startDelay * 1000;
      if (wait > 0) await sleep(wait);
      let step = 0;
      while (!cancelled && shown.current !== goal.current) {
        const { characters: drum, maxFlips: most } = options.current;
        const next = options.current.reduceMotion
          ? goal.current
          : nextCharacter(shown.current, goal.current, drum, Math.max(1, most));
        await flipOnce(shown.current, next, next === goal.current, step++);
        if (cancelled) return;
        shown.current = next;
        options.current.onFlip();
      }
      running.current = false;
      stop.current = null;
      options.current.onSettled();
    };

    stop.current = () => {
      cancelled = true;
      running.current = false;
      for (const id of timers) clearTimeout(id);
      timers.clear();
      clear();
      setFlaps(false);
      // Land on the last whole letter, so a remount starts from a clean face.
      setText(staticTop, shown.current);
      setText(staticBottom, shown.current);
    };
    void run();
  }, [target, seed]);

  return (
    <span
      data-slot="split-flap-tile"
      className={cn(
        "relative inline-block h-[1.4em] w-[1em] shrink-0 rounded-[0.14em] bg-muted text-foreground [perspective:4em]",
        className,
      )}
    >
      <Half side="top" shade textRef={staticTop} shadeRef={topShade} initial={initial} />
      <Half side="bottom" shade textRef={staticBottom} shadeRef={bottomShade} initial={initial} />
      <Half
        side="top"
        flap
        shade
        flapRef={fallFlap}
        textRef={fallText}
        shadeRef={fallShade}
        initial={initial}
      />
      <Half
        side="bottom"
        flap
        shade
        flapRef={landFlap}
        textRef={landText}
        shadeRef={landShade}
        initial={initial}
      />
      {/* The gap between the two halves of the drum. */}
      <span className="pointer-events-none absolute inset-x-0 top-1/2 h-[0.04em] -translate-y-1/2 bg-background/70" />
    </span>
  );
}

/**
 * A split-flap display: each tile turns its flaps forward through the
 * alphabet until it reaches the next letter, one tile after another.
 */
export function SplitFlap({
  value,
  length,
  align = "left",
  initialValue,
  characters = SPLIT_FLAP_CHARACTERS,
  maxFlips = 10,
  flipDuration = 0.08,
  stagger = 0.03,
  delay = 0,
  sound = false,
  onSettled,
  className,
  tileClassName,
}: SplitFlapProps) {
  const reduceMotion = useReducedMotion() ?? false;
  const size = length ?? value.length;
  const text = layout(value, size, align);
  const start = layout(initialValue ?? value, size, align);

  const playTick = useSound(tickSound, { enabled: sound, volume: 0.5 });
  const lastTick = useRef(0);
  const onFlip = useCallback(() => {
    const now = performance.now();
    if (now - lastTick.current < SOUND_GAP_MS) return;
    lastTick.current = now;
    playTick();
  }, [playTick]);

  // Counts tiles still moving toward the current text, so `onSettled`
  // fires once per change, after the last tile lands.
  const settledRef = useRef(onSettled);
  useLayoutEffect(() => {
    settledRef.current = onSettled;
  });
  const pending = useRef(new Set<number>());
  const textRef = useRef(start);
  if (textRef.current !== text) {
    textRef.current = text;
    pending.current = new Set(Array.from({ length: size }, (_, index) => index));
  }
  const tileSettled = useCallback((index: number) => {
    const waiting = pending.current;
    if (!waiting.delete(index) || waiting.size > 0) return;
    settledRef.current?.();
  }, []);
  const settlers = useRef<Array<() => void>>([]);
  const settlerFor = (index: number) => {
    settlers.current[index] ??= () => tileSettled(index);
    return settlers.current[index];
  };

  return (
    <span
      data-slot="split-flap"
      className={cn("inline-flex gap-[0.1em] font-mono font-semibold leading-none", className)}
    >
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="inline-flex gap-[inherit]">
        {Array.from(text, (character, index) => (
          <Tile
            // biome-ignore lint/suspicious/noArrayIndexKey: tiles are fixed slots
            key={index}
            seed={index}
            initial={start[index] ?? " "}
            target={character}
            className={tileClassName}
            characters={characters}
            maxFlips={maxFlips}
            flipDuration={flipDuration}
            startDelay={delay + index * stagger}
            reduceMotion={reduceMotion}
            onFlip={onFlip}
            onSettled={settlerFor(index)}
          />
        ))}
      </span>
    </span>
  );
}
