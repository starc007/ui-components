"use client";

import { motion, type Transition, useReducedMotion } from "motion/react";
import { type ComponentProps, type ReactNode, useState } from "react";
import { EASE_OUT, SPRING_PRESS } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { useSound } from "@/lib/sound";
import { checkSound } from "@/lib/sounds/check";
import { tapSound } from "@/lib/sounds/tap";
import { cn } from "@/lib/utils";

/** English defaults. Override per instance with `labels`, or app-wide with `LocaleProvider`. */
export const taskCheckMessages = {
  /** Accessible name used only when the row has no task text. */
  task: "Task",
};

export type TaskCheckMessages = typeof taskCheckMessages;

export interface TaskCheckProps
  extends Omit<
    ComponentProps<"input">,
    "type" | "checked" | "defaultChecked" | "children" | "className" | "size"
  > {
  /** Whether the task is done, for controlled use. */
  checked?: boolean;
  /** Whether the task starts done when uncontrolled. Default: false */
  defaultChecked?: boolean;
  /** Called with the next state when the task is checked or unchecked. */
  onCheckedChange?: (checked: boolean) => void;
  /** The task text. It is the checkbox's label and is truncated to one line. */
  children?: ReactNode;
  /** Classes merged onto the root label element. */
  className?: string;
  /** Override any built-in string, e.g. for translation. */
  labels?: Partial<TaskCheckMessages>;
  /** Play a check on done and a light tap on undo. Off by default; a `SoundProvider` can mute it app-wide. */
  sound?: boolean;
}

const CHECK_PATH = "M6 12.5l4 4L18 8";
const INSTANT = { duration: 0 } as const;

// The strike is a pen stroke: it draws in wavy, then morphs straight. Both
// paths share their commands, so `d` morphs point for point. Drawn in a
// 100 by 6 box stretched over the text.
const STRIKE_WAVY = "M0 3C8 0.6 17 5.4 25 3S42 0.6 50 3S67 5.4 75 3S92 0.6 100 3";
const STRIKE_FLAT = "M0 3C8 3 17 3 25 3S42 3 50 3S67 3 75 3S92 3 100 3";

// Checking runs as one beat: the fill pops in from the center, the mark
// springs in as it draws, a ring ripples out, then the pen strikes across
// the text. Unchecking mirrors it faster: the strike retracts first, then
// the mark and fill shrink away.
// The fill and mark land with a visible bounce, well under critical damping;
// specific to this celebratory check.
const FILL_SPRING = { type: "spring", stiffness: 520, damping: 14, mass: 0.6 } as const;
const MARK_SPRING = { type: "spring", stiffness: 600, damping: 13, mass: 0.5, delay: 0.06 } as const;
const FILL_OUT = { duration: 0.14, ease: EASE_OUT, delay: 0.08 } as const;
const MARK_IN = { duration: 0.22, ease: EASE_OUT, delay: 0.06 } as const;
const MARK_OUT = { duration: 0.12, ease: EASE_OUT, delay: 0.04 } as const;
const RIPPLE: Transition = { duration: 0.45, ease: EASE_OUT };
const STRIKE_IN = { duration: 0.3, ease: EASE_OUT, delay: 0.16 } as const;
const STRIKE_OUT = { duration: 0.16, ease: EASE_OUT } as const;
// Once drawn, the wavy stroke settles straight on a soft, springy morph.
const STRAIGHTEN = { type: "spring", stiffness: 260, damping: 11, mass: 0.6, delay: 0.42 } as const;
// The text gives a small nudge as the strike passes through it.
const NUDGE: Transition = { duration: 0.36, ease: EASE_OUT, times: [0, 0.4, 1], delay: 0.2 };
// The text dims as the strike lands, and brightens at once on undo.
const DIM_DELAY_MS = 160;

/**
 * A to-do row. Checking fills the round box with the primary color, draws
 * the check mark in, then strikes a line through the task text from left to
 * right as the text dims. Unchecking retracts the line right to left and
 * clears the box, faster. Built on a native checkbox labelled by the text.
 */
export function TaskCheck({
  checked: checkedProp,
  defaultChecked = false,
  onCheckedChange,
  children,
  className,
  labels,
  sound = false,
  disabled,
  onChange,
  ...rest
}: TaskCheckProps) {
  const t = useMessages("TaskCheck", taskCheckMessages, labels);
  const reduce = Boolean(useReducedMotion());
  const [internal, setInternal] = useState(defaultChecked);
  const checked = checkedProp ?? internal;
  const playCheck = useSound(checkSound, { enabled: sound });
  const playUncheck = useSound(tapSound, { enabled: sound });
  const hasText = children !== undefined && children !== null && children !== "";
  // Counts checks, so each one remounts the ripple and plays it again.
  const [ripples, setRipples] = useState(0);

  return (
    <motion.label
      initial="rest"
      animate="rest"
      whileTap={reduce || disabled ? undefined : "press"}
      className={cn(
        "inline-flex max-w-full min-w-0 cursor-pointer items-center gap-3 text-sm select-none",
        "has-[input:disabled]:cursor-not-allowed has-[input:disabled]:opacity-60",
        className,
      )}
    >
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        aria-label={hasText ? undefined : t("task")}
        onChange={(event) => {
          onChange?.(event);
          if (event.defaultPrevented) return;
          const next = event.target.checked;
          if (next) {
            playCheck();
            setRipples((count) => count + 1);
          } else playUncheck();
          if (checkedProp === undefined) setInternal(next);
          onCheckedChange?.(next);
        }}
        {...rest}
      />
      {/* Press feedback, driven by the label so a tap on the text presses the box too. */}
      <motion.span
        aria-hidden="true"
        variants={{ rest: { scale: 1 }, press: { scale: 0.9 } }}
        transition={SPRING_PRESS}
        className={cn(
          "relative inline-flex size-5 shrink-0 rounded-full",
          "peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background",
        )}
      >
        <span
          className={cn(
            "relative inline-flex size-5 items-center justify-center rounded-full border-2 transition-colors duration-200",
            checked ? "border-primary" : "border-muted-foreground/50",
          )}
        >
          {/* A ring ripples out from the circle on each check. */}
          {ripples > 0 && !reduce ? (
            <motion.span
              key={ripples}
              aria-hidden="true"
              className="pointer-events-none absolute -inset-0.5 rounded-full border-2 border-primary"
              initial={{ scale: 1, opacity: 0.5 }}
              animate={{ scale: 2, opacity: 0 }}
              transition={RIPPLE}
            />
          ) : null}
          {/* The fill pops in from the center with a bounce, a touch past the
              ring, and shrinks away on undo. */}
          <motion.span
            className="absolute -inset-0.5 rounded-full bg-primary"
            initial={false}
            animate={
              reduce
                ? { opacity: checked ? 1 : 0, scale: 1 }
                : { opacity: checked ? 1 : 0, scale: checked ? 1 : 0 }
            }
            transition={
              reduce
                ? { duration: 0.2, ease: EASE_OUT }
                : checked
                  ? { scale: FILL_SPRING, opacity: { duration: 0.08 } }
                  : { scale: FILL_OUT, opacity: FILL_OUT }
            }
          />
          <motion.svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="relative size-3.5 text-primary-foreground"
            initial={false}
            animate={{ scale: reduce || checked ? 1 : 0.4 }}
            transition={checked && !reduce ? MARK_SPRING : MARK_OUT}
          >
            <motion.path
              d={CHECK_PATH}
              initial={false}
              animate={
                reduce
                  ? { pathLength: 1, opacity: checked ? 1 : 0 }
                  : { pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }
              }
              transition={checked ? MARK_IN : MARK_OUT}
            />
          </motion.svg>
        </span>
      </motion.span>
      <motion.span
        initial={false}
        animate={{ x: checked && !reduce ? [0, 2, 0] : 0 }}
        transition={checked && !reduce ? NUDGE : INSTANT}
        className={cn(
          "relative min-w-0 truncate leading-5 transition-colors duration-200",
          checked ? "text-muted-foreground" : "text-foreground",
        )}
        style={{ transitionDelay: checked && !reduce ? `${DIM_DELAY_MS}ms` : "0ms" }}
      >
        {children}
        {/* The strike, a pen stroke rather than text-decoration: it draws in
            wavy from the left, then settles straight. The box stretches with
            the text, and the stroke keeps its width. */}
        {/* Drawn by a clip wiping left to right rather than pathLength: the
            stroke is non-scaling, and dash lengths then count in screen
            pixels, so a pathLength draw stops short of the end. */}
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 100 6"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 top-[calc(50%+0.5px)] h-1.5 w-full -translate-y-1/2 overflow-visible"
          initial={false}
          animate={{
            clipPath: reduce || checked ? "inset(-2px 0% -2px -2px)" : "inset(-2px 100% -2px -2px)",
            opacity: checked ? 1 : 0,
          }}
          transition={
            reduce
              ? { duration: 0.2, ease: EASE_OUT }
              : checked
                ? { clipPath: STRIKE_IN, opacity: { ...STRIKE_IN, duration: 0.05 } }
                : { clipPath: STRIKE_OUT, opacity: { ...STRIKE_OUT, delay: 0.12, duration: 0.04 } }
          }
        >
          <motion.path
            fill="none"
            stroke="currentColor"
            strokeWidth={1.25}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            initial={false}
            animate={{ d: reduce || checked ? STRIKE_FLAT : STRIKE_WAVY }}
            transition={
              reduce
                ? { duration: 0 }
                : checked
                  ? STRAIGHTEN
                  : // Back to wavy only once it has fully retracted.
                    { duration: 0, delay: 0.2 }
            }
          />
        </motion.svg>
      </motion.span>
    </motion.label>
  );
}
