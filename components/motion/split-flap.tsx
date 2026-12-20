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

  useEffect(() => {
    goal.current = target;
    if (running.current) return;
    if (shown.current === target) {
      options.current.onSettled();
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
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
    const play = (
      element: HTMLElement | null,
      keyframes: Keyframe[],
      duration: number,
      easing: string,
    ) => {
      if (!element || typeof element.animate !== "function") return Promise.resolve();
      const animation = element.animate(keyframes, { duration, easing, fill: "forwards" });
      animations.push(animation);
      return animation.finished.then(
        () => undefined,
        () => undefined,
      );
    };

    const flipOnce = async (from: string, to: string) => {
      const { flipDuration: seconds, reduceMotion: still } = options.current;
      if (still) {
        setText(staticTop, to);
        setText(staticBottom, to);
        return;
      }
      const half = seconds * 1000;
      setText(staticTop, to);
      setText(staticBottom, from);
      setText(fallText, from);
      setText(landText, to);
      setFlaps(true);
      await Promise.all([
        play(fallFlap.current, [{ transform: "rotateX(0deg)" }, { transform: "rotateX(-90deg)" }], half, FALL_EASING),
        play(fallShade.current, [{ opacity: 0 }, { opacity: 0.35 }], half, FALL_EASING),
      ]);
      if (cancelled) return;
      await Promise.all([
        play(landFlap.current, [{ transform: "rotateX(90deg)" }, { transform: "rotateX(0deg)" }], half, LAND_EASING),
        play(landShade.current, [{ opacity: 0.35 }, { opacity: 0 }], half, LAND_EASING),
      ]);
      if (cancelled) return;
      setText(staticBottom, to);
      setFlaps(false);
      for (const animation of animations.splice(0)) animation.cancel();
    };

    const run = async () => {
      const wait = options.current.reduceMotion ? 0 : options.current.startDelay * 1000;
      if (wait > 0) {
        await new Promise<void>((resolve) => {
          timer = setTimeout(resolve, wait);
        });
      }
      while (!cancelled && shown.current !== goal.current) {
        const { characters: drum, maxFlips: most } = options.current;
        const next = options.current.reduceMotion
          ? goal.current
          : nextCharacter(shown.current, goal.current, drum, Math.max(1, most));
        await flipOnce(shown.current, next);
        if (cancelled) return;
        shown.current = next;
        options.current.onFlip();
      }
      running.current = false;
      if (!cancelled) options.current.onSettled();
    };
    void run();

    return () => {
      cancelled = true;
      running.current = false;
      clearTimeout(timer);
      for (const animation of animations.splice(0)) animation.cancel();
      setFlaps(false);
      // Land on whatever face is half shown, so a restarted run begins clean.
      setText(staticTop, shown.current);
      setText(staticBottom, shown.current);
    };
  }, [target]);

  return (
    <span
      data-slot="split-flap-tile"
      className={cn(
        "relative inline-block h-[1.4em] w-[1em] shrink-0 rounded-[0.14em] bg-muted text-foreground [perspective:4em]",
        className,
      )}
    >
      <Half side="top" textRef={staticTop} initial={initial} />
      <Half side="bottom" textRef={staticBottom} initial={initial} />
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
