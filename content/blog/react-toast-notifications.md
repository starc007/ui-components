---
title: "React Toast Notifications: Build an Animated Toast Stack"
description: "Build React toast notifications from scratch: a toast() store, an animated stack with Framer Motion, hover pause, swipe to dismiss and live regions."
publishedAt: 2026-12-17
tags: react, framermotion, animation, accessibility
product: beui
draft: false
devto: https://dev.to/saurra3h/react-toast-notifications-build-an-animated-toast-stack-4j5c
medium: https://saurra3h.medium.com/react-toast-notifications-build-an-animated-toast-stack-23a383ae01c2
---

Something saved. Something failed. The user needs to know, and a modal is too much.

That's a toast. A react toast looks simple, but a good one has a lot going on: a global `toast()` call, a stack that closes gaps when one leaves, timers that stop while someone reads, and an announcement for screen reader users.

This post builds react toast notifications from scratch with Framer Motion, then compares Sonner and react-hot-toast, then shows beUI's Animated Toast Stack.

## How do you build a React toast notification system?

Four parts:

1. A **store** outside React, so any file can call `toast()` without a context or a hook.
2. A **Toaster** component that reads the store and renders the stack.
3. A **timer** per toast that pauses on hover and focus.
4. **Live regions**, so screen readers hear each toast.

Start with the store. It is a plain array, a set of listeners and a few functions. React reads it with `useSyncExternalStore`.

```ts title="toast-store.ts"
import { useSyncExternalStore } from "react";

export type ToastType = "default" | "success" | "error";

export type Toast = {
  id: string;
  title: string;
  description?: string;
  type: ToastType;
  /** Time before it closes, in ms. Infinity keeps it open. */
  duration: number;
};

type ToastOptions = Partial<Omit<Toast, "id" | "title">>;

const LIMIT = 5;
const EMPTY: Toast[] = [];
let toasts: Toast[] = EMPTY;
let count = 0;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function toast(title: string, options: ToastOptions = {}) {
  const id = String(++count);
  toasts = [...toasts, { id, title, type: "default", duration: 4000, ...options }].slice(-LIMIT);
  emit();
  return id;
}

toast.success = (title: string, options: ToastOptions = {}) =>
  toast(title, { ...options, type: "success" });

// Errors stay until dismissed, so nobody misses them.
toast.error = (title: string, options: ToastOptions = {}) =>
  toast(title, { duration: Number.POSITIVE_INFINITY, ...options, type: "error" });

export function dismiss(id?: string) {
  toasts = id ? toasts.filter((item) => item.id !== id) : EMPTY;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useToasts() {
  return useSyncExternalStore(subscribe, () => toasts, () => EMPTY);
}
```

Each change makes a new array, so React sees the change. The server snapshot returns the same empty array every time, which keeps server rendering happy.

## Animate the stack with AnimatePresence and layout

Now the Toaster. `AnimatePresence` lets a toast play an exit animation after it leaves the array. `layout` on each toast makes the others slide into the gap instead of jumping. `mode="popLayout"` takes the leaving toast out of the layout right away, so the slide starts at the same moment as the exit.

```tsx title="toaster.tsx"
"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion, type PanInfo, useReducedMotion } from "motion/react";
import { type Ref, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { dismiss, type Toast, useToasts } from "./toast-store";

export function Toaster() {
  const toasts = useToasts();
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion() ?? false;
  const polite = toasts.filter((item) => item.type !== "error");
  const urgent = toasts.filter((item) => item.type === "error");

  return (
    <section
      aria-label="Notifications"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
      }}
      className="fixed right-4 bottom-4 z-50 w-80 max-w-[calc(100vw-2rem)]"
    >
      <div role="status" className="sr-only">
        {polite.map((item) => (
          <p key={item.id}>{item.title}</p>
        ))}
      </div>
      <div role="alert" className="sr-only">
        {urgent.map((item) => (
          <p key={item.id}>{item.title}</p>
        ))}
      </div>
      <ol className="flex flex-col gap-2">
        <AnimatePresence initial={false} mode="popLayout">
          {toasts.map((item) => (
            <ToastItem key={item.id} toast={item} paused={paused} reduce={reduce} />
          ))}
        </AnimatePresence>
      </ol>
    </section>
  );
}

function useAutoDismiss(id: string, duration: number, paused: boolean) {
  const remaining = useRef(duration);
  useEffect(() => {
    if (paused || !Number.isFinite(duration)) return;
    const start = Date.now();
    const timer = window.setTimeout(() => dismiss(id), remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current -= Date.now() - start;
    };
  }, [id, duration, paused]);
}

const swiped = (info: PanInfo) => Math.abs(info.offset.x) > 80 || Math.abs(info.velocity.x) > 500;

function ToastItem({
  ref,
  toast,
  paused,
  reduce,
}: {
  ref?: Ref<HTMLLIElement>;
  toast: Toast;
  paused: boolean;
  reduce: boolean;
}) {
  const [flung, setFlung] = useState<-1 | 0 | 1>(0);
  useAutoDismiss(toast.id, toast.duration, paused);

  return (
    <motion.li
      ref={ref}
      layout={reduce ? false : "position"}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      exit={
        reduce
          ? { opacity: 0 }
          : flung
            ? { opacity: 0, x: flung * 320 }
            : { opacity: 0, scale: 0.96, transition: { duration: 0.15 } }
      }
      transition={{ type: "spring", duration: 0.35, bounce: 0.1 }}
      drag={reduce ? false : "x"}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.4}
      onDragEnd={(_, info) => {
        if (!swiped(info)) return;
        setFlung(info.offset.x < 0 ? -1 : 1);
        dismiss(toast.id);
      }}
      className={cn(
        "relative flex touch-pan-y items-start gap-3 rounded-2xl border bg-background p-3 text-sm",
        toast.type === "error" && "border-destructive/40",
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="font-medium">{toast.title}</p>
        {toast.description ? <p className="mt-0.5 text-muted-foreground">{toast.description}</p> : null}
      </div>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => dismiss(toast.id)}
        className="flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <X size={14} aria-hidden="true" />
      </button>
    </motion.li>
  );
}
```

Then mount `<Toaster />` once near the root and call `toast()` from anywhere:

```tsx title="save-button.tsx"
"use client";

import { toast } from "./toast-store";

export function SaveButton() {
  async function save() {
    const response = await fetch("/api/save", { method: "POST" });
    if (response.ok) toast.success("Saved", { description: "Your changes are live." });
    else toast.error("Save failed", { description: "Check your connection and try again." });
  }

  return (
    <button type="button" onClick={save}>
      Save
    </button>
  );
}
```

`ToastItem` takes a `ref` prop and passes it to the `motion.li`. `popLayout` needs that ref to measure the leaving toast. In React 19, `ref` is a normal prop, so no `forwardRef`.

## Pause auto-dismiss on hover and focus

A toast that disappears while someone is reading it is a bug. `useAutoDismiss` handles it with one idea: keep the time left in a ref. When `paused` flips to true, the effect cleanup clears the timer and subtracts the time that already ran. When it flips back, a new timer starts with what was left.

The Toaster pauses on two signals:

- **Pointer enter and leave**, for mouse users.
- **Focus inside the section**, for keyboard users who tab to a close button. The `onBlur` check only resumes when focus leaves the whole stack, not when it moves between buttons.

Errors skip the timer entirely with `duration: Infinity`. An error usually needs action, and a timed message that someone can't read in time is a real accessibility problem.

## role="status" vs role="alert" for toasts

A visible toast is not announced by a screen reader on its own. You need a live region, and the choice of role matters:

- `role="status"` is polite. The screen reader waits until it finishes what it is saying. Use it for success and info.
- `role="alert"` is assertive. It interrupts. Use it only for errors the user must hear now.

The two regions in the Toaster are always mounted, and only their contents change. That is deliberate: screen readers announce changes to a region that already exists far more reliably than a region that mounts with its text inside. The visible toasts carry no role at all, so nothing is read twice.

## Swipe to dismiss and reduced motion

Swipe is a drag on the x axis that snaps back unless it passes a distance or speed threshold. `dragConstraints={{ left: 0, right: 0 }}` with `dragElastic` gives the rubber-band feel. `touch-pan-y` keeps vertical page scrolling on touch screens while the toast takes horizontal drags.

When a swipe dismisses, `flung` records the direction so the exit continues the way the finger went. The state update and the dismiss happen in the same handler, and the leaving toast stays mounted through `AnimatePresence`, so the exit reads the new direction.

Every toast still has a close button. Swipe is a shortcut, never the only way out.

With reduced motion on, `useReducedMotion` turns off movement: toasts fade in and out, the stack snaps instead of sliding, and dragging is off. Opacity is still fine.

## React toast vs Sonner vs react hot toast

You don't have to build this. Two popular libraries do it well, both MIT:

- **Sonner** is an opinionated toast component for React. You add `<Toaster />` once and call `toast()` anywhere. It has `toast.promise`, swipe to dismiss, a stack that expands on hover, and timers that pause while the stack is expanded or the tab is hidden. shadcn/ui deprecated its own Toast component and points to Sonner instead.
- **react-hot-toast** has the same `toast()` and `<Toaster />` shape, `toast.promise`, and `toast.dismiss`. It sets `role="status"` and `aria-live="polite"` by default, and its `useToaster` hook gives you the state and pause handlers to render your own UI.

So the react toast vs Sonner question is mostly about how much you want to own. Sonner and react hot toast are the fast path with good defaults. Building your own is worth it when you want a different shape, or full control of the motion, which is where beUI comes in.

## beUI Animated Toast Stack

beUI's [Animated Toast Stack](https://beui.dev/components/motion/animated-toast-stack) takes a different shape. Toasts live in one island: a pill for a short title, a card when there's a description, a list of every toast when you hover, focus or tap it. Swipe the island to dismiss the newest toast, or swipe a row in the open list.

It is driven by a hook, `useAnimatedToastStack`, which returns `toasts`, `showToast`, `updateToast`, `dismissToast`, `clearToasts`, `pause` and `resume`. Pass `pause` and `resume` to the stack, and countdowns stop while the island is open. They also stop while the tab is hidden.

```bash
npx shadcn@latest add @beui/animated-toast-stack
```

```tsx title="publish-button.tsx"
"use client";

import { AnimatedToastStack, useAnimatedToastStack } from "@/components/motion/animated-toast-stack";

export function PublishButton() {
  const { toasts, showToast, updateToast, dismissToast, pause, resume } = useAnimatedToastStack({
    defaultDuration: 4000,
    limit: 5,
  });

  async function publish() {
    const id = showToast({ status: "loading", title: "Publishing", duration: 0 });
    const response = await fetch("/api/publish", { method: "POST" });
    if (response.ok) {
      updateToast(id, { status: "success", title: "Published", duration: 3000 });
    } else {
      updateToast(id, {
        status: "error",
        title: "Publish failed",
        description: "Try again in a moment.",
        duration: 0,
      });
    }
  }

  return (
    <>
      <button type="button" onClick={publish}>
        Publish
      </button>
      <AnimatedToastStack
        toasts={toasts}
        onDismiss={dismissToast}
        onPause={pause}
        onResume={resume}
        placement="fixed"
        position="bottom-right"
      />
    </>
  );
}
```

A few things from the API:

- `duration: 0` keeps a toast open. Passing a new `duration` to `updateToast` restarts its countdown, so a loading toast that turns into success gets its full time.
- `status` is `neutral`, `info`, `loading`, `success` or `error`, and sets the icon. A toast can also take an `action` button and `dismissible: false`.
- `position` takes any corner or edge (`top-left` through `bottom-right`), and `maxVisible` caps the open list (default 4).
- A hidden polite live region reads every new toast and every update. Escape closes the open list, and reduced motion swaps the morph for fades.
- `sound` (off by default) plays a short sound per status. The dismiss flick is also on its own as the [Dismiss Sound](https://beui.dev/sounds/dismiss-sound).

The state lives in the component that calls the hook. To fire toasts from anywhere, call the hook once in a provider and share `showToast` through context.

Building for mobile too? beUI Native has a [Toast](https://beui.dev/react-native/toast) with pill toasts that stack and swipe away. For a full inbox with read, snooze and archive actions, see the [notification center blocks](https://pro.beui.dev/components/notification-center) in beUI Pro.

## FAQ

### What is the best React toast library?

Sonner and react-hot-toast are both well maintained, MIT licensed and easy to set up. Pick Sonner for its stacked look, react-hot-toast if you want its headless `useToaster` hook, or build your own when you need a custom shape.

### Should a toast use role="alert"?

Only for errors that need attention now. `role="alert"` interrupts the screen reader, so use `role="status"` for success and info messages.

### How long should a toast stay on screen?

Long enough to read, and longer while the user hovers or focuses it. Sonner and react-hot-toast both default to 4 seconds for a plain toast. Errors and toasts with actions are safer kept open until dismissed.

### How do I show a toast outside a React component?

Keep the toasts in a store outside React, like the `toast-store.ts` above, and read it with `useSyncExternalStore`. Sonner and react-hot-toast work the same way.

## Takeaway

React toast notifications come down to a store, an animated stack, a pausable timer and two live regions. Framer Motion's `AnimatePresence` and `layout` handle the motion. The accessibility work is small, but it is the part that gets skipped.

Get the [beUI Animated Toast Stack](https://beui.dev/components/motion/animated-toast-stack):

```bash
npx shadcn@latest add @beui/animated-toast-stack
```
