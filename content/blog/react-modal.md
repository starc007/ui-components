---
title: "React Modal: An Animated, Accessible Dialog (With Code)"
description: "Build a React modal two ways: the native dialog element, then a Framer Motion version with a focus trap, focus return, scroll lock and a safe exit animation."
publishedAt: 2026-12-25
tags: react, framermotion, accessibility, animation
product: beui
draft: false
devto: https://dev.to/saurra3h/react-modal-an-animated-accessible-dialog-with-code-3gac
medium: https://saurra3h.medium.com/react-modal-an-animated-accessible-dialog-with-code-471a1a1c83e2
---

A react modal looks like a box with a dark layer behind it. The hard part is everything you can't see: where focus goes, what Escape does, whether the page behind still scrolls, and what happens to clicks while it fades out.

This post builds one twice. First with the native `<dialog>` element, which gives you most of that for free. Then a Framer Motion version with a real exit animation, a focus trap and focus return. At the end, the modal components you can install from beUI.

## React modal vs dialog: which should you use?

They're the same thing to a screen reader. A modal is a dialog that blocks the rest of the page until you close it. The real question is native `<dialog>` or a custom modal rendered in a portal.

Use **native `<dialog>`** when:

- you want the browser to handle focus, Escape and blocking the page
- a CSS fade is enough animation
- you don't need spring physics or a shared layout animation

Use a **custom portal modal** when:

- you want Framer Motion springs, gestures or a panel that morphs from its trigger
- the exit animation has to be fully controlled
- you're composing it with other overlays that share one layer stack

## A React modal example with the native dialog element

`showModal()` puts the dialog in the top layer, above every `z-index`. The rest of the page becomes inert, so you can't tab or click out of it. Escape closes it. Focus moves to the first focusable element inside, or to the one with the `autofocus` attribute. The `::backdrop` pseudo-element is the dark layer.

```tsx title="native-modal.tsx"
"use client";

import { useId, useRef } from "react";

export function DeleteProjectModal({ onConfirm }: { onConfirm: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  function handleClose() {
    if (dialogRef.current?.returnValue === "confirm") onConfirm();
    triggerRef.current?.focus();
  }

  return (
    <>
      <button ref={triggerRef} type="button" onClick={() => dialogRef.current?.showModal()}>
        Delete project
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClose={handleClose}
        onClick={(event) => {
          // A click on the backdrop targets the dialog element itself.
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
        className="m-auto w-full max-w-sm rounded-2xl border bg-background p-0 backdrop:bg-black/40"
      >
        <div className="p-6">
          <h2 id={titleId} className="text-base font-medium">Delete project?</h2>
          <p className="mt-2 text-sm text-muted-foreground">This removes every file in it.</p>
          <form method="dialog" className="mt-6 flex justify-end gap-2">
            <button value="cancel" className="h-9 rounded-full border px-4 text-sm">Cancel</button>
            <button value="confirm" className="h-9 rounded-full bg-primary px-4 text-sm text-primary-foreground">Delete</button>
          </form>
        </div>
      </dialog>
    </>
  );
}
```

Notes on the parts that trip people up:

- **`<form method="dialog">`** closes the dialog on submit and sets `returnValue` to the clicked button's `value`. No click handlers needed.
- **Backdrop click** isn't built in everywhere, so the `onClick` checks whether the click hit the dialog element itself. The content sits in an inner `div` so clicks on padding don't count.
- **`m-auto`** matters with Tailwind 4. Preflight sets `margin: 0` on everything, which removes the browser's centering of a modal dialog.
- **Cancel comes first** so it gets focus on open, not Delete. Skip React's `autoFocus` here: React focuses on mount, while the dialog is still hidden. And don't put `tabIndex` on the `<dialog>` itself.
- **Scroll lock** isn't included. One line of CSS handles it: `html:has(dialog:modal) { overflow: hidden; }`.

The catch is the exit. When the dialog closes, it leaves the top layer and turns `display: none` at once. Newer browsers can animate that with `@starting-style` and `transition-behavior: allow-discrete`, but support for animating the close varies, and you get CSS easing, not a spring.

## How do you animate a React modal with Framer Motion?

`AnimatePresence` keeps the modal mounted after `open` turns false, so it can play its `exit` animation. That solves the animation and creates a new bug: for the length of the exit, an invisible modal still covers the page. It catches clicks, keeps focus and stays in the accessibility tree. We covered why in [your closing modal is still eating clicks](https://beui.dev/blog/exiting-overlays-still-catch-clicks). The fix is `useIsPresent()`, which turns false the moment the exit starts.

Here is the full list for this react modal animation:

1. Render in a portal on `document.body`.
2. Backdrop and panel as **two separate fixed layers**, not the backdrop inside the panel.
3. Move focus in on open and **trap Tab** inside.
4. **Return focus to the trigger as the close starts**, not after the exit finishes.
5. **Lock page scroll** while it's open.
6. **Go `inert`** during the exit, so the fading layers stop taking input.
7. **Reduced motion**: fade only, no movement.

```tsx title="modal.tsx"
"use client";

import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "motion/react";
import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

const EASE_OUT = [0.16, 1, 0.3, 1] as const;
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

type ModalProps = { open: boolean; onClose: () => void; title: string; children: ReactNode };

export function Modal({ open, onClose, title, children }: ModalProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <ModalLayers key="modal" onClose={onClose} title={title}>
          {children}
        </ModalLayers>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function ModalLayers({ onClose, title, children }: Omit<ModalProps, "open">) {
  const isPresent = useIsPresent();
  const reduce = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  // On open: remember the trigger, move focus in, lock scroll.
  useEffect(() => {
    openerRef.current = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    (panel?.querySelector<HTMLElement>(FOCUSABLE) ?? panel)?.focus();

    const html = document.documentElement;
    const previous = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = previous;
    };
  }, []);

  // The exit just started: give focus back now, not 200ms later.
  useEffect(() => {
    if (!isPresent) openerRef.current?.focus();
  }, [isPresent]);

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Tab" || !panelRef.current) return;
    const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (items.length === 0) return event.preventDefault();
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === panelRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const gate = { inert: !isPresent, style: { pointerEvents: isPresent ? "auto" : "none" } } as const;

  return (
    <>
      <motion.div
        {...gate}
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-50 bg-black/40"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: 0.2 } }}
        exit={{ opacity: 0, transition: { duration: 0.15 } }}
      />
      <div inert={!isPresent} className="pointer-events-none fixed inset-0 z-50 grid place-items-center p-4">
        <motion.div
          {...gate}
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          onKeyDown={onKeyDown}
          className="w-full max-w-sm rounded-2xl border bg-background p-6 outline-none"
          initial={{ opacity: 0, y: reduce ? 0 : 12 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.24, ease: EASE_OUT } }}
          exit={{ opacity: 0, y: reduce ? 0 : 8, transition: { duration: 0.15, ease: EASE_OUT } }}
        >
          <h2 id={titleId} className="text-base font-medium">{title}</h2>
          {children}
        </motion.div>
      </div>
    </>
  );
}
```

Use it like any controlled component:

```tsx title="settings-button.tsx"
"use client";

import { useState } from "react";
import { Modal } from "./modal";

export function SettingsButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Open settings</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Settings">
        <p className="mt-2 text-sm text-muted-foreground">Changes save as you go.</p>
        <button type="button" onClick={() => setOpen(false)} className="mt-6 h-9 rounded-full border px-4 text-sm">
          Done
        </button>
      </Modal>
    </>
  );
}
```

## Why are the backdrop and panel separate layers?

Two reasons. The backdrop takes the outside click, and the panel's wrapper is `pointer-events-none`, so a click next to the panel falls through to the backdrop. And if the panel ever scrolls, a backdrop nested inside a scroll container can stop covering the viewport on iOS Safari, which positions `fixed` children against the scroller. Siblings avoid both.

## Focus return and inert during the exit

The trigger gets focus back in the same render that starts the exit. If you wait for the animation to finish, a fast keyboard user presses Tab into a dialog that's already closing. `inert` on both layers drops them from the tab order and the accessibility tree while they fade, and `pointer-events: none` lets clicks reach the page.

Two things this small version doesn't do: it locks scroll with a plain style, so two stacked modals would fight over it (use a counter), and it doesn't mark the rest of the app `inert`. `aria-modal="true"` tells screen readers to stay inside, which covers most cases. Native `<dialog>` does both for you.

## Modal components you can install from beUI

[beUI](https://beui.dev) ships these with the same rules built in: focus trap, focus return, reference-counted scroll lock, Escape and a presence gate during the exit.

### Center Morph Modal

[Center Morph Modal](https://beui.dev/components/motion/center-morph-modal) unfolds from its center toward every edge and folds back the same way. It's composable and works controlled (`open`, `onOpenChange`) or uncontrolled (`defaultOpen`).

```bash
npx shadcn@latest add @beui/center-morph-modal
```

```tsx title="upgrade-modal.tsx"
import { CenterMorphModal, CenterMorphModalContent, CenterMorphModalTrigger } from "@/components/motion/center-morph-modal";

export function UpgradeModal() {
  return (
    <CenterMorphModal>
      <CenterMorphModalTrigger>
        <button type="button" className="h-10 rounded-full bg-primary px-5 text-sm text-primary-foreground">Open modal</button>
      </CenterMorphModalTrigger>
      <CenterMorphModalContent ariaLabel="Upgrade" ariaDescribedBy="upgrade-text">
        <div className="p-8">
          <h2 className="text-2xl font-medium">Ship the whole experience.</h2>
          <p id="upgrade-text" className="mt-3 text-sm text-muted-foreground">Animated sections and full templates.</p>
        </div>
      </CenterMorphModalContent>
    </CenterMorphModal>
  );
}
```

`CenterMorphModalContent` also takes `dismissible` (Escape and backdrop press, default true) and `showCloseButton` (default true).

### Morphing Modal

[Morphing Modal](https://beui.dev/components/motion/morphing-modal) is one panel that changes height as you move between inner views, with a blur cross-fade on the content. You pass a `viewId`; `null` closes it.

```bash
npx shadcn@latest add @beui/morphing-modal
```

```tsx title="wallet-options.tsx"
"use client";

import { useState } from "react";
import { MorphingModal } from "@/components/motion/morphing-modal";

export function WalletOptions() {
  const [view, setView] = useState<"options" | "recovery" | null>(null);
  return (
    <>
      <button type="button" onClick={() => setView("options")}>Wallet options</button>
      <MorphingModal viewId={view} onClose={() => setView(null)} placement="center">
        {view === "options" ? (
          <button type="button" onClick={() => setView("recovery")}>Show recovery phrase</button>
        ) : view === "recovery" ? (
          <h2>Recovery phrase</h2>
        ) : null}
      </MorphingModal>
    </>
  );
}
```

### Drawer and Bottom Sheet

When the content is long or the screen is small, a side panel or sheet often beats a centered modal. [Drawer](https://beui.dev/components/motion/drawer) slides in from `side="left"` or `"right"` and closes on backdrop, Escape or a swipe toward its edge. [Bottom Sheet](https://beui.dev/components/motion/bottom-sheet) is draggable with `snapPoints` like `[0.4, 0.85]`, plus a `title` and `description` that name it for screen readers. Both take `open` and `onOpenChange`.

```bash
npx shadcn@latest add @beui/drawer
npx shadcn@latest add @beui/bottom-sheet
```

## FAQ

### Should I use the dialog element for a React modal?

Yes, if a CSS animation is enough. It handles focus, Escape and blocking the page. Use a custom portal modal when you need spring motion or full control over the exit.

### How do I close a React modal when clicking outside?

With native `<dialog>`, check `event.target === event.currentTarget` in its `onClick`. With a custom modal, render the backdrop as its own layer and close on its click.

### Why does my modal still block clicks after it closes?

`AnimatePresence` keeps it mounted during the exit animation. Gate pointer events and `inert` on `useIsPresent()` instead of `open`.

## Takeaway

Start with native `<dialog>`. Reach for Framer Motion when the motion matters, and then the work is focus, scroll and the exit, not the animation itself.

Browse the rest on [beUI](https://beui.dev) or install one:

```bash
npx shadcn@latest add @beui/center-morph-modal
```
