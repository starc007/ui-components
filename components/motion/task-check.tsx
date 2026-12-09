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

// Checking runs as one beat: the circle fills and the mark draws, then the
// strike follows across the text. Unchecking mirrors it faster: the strike
// retracts first, then the mark and fill clear.
const FILL_IN = { duration: 0.2, ease: EASE_OUT } as const;
const FILL_OUT = { duration: 0.14, ease: EASE_OUT, delay: 0.08 } as const;
const MARK_IN = { duration: 0.22, ease: EASE_OUT, delay: 0.06 } as const;
const MARK_OUT = { duration: 0.12, ease: EASE_OUT, delay: 0.04 } as const;
const STRIKE_IN = { duration: 0.28, ease: EASE_OUT, delay: 0.16 } as const;
const STRIKE_OUT = { duration: 0.16, ease: EASE_OUT } as const;
// The small celebratory pop on the circle as it fills. Longer than a press
// so the overshoot reads, still under 300ms.
const POP: Transition = { duration: 0.28, ease: EASE_OUT, times: [0, 0.4, 1] };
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
          if (next) playCheck();
          else playUncheck();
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
        <motion.span
          initial={false}
          animate={reduce ? { scale: 1 } : { scale: checked ? [1, 1.14, 1] : 1 }}
          transition={reduce || !checked ? INSTANT : POP}
          className={cn(
            "relative inline-flex size-5 items-center justify-center rounded-full border-2 transition-colors duration-200",
            checked ? "border-primary" : "border-muted-foreground/50",
          )}
        >
          <motion.span
            className="absolute -inset-0.5 rounded-full bg-primary"
            initial={false}
            animate={{ opacity: checked ? 1 : 0, scale: reduce || checked ? 1 : 0.5 }}
            transition={checked ? FILL_IN : FILL_OUT}
          />
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="relative size-3.5 text-primary-foreground"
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
          </svg>
        </motion.span>
      </motion.span>
      <span
        className={cn(
          "relative min-w-0 truncate leading-5 transition-colors duration-200",
          checked ? "text-muted-foreground" : "text-foreground",
        )}
        style={{ transitionDelay: checked && !reduce ? `${DIM_DELAY_MS}ms` : "0ms" }}
      >
        {children}
        {/* The strike, a drawn line rather than text-decoration, so it can grow from the left. */}
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[calc(50%+0.5px)] h-px origin-left bg-current"
          initial={false}
          animate={
            reduce
              ? { scaleX: 1, opacity: checked ? 1 : 0 }
              : { scaleX: checked ? 1 : 0, opacity: checked ? 1 : 0 }
          }
          transition={
            reduce
              ? { duration: 0.2, ease: EASE_OUT }
              : checked
                ? { scaleX: STRIKE_IN, opacity: { ...STRIKE_IN, duration: 0.05 } }
                : { scaleX: STRIKE_OUT, opacity: { ...STRIKE_OUT, delay: 0.12, duration: 0.04 } }
          }
        />
      </span>
    </motion.label>
  );
}
