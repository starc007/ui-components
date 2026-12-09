"use client";

import { motion, type Transition, useReducedMotion } from "motion/react";
import {
  type ChangeEvent,
  type ComponentProps,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Tooltip } from "@/components/motion/tooltip";
import { EASE_OUT, SPRING_PRESS } from "@/lib/ease";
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

// The reveal walks left to right: each character crossfades from a dot to
// its letter, the start times spread so the whole word lands within ~0.4s.
const REVEAL_CHAR = 0.18;
const REVEAL_STEP = 0.03;
const REVEAL_SPAN = 0.22;
// Hiding walks right to left and runs quicker, so masking never lags.
const HIDE_CHAR = 0.12;
const HIDE_STEP = 0.016;
const HIDE_SPAN = 0.12;
// The eye blinks shut and open again; the slash draws in as the lid falls.
const BLINK: Transition = { duration: 0.26, ease: EASE_OUT, times: [0, 0.4, 1] };
const SLASH = { duration: 0.2, ease: EASE_OUT } as const;
const FADE = { duration: 0.15, ease: EASE_OUT } as const;
const BULLET = "•";

interface Run {
  /** Bumps on every toggle, so a new run remounts its characters. */
  id: number;
  /** True while showing letters, false while masking them. */
  reveal: boolean;
  /** The text the run animates; it ends early if the value changes. */
  text: string;
}

const EYE_BLINK = {
  open: { scaleY: [1, 0.1, 1] },
  shut: { scaleY: [1, 0.1, 1] },
};

/**
 * A password input with a show and hide toggle. The eye blinks as it
 * switches: hiding draws a slash across it, showing pulls the slash away.
 * Revealing turns the masked dots into letters one by one left to right,
 * and hiding turns them back right to left, a little faster. The animation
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
            whileTap={reduce ? undefined : { scale: 0.95 }}
            transition={SPRING_PRESS}
            className={cn(
              "flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors duration-200",
              "hover:bg-muted/60 hover:text-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              "disabled:pointer-events-none disabled:opacity-50",
            )}
          >
            <EyeIcon visible={visible} reduce={reduce} />
          </motion.button>
        </Tooltip>
      </div>
    </div>
  );
}

function EyeIcon({ visible, reduce }: { visible: boolean; reduce: boolean }) {
  const instant = { duration: 0 };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-4 overflow-visible"
    >
      {/* The lid and pupil squash shut together, about the eye's centre. */}
      <motion.g
        style={{ transformBox: "fill-box", originX: 0.5, originY: 0.5 }}
        variants={reduce ? undefined : EYE_BLINK}
        initial={false}
        animate={visible ? "open" : "shut"}
        transition={BLINK}
      >
        <path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0" />
        <circle cx="12" cy="12" r="3" />
      </motion.g>
      <motion.path
        d="m3 3 18 18"
        initial={false}
        animate={visible ? { pathLength: 0, opacity: 0 } : { pathLength: 1, opacity: 1 }}
        transition={
          reduce
            ? { pathLength: instant, opacity: FADE }
            : {
                pathLength: { ...SLASH, delay: visible ? 0 : 0.06 },
                opacity: { ...FADE, delay: visible ? 0.08 : 0 },
              }
        }
      />
    </svg>
  );
}

function RunLayer({ run, onDone }: { run: Run; onDone: () => void }) {
  const chars = Array.from(run.text);
  const count = chars.length;
  const step = run.reveal
    ? Math.min(REVEAL_STEP, REVEAL_SPAN / count)
    : Math.min(HIDE_STEP, HIDE_SPAN / count);
  const duration = run.reveal ? REVEAL_CHAR : HIDE_CHAR;
  // The character that finishes last ends the run.
  const lastIndex = run.reveal ? count - 1 : 0;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-px flex items-center overflow-hidden pr-10 pl-3.5 font-mono text-sm whitespace-pre text-foreground"
    >
      {chars.map((char, index) => {
        const order = run.reveal ? index : count - 1 - index;
        const transition = { duration, ease: EASE_OUT, delay: order * step };
        return (
          // Characters never reorder within a run, so the index is stable.
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed-order glyph cells
          <span key={index} className="relative inline-block">
            <motion.span
              className="inline-block"
              initial={run.reveal ? { opacity: 0, y: 3 } : { opacity: 1, y: 0 }}
              animate={run.reveal ? { opacity: 1, y: 0 } : { opacity: 0, y: 3 }}
              transition={transition}
              onAnimationComplete={index === lastIndex ? onDone : undefined}
            >
              {char}
            </motion.span>
            <motion.span
              className="absolute inset-0 flex items-center justify-center"
              initial={run.reveal ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.4 }}
              animate={run.reveal ? { opacity: 0, scale: 0.4 } : { opacity: 1, scale: 1 }}
              transition={transition}
            >
              {BULLET}
            </motion.span>
          </span>
        );
      })}
    </div>
  );
}
