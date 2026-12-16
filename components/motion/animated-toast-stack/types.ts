import type { ReactNode } from "react";

export type ToastStatus = "neutral" | "info" | "loading" | "success" | "warning" | "error";
export type ToastPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

export type AnimatedToastAction = {
  /** Text of the small pill button at the end of the toast. */
  label: ReactNode;
  /** Fires when the action button is pressed, with the toast it belongs to. */
  onClick: (toast: AnimatedToast) => void;
};

export type AnimatedToast = {
  /** Unique key, used to update or dismiss the toast. */
  id: string;
  /** Main line, one line that truncates. */
  title: ReactNode;
  /** Muted second line, up to 2 lines. Turns the pill into a small card. */
  description?: ReactNode;
  /** Sets the icon and its colour; `neutral` shows no icon and `loading` spins. Default: `neutral` */
  status?: ToastStatus;
  /** Icon shown before the title, used when the stack's `icons` has none for the status. */
  icon?: ReactNode;
  /** Optional pill button at the end of the toast, such as Undo. */
  action?: AnimatedToastAction;
  /** Time before the toast closes, in ms; 0 keeps it open. Default: the stack's `defaultDuration` */
  duration?: number;
  /** Set to false so the toast can't be swiped or closed by hand. Default: true */
  dismissible?: boolean;
  /** Show a close button at the end of the toast. Default: the stack's `closeButton` */
  closeButton?: boolean;
  /** When the countdown started, in ms since epoch. Set by the stack. */
  createdAt?: number;
};

export type ToastInput = Omit<AnimatedToast, "id" | "createdAt"> & {
  id?: string;
};

export type ToastClassNames = {
  /** The anchored layer the stack sits in. */
  root?: string;
  /** One toast's list item, which carries its motion. */
  item?: string;
  /** The toast's pill or card. */
  surface?: string;
  /** The box around the status icon. */
  iconWrap?: string;
  /** The column holding the title and description. */
  content?: string;
  /** The title text. */
  title?: string;
  /** The description text. */
  description?: string;
  /** The action button. */
  action?: string;
  /** The close button. */
  close?: string;
};

export interface UseAnimatedToastStackOptions {
  /** Toasts in the stack on first render. */
  initialToasts?: ToastInput[];
  /** Time before a toast without its own `duration` closes, in ms. Default: 4000 */
  defaultDuration?: number;
  /** Most toasts kept. Older ones drop off when a new one arrives. */
  limit?: number;
}
