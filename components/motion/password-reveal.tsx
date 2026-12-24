"use client";

import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import {
  type ChangeEvent,
  type ComponentProps,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Tooltip } from "@/components/motion/tooltip";
import { EASE_OUT, SPRING_MOUSE, SPRING_PRESS } from "@/lib/ease";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMessages } from "@/lib/i18n";
import { useSound } from "@/lib/sound";
import { revealSound } from "@/lib/sounds/reveal";
import { tapSound } from "@/lib/sounds/tap";
import { cn } from "@/lib/utils";

export const passwordRevealMessages = {
  password: "Password",
  show: "Show password",
  hide: "Hide password",
};

export type PasswordRevealMessages = typeof passwordRevealMessages;

export interface PasswordRevealProps
  extends Omit<ComponentProps<"input">, "type" | "value" | "defaultValue" | "size"> {
  /** The password, for controlled use. */
  value?: string;
  /** The starting password when uncontrolled. Default: "" */
  defaultValue?: string;
  /** Called with the new text on every edit. */
  onValueChange?: (value: string) => void;
  /** Whether the password shows as plain text, for controlled use. */
  visible?: boolean;
  /** Whether it starts shown when uncontrolled. Default: false */
  defaultVisible?: boolean;
  /** Called with the next state when the eye button is pressed. */
  onVisibleChange?: (visible: boolean) => void;
  /** Browser autofill hint for the input. Default: "current-password" */
  autoComplete?: string;
  /** Classes for the input itself; `className` styles the outer wrapper. */
  inputClassName?: string;
  /** Override any built-in string, e.g. for translation. */
  labels?: Partial<PasswordRevealMessages>;
  /** Play a glassy reveal on show and a light tap on hide. Off by default; a `SoundProvider` can mute it app-wide. */
  sound?: boolean;
}

// The reveal walks left to right: each dot bursts and its letter drops in on
// a bouncy spring, the start times spread so the word lands within ~0.35s.
const REVEAL_STEP = 0.035;
const REVEAL_SPAN = 0.3;
// Hiding walks right to left and runs quicker, so masking never lags.
const HIDE_STEP = 0.018;
const HIDE_SPAN = 0.14;
// Letters land with a visible bounce: well under critical damping, so each
// one overshoots its line once and settles. Specific to this playful reveal.
const LETTER_SPRING = { type: "spring", stiffness: 520, damping: 13, mass: 0.6 } as const;
// Dots pop back in with the same character, a touch stiffer so masking
// still reads as quick.
const DOT_SPRING = { type: "spring", stiffness: 640, damping: 15, mass: 0.5 } as const;
const BURST = { duration: 0.2, ease: EASE_OUT } as const;
const QUICK = { duration: 0.12, ease: EASE_OUT } as const;
// The lids morph between open and shut on an underdamped spring, so the eye
// snaps open with a little overshoot instead of easing like a fade.
const LID_SPRING = { type: "spring", stiffness: 480, damping: 17, mass: 0.6 } as const;
const PUPIL_SPRING = { type: "spring", stiffness: 600, damping: 14, mass: 0.5 } as const;
// How far the pupil can look from center, in units of the 24-unit icon:
// wider than tall, so it stays inside the almond. It reaches the edge once
// the pointer is LOOK_REACH px away; closer in, it looks proportionally less.
const LOOK_X = 2.8;
const LOOK_Y = 1.6;
const LOOK_REACH = 160;
const FADE = { duration: 0.15, ease: EASE_OUT } as const;
const BULLET = "•";

// Eye lids as matching cubic curves, so `d` morphs point for point. Open is
// a full almond (about 14 of 24 units tall, so it reads as an eye at icon
// size); shut drops the upper lid onto the lower one as a closed-eye arc.
const LID_UPPER_OPEN = "M1.5 12C5 2.5 19 2.5 22.5 12";
const LID_LOWER_OPEN = "M1.5 12C5 21.5 19 21.5 22.5 12";
const LID_SHUT = "M1.5 12C5 17 19 17 22.5 12";
// Lashes fan down from the shut lid, left to right.
const LASHES = ["M6 15.3 4.6 17.8", "M12 16.8v2.8", "M18 15.3 19.4 17.8"];

/** One caret move in the field: where it sits, and a count of moves. */
interface CaretMove {
  /** How far along the text the caret sits, 0 at the start to 1 at the end. */
  ratio: number;
  /** Bumps on every move, so a move to the same spot still counts. */
  tick: number;
}

/** How far along the text the caret sits, 0 at the start to 1 at the end. */
function caretRatio(input: HTMLInputElement) {
  const length = input.value.length;
  return length ? (input.selectionEnd ?? length) / length : 0;
}

interface Run {
  /** Bumps on every toggle, so a new run remounts its characters. */
  id: number;
  /** True while showing letters, false while masking them. */
  reveal: boolean;
  /** The text the run animates; it ends early if the value changes. */
  text: string;
}

/**
 * A password input with a show and hide toggle. The eye morphs as it
 * switches: hiding drops the upper lid shut and fans out lashes, showing
 * springs it open and the pupil pops back and glances at the text.
 * Revealing bursts each masked dot and bounces its letter in, left to
 * right; hiding squashes the letters back into dots right to left, a little
 * faster. The animation
 * plays on a layer over the real input, so typing, the caret and selection
 * keep working; any edit ends it at once.
 */
export function PasswordReveal({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  visible: visibleProp,
  defaultVisible = false,
  onVisibleChange,
  autoComplete = "current-password",
  inputClassName,
  labels,
  sound = false,
  className,
  id: idProp,
  onChange,
  disabled,
  ...rest
}: PasswordRevealProps) {
  const t = useMessages("PasswordReveal", passwordRevealMessages, labels);
  const reduce = Boolean(useReducedMotion());
  const generatedId = useId();
  const id = idProp ?? generatedId;
  const [internalValue, setInternalValue] = useState(defaultValue);
  const value = valueProp ?? internalValue;
  const [internalVisible, setInternalVisible] = useState(defaultVisible);
  const visible = visibleProp ?? internalVisible;
  const playShow = useSound(revealSound, { enabled: sound });
  const playHide = useSound(tapSound, { enabled: sound });
  const inputRef = useRef<HTMLInputElement>(null);
  const [run, setRun] = useState<Run | null>(null);
  const lastVisible = useRef(visible);
  // The latest caret move, so the eye can glance at it. `tick` changes on
  // every move, even to the same spot, so each one draws the eye again.
  const [caret, setCaret] = useState<CaretMove | null>(null);
  const trackCaret = (input: HTMLInputElement) =>
    setCaret((prev) => ({ ratio: caretRatio(input), tick: (prev?.tick ?? 0) + 1 }));

  // Clicks and arrow keys move the caret without a select or change event;
  // selectionchange catches every move while the field has focus.
  useEffect(() => {
    const onSelectionChange = () => {
      const input = inputRef.current;
      if (input && document.activeElement === input) {
        setCaret((prev) => ({ ratio: caretRatio(input), tick: (prev?.tick ?? 0) + 1 }));
      }
    };
    document.addEventListener("selectionchange", onSelectionChange);
    return () => document.removeEventListener("selectionchange", onSelectionChange);
  }, []);

  // Start a run whenever `visible` flips, from a press or from a parent.
  // A layout effect, so the input's text hides behind the layer before paint.
  useLayoutEffect(() => {
    if (lastVisible.current === visible) return;
    lastVisible.current = visible;
    const input = inputRef.current;
    const chars = Array.from(value);
    // Only plain ASCII lines up glyph for glyph with the browser's mask, and
    // a scrolled input would put the layer out of step: those just swap.
    const fits =
      input !== null &&
      input.scrollWidth <= input.clientWidth &&
      chars.every((c) => c >= " " && c <= "~");
    if (reduce || chars.length === 0 || !fits) {
      setRun(null);
      return;
    }
    setRun((prev) => ({ id: (prev?.id ?? 0) + 1, reveal: visible, text: value }));
  }, [visible, value, reduce]);

  // An edit (or a parent changing the value) ends the run at once.
  const active = run !== null && run.text === value ? run : null;

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange?.(event);
    trackCaret(event.target);
    if (valueProp === undefined) setInternalValue(event.target.value);
    onValueChange?.(event.target.value);
  };

  const toggle = () => {
    const next = !visible;
    if (next) playShow();
    else playHide();
    if (visibleProp === undefined) setInternalVisible(next);
    onVisibleChange?.(next);
  };

  const ariaLabel =
    rest["aria-label"] ?? (rest["aria-labelledby"] ? undefined : t("password"));

  return (
    <div className={cn("relative w-full", className)}>
      <input
        {...rest}
        ref={inputRef}
        id={id}
        type={visible ? "text" : "password"}
        value={value}
        onChange={handleChange}
        onSelect={(event) => {
          rest.onSelect?.(event);
          trackCaret(event.currentTarget);
        }}
        disabled={disabled}
        autoComplete={autoComplete}
        aria-label={ariaLabel}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        className={cn(
          "h-9 w-full rounded-full border border-border bg-background pr-10 pl-3.5 font-mono text-sm",
          "caret-foreground placeholder:font-sans placeholder:text-muted-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "disabled:cursor-not-allowed disabled:opacity-50",
          active ? "text-transparent" : "text-foreground",
          inputClassName,
        )}
      />
      {active ? (
        <RunLayer key={active.id} run={active} onDone={() => setRun(null)} />
      ) : null}
      <div className="absolute inset-y-0 right-1 flex items-center">
        <Tooltip content={visible ? t("hide") : t("show")}>
          <motion.button
            type="button"
            aria-label={t("show")}
            aria-pressed={visible}
            aria-controls={id}
            disabled={disabled}
            onClick={toggle}
            whileTap={reduce ? undefined : { scale: 0.88 }}
            transition={SPRING_PRESS}
            className={cn(
              "flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors duration-200",
              "hover:bg-muted/60 hover:text-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              "disabled:pointer-events-none disabled:opacity-50",
            )}
          >
            <EyeIcon visible={visible} reduce={reduce} caret={caret} />
          </motion.button>
        </Tooltip>
      </div>
    </div>
  );
}

function EyeIcon({
  visible,
  reduce,
  caret,
}: {
  visible: boolean;
  reduce: boolean;
  /** The latest caret move in the field, or null before any. */
  caret: CaretMove | null;
}) {
  const instant = { duration: 0 };
  const lid = reduce ? instant : LID_SPRING;
  const hoverCapable = useHoverCapable();
  const svgRef = useRef<SVGSVGElement>(null);
  // Where the pupil wants to look, in icon units from center, and the
  // springs that carry it there, so it trails the pointer like an eye.
  const lookX = useMotionValue(0);
  const lookY = useMotionValue(0);
  const pupilX = useSpring(lookX, SPRING_MOUSE);
  const pupilY = useSpring(lookY, SPRING_MOUSE);
  const follow = visible && !reduce;

  // Mouse aware: while open, the pupil looks toward the pointer anywhere on
  // the page, further the farther away it is. Touch has no hover to follow,
  // so there the pupil rests centered.
  useEffect(() => {
    if (!follow || !hoverCapable) return;
    const onMove = (event: globalThis.PointerEvent) => {
      if (event.pointerType === "touch") return;
      const box = svgRef.current?.getBoundingClientRect();
      if (!box) return;
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 2);
      const distance = Math.hypot(dx, dy);
      if (distance < 1) {
        lookX.set(0);
        lookY.set(0);
        return;
      }
      const reach = Math.min(1, distance / LOOK_REACH);
      lookX.set((dx / distance) * LOOK_X * reach);
      lookY.set((dy / distance) * LOOK_Y * reach);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [follow, hoverCapable, lookX, lookY]);

  // Typing or moving the caret draws the eye to it, along the text to the
  // left: far left with the caret at the start, nearly centered at the end.
  useEffect(() => {
    if (!follow || !caret) return;
    lookX.set(-LOOK_X + (LOOK_X - 0.6) * caret.ratio);
    lookY.set(0);
  }, [caret, follow, lookX, lookY]);

  // Shut, or with motion reduced, the pupil rests centered.
  useEffect(() => {
    if (follow) return;
    lookX.set(0);
    lookY.set(0);
  }, [follow, lookX, lookY]);

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-[18px] overflow-visible"
    >
      {/* The upper lid falls onto the lower one, which sags a touch to meet it. */}
      <motion.path
        initial={false}
        animate={{ d: visible ? LID_UPPER_OPEN : LID_SHUT }}
        transition={lid}
      />
      <motion.path
        initial={false}
        animate={{ d: visible ? LID_LOWER_OPEN : LID_SHUT }}
        transition={lid}
      />
      {/* The pupil shrinks away as the lid closes and pops back with a bounce.
          The group carries where it looks; the circle carries the pop. */}
      <motion.g style={{ x: pupilX, y: pupilY }}>
        <motion.circle
          cx="12"
          cy="12"
          r="3.4"
          style={{ transformBox: "fill-box", originX: 0.5, originY: 0.5 }}
          initial={false}
          animate={
            reduce
              ? { scale: 1, opacity: visible ? 1 : 0 }
              : visible
                ? { scale: 1, opacity: 1 }
                : { scale: 0, opacity: 0 }
          }
          transition={
            reduce
              ? { scale: instant, opacity: FADE }
              : visible
                ? { scale: { ...PUPIL_SPRING, delay: 0.08 }, opacity: { ...QUICK, delay: 0.08 } }
                : { scale: QUICK, opacity: QUICK }
          }
        />
      </motion.g>
      {/* Lashes fan out one by one once the lid has shut, and tuck away
          first on the way open. */}
      {LASHES.map((d, index) => (
        <motion.path
          key={d}
          d={d}
          initial={false}
          animate={
            visible
              ? { pathLength: reduce ? 1 : 0, opacity: 0 }
              : { pathLength: 1, opacity: 1 }
          }
          transition={
            reduce
              ? { pathLength: instant, opacity: FADE }
              : visible
                ? { pathLength: QUICK, opacity: QUICK }
                : {
                    pathLength: { ...BURST, delay: 0.1 + index * 0.04 },
                    opacity: { ...QUICK, delay: 0.1 + index * 0.04 },
                  }
          }
        />
      ))}
    </svg>
  );
}

function RunLayer({ run, onDone }: { run: Run; onDone: () => void }) {
  const chars = Array.from(run.text);
  const count = chars.length;
  const step = run.reveal
    ? Math.min(REVEAL_STEP, REVEAL_SPAN / count)
    : Math.min(HIDE_STEP, HIDE_SPAN / count);
  // The character that finishes last ends the run.
  const lastIndex = run.reveal ? count - 1 : 0;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-px flex items-center overflow-hidden pr-10 pl-3.5 font-mono text-sm whitespace-pre text-foreground"
    >
      {chars.map((char, index) => {
        const delay = (run.reveal ? index : count - 1 - index) * step;
        return (
          // Characters never reorder within a run, so the index is stable.
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed-order glyph cells
          <span key={index} className="relative inline-block">
            {/* The letter drops in from above, small and soft, and bounces onto
                its line; hiding squashes it flat into the baseline. Blur
                and opacity run on short tweens so the spring's overshoot
                never pushes them past their ends. */}
            <motion.span
              className="inline-block origin-bottom"
              initial={
                run.reveal
                  ? { opacity: 0, y: -7, scale: 0.4, filter: "blur(3px)" }
                  : { opacity: 1, y: 0, scaleY: 1, filter: "blur(0px)" }
              }
              animate={
                run.reveal
                  ? { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }
                  : { opacity: 0, y: 2, scaleY: 0.2, filter: "blur(2px)" }
              }
              transition={
                run.reveal
                  ? {
                      default: { ...LETTER_SPRING, delay },
                      opacity: { ...QUICK, delay },
                      filter: { ...BURST, delay },
                    }
                  : { default: { ...QUICK, delay }, filter: { ...QUICK, delay } }
              }
              onAnimationComplete={run.reveal && index === lastIndex ? onDone : undefined}
            >
              {char}
            </motion.span>
            {/* The dot bursts outward as its letter lands, and pops back in on
                a spring when the letter squashes away. */}
            <motion.span
              className="absolute inset-0 flex items-center justify-center"
              initial={run.reveal ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0 }}
              animate={run.reveal ? { opacity: 0, scale: 2.2 } : { opacity: 1, scale: 1 }}
              transition={
                run.reveal
                  ? { default: { ...BURST, delay }, opacity: { ...BURST, delay } }
                  : { default: { ...DOT_SPRING, delay: delay + 0.04 }, opacity: { ...QUICK, delay: delay + 0.04 } }
              }
              onAnimationComplete={!run.reveal && index === lastIndex ? onDone : undefined}
            >
              {BULLET}
            </motion.span>
          </span>
        );
      })}
    </div>
  );
}
