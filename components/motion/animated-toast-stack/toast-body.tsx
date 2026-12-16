"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { Tooltip } from "@/components/motion/tooltip";
import { EASE_OUT } from "@/lib/ease";
import { cn } from "@/lib/utils";
import { StatusIcon } from "./status-icon";
import type { AnimatedToast, ToastClassNames, ToastStatus } from "./types";

/** The surface every toast and the stack's back layers share. */
export const TOAST_SURFACE = "border border-border-strong bg-card text-foreground";
/** One line: a 36px pill. A description makes it a small card instead. */
export const toastShape = (toast: AnimatedToast) => (toast.description ? "rounded-2xl" : "rounded-full");

// A status change (loading to success) swaps the icon and text in place.
const SWAP = { duration: 0.2, ease: EASE_OUT } as const;

function Swap({
  id,
  reduce,
  className,
  children,
}: {
  id: string;
  reduce: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={id}
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4, filter: "blur(2px)" }}
        animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, filter: "blur(0px)" }}
        exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4, filter: "blur(2px)" }}
        transition={SWAP}
        className={className}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  );
}

export interface ToastBodyProps {
  toast: AnimatedToast;
  onDismiss?: (id: string) => void;
  /** Close button on by default for the whole stack. */
  closeButton: boolean;
  dismissLabel: string;
  classNames?: ToastClassNames;
  icons?: Partial<Record<ToastStatus, ReactNode>>;
  renderToast?: (toast: AnimatedToast) => ReactNode;
  reduce: boolean;
}

/** One toast: a 36px pill, or a small card when it has a description. */
export function ToastBody({
  toast,
  onDismiss,
  closeButton,
  dismissLabel,
  classNames,
  icons,
  renderToast,
  reduce,
}: ToastBodyProps) {
  if (renderToast) return <>{renderToast(toast)}</>;

  const status = toast.status ?? "neutral";
  const icon = icons?.[status] ?? toast.icon ?? <StatusIcon status={status} />;
  const hasIcon = status !== "neutral" || Boolean(icons?.neutral ?? toast.icon);
  const card = Boolean(toast.description);
  const canClose =
    (toast.closeButton ?? closeButton) && toast.dismissible !== false && Boolean(onDismiss);
  const trailing = Boolean(toast.action) || canClose;

  const iconNode = hasIcon ? (
    <span className={cn("relative flex size-4 shrink-0 items-center justify-center", card && "mt-px", classNames?.iconWrap)}>
      <Swap id={status} reduce={reduce} className="flex items-center justify-center">
        {icon}
      </Swap>
    </span>
  ) : null;

  const title = (
    <span className={cn("relative block min-w-0 text-[13px] leading-[18px] font-medium", classNames?.title)}>
      <Swap id={`${status}-${String(toast.title)}`} reduce={reduce} className="block truncate">
        {toast.title}
      </Swap>
    </span>
  );

  const actions = trailing ? (
    <span className={cn("flex shrink-0 items-center gap-0.5", card ? "self-center" : "ml-0.5")}>
      {toast.action ? (
        <button
          type="button"
          onClick={() => toast.action?.onClick(toast)}
          className={cn(
            "inline-flex h-7 items-center rounded-full bg-primary/10 px-3 text-[13px] font-medium text-primary transition-colors hover:bg-primary/15 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary",
            classNames?.action,
          )}
        >
          {toast.action.label}
        </button>
      ) : null}
      {canClose ? (
        <Tooltip content={dismissLabel} side="top">
          <button
            type="button"
            onClick={() => onDismiss?.(toast.id)}
            aria-label={dismissLabel}
            className={cn(
              "inline-flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foreground/30",
              classNames?.close,
            )}
          >
            <X aria-hidden="true" className="size-3.5" />
          </button>
        </Tooltip>
      ) : null}
    </span>
  ) : null;

  if (card) {
    return (
      <div
        className={cn(
          TOAST_SURFACE,
          "flex items-start gap-2 rounded-2xl py-2.5",
          hasIcon ? "pl-3" : "pl-3.5",
          trailing ? "pr-2" : "pr-3.5",
          classNames?.surface,
        )}
      >
        {iconNode}
        <div className={cn("flex min-w-0 flex-1 flex-col gap-0.5", classNames?.content)}>
          {title}
          <span className="relative block">
            <Swap id={`${status}-${String(toast.description)}`} reduce={reduce} className="block">
              <span
                className={cn(
                  "line-clamp-2 text-[13px] leading-[18px] text-muted-foreground",
                  classNames?.description,
                )}
              >
                {toast.description}
              </span>
            </Swap>
          </span>
        </div>
        {actions}
      </div>
    );
  }

  return (
    <div
      className={cn(
        TOAST_SURFACE,
        "flex h-9 items-center gap-2 rounded-full",
        hasIcon ? "pl-2.5" : "pl-3.5",
        trailing ? "pr-1" : "pr-3.5",
        classNames?.surface,
      )}
    >
      {iconNode}
      <span className={cn("min-w-0", classNames?.content)}>{title}</span>
      {actions}
    </div>
  );
}
