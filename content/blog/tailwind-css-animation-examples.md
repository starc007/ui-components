---
title: "Tailwind CSS Animation: 10 Examples You Can Copy"
description: "10 Tailwind animation examples for Tailwind CSS v4: built-ins, custom @theme keyframes, hover and press, starting-style entry, shimmer, marquee, reduced motion."
publishedAt: 2026-12-15
tags: tailwindcss, animation, react, webdev
product: beui
draft: false
devto: https://dev.to/saurra3h/tailwind-css-animation-10-examples-you-can-copy-kce
medium: https://saurra3h.medium.com/tailwind-css-animation-10-examples-you-can-copy-dec913df3ec9
---

You want a spinner, a hover lift and a fade in. Tailwind animation does all three, no JavaScript library needed.

It also covers a lot more than `animate-spin`. Tailwind CSS v4 moved custom animations into CSS with `@theme`, added a `starting:` variant for entry transitions, and still ships `motion-safe` and `motion-reduce`. This post is 10 Tailwind animation examples you can paste, then a short section on when to reach for Framer Motion instead.

All examples assume Tailwind CSS v4 with `@import "tailwindcss";` at the top of your stylesheet.

## Built-in Tailwind animation classes

Tailwind ships four animations: `animate-spin`, `animate-ping`, `animate-pulse` and `animate-bounce`. The first three examples use them.

### 1. Spinner with animate-spin

```html title="spinner.html"
<svg class="size-5 animate-spin text-zinc-500" viewBox="0 0 24 24" fill="none" role="status" aria-label="Loading">
  <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" opacity="0.25" />
  <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
</svg>
```

`animate-spin` is a 1 second linear rotation. A quarter arc over a faint ring reads better than a dashed circle.

### 2. Live dot with animate-ping

```html title="live-dot.html"
<span class="relative flex size-2.5">
  <span class="absolute inline-flex size-full animate-ping rounded-full bg-green-500 opacity-75"></span>
  <span class="relative inline-flex size-2.5 rounded-full bg-green-500"></span>
</span>
```

The ping layer scales up and fades out behind a solid dot. Use it for "live" or "online", not for every badge on the page.

### 3. Scroll hint with animate-bounce

```html title="scroll-hint.html"
<a href="#features" class="inline-flex size-10 items-center justify-center rounded-full border border-zinc-200" aria-label="Scroll to features">
  <svg class="size-4 animate-bounce" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <path d="M12 5v14M19 12l-7 7-7-7" />
  </svg>
</a>
```

Put the bounce on the icon, not the button, so the hit area stays still.

## How do you add a custom animation in Tailwind CSS v4?

### 4. Custom keyframes with @theme

In v4 there is no `tailwind.config.js` for this. Define an `--animate-*` variable and its `@keyframes` inside `@theme`, and Tailwind generates the `animate-*` class.

```css title="app.css"
@import "tailwindcss";

@theme {
  --animate-fade-in-up: fade-in-up 300ms cubic-bezier(0.16, 1, 0.3, 1) both;

  @keyframes fade-in-up {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
}
```

```html
<div class="animate-fade-in-up">Saved</div>
```

The `both` fill mode keeps the element hidden until it starts, which matters for example 7. For a one off, an arbitrary value works too: `animate-[fade-in-up_300ms_ease-out]`.

## Tailwind transition examples

### 5. Hover lift and button press

Transitions are for state changes. Two utilities cover most cards and buttons.

```html title="card-and-button.html"
<a href="/pricing" class="block rounded-2xl border border-zinc-200 p-5 transition-transform duration-200 ease-out hover:-translate-y-1">
  Pricing
</a>

<button class="rounded-full bg-green-600 px-4 py-2 text-sm text-white transition-transform duration-100 ease-out active:scale-95">
  Save
</button>
```

Keep the press short (about 100 ms) and the scale between 0.95 and 0.98. `transition-transform` covers `transform`, `translate`, `scale` and `rotate`, so it picks up both utilities.

### 6. Entry and exit with starting and transition-discrete

CSS can now animate an element from the moment it appears, with `@starting-style`. Tailwind exposes it as the `starting:` variant. Add `transition-discrete` and the exit works too, because `display` flips at the end of the transition instead of the start.

```html title="popover.html"
<button popovertarget="menu" class="rounded-full border border-zinc-200 px-3 py-1.5 text-sm">Menu</button>

<div
  id="menu"
  popover
  class="rounded-2xl border border-zinc-200 p-2 opacity-0 transition-[opacity,translate,display,overlay] transition-discrete duration-200 ease-out translate-y-1 open:translate-y-0 open:opacity-100 starting:open:translate-y-1 starting:open:opacity-0"
>
  <a href="/settings" class="block rounded-xl px-3 py-2 text-sm">Settings</a>
</div>
```

The `open:` variant matches `:popover-open`, so the popover fades and rises in, then reverses on close. Browsers without `@starting-style` just show it without the fade.

### 7. Staggered list

Give each row the same animation and a growing `animation-delay`. Tailwind's `delay-*` sets `transition-delay`, so use an inline style or an arbitrary property for animations.

```tsx title="staggered-list.tsx"
export function StaggeredList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li
          key={item}
          className="animate-fade-in-up rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          style={{ animationDelay: `${i * 50}ms` }}
        >
          {item}
        </li>
      ))}
    </ul>
  );
}
```

Keep steps around 30 to 60 ms and cap the list. Ten rows at 50 ms is already half a second of waiting.

## Loading and looping Tailwind animation examples

### 8. Shimmer skeleton

`animate-pulse` is the quick skeleton. A shimmer reads as "loading" more clearly. This one slides a gradient across with `translate`, so it stays on the compositor.

```css title="app.css"
@theme {
  --animate-shimmer: shimmer 1.5s ease-in-out infinite;

  @keyframes shimmer {
    to {
      translate: 100% 0;
    }
  }
}
```

```html title="skeleton.html"
<div class="relative h-24 overflow-hidden rounded-2xl bg-zinc-100 before:absolute before:inset-0 before:-translate-x-full before:animate-shimmer before:bg-linear-to-r before:from-transparent before:via-white/70 before:to-transparent"></div>
```

The pseudo-element starts at `-100%` from `-translate-x-full` and the keyframe moves it to `100%`. Mark the loading region with `aria-busy="true"` on its container.

### 9. Infinite marquee

Render the track twice and move each copy by its own width plus the gap. When the first copy leaves, the second is exactly where it started.

```css title="app.css"
@theme {
  --animate-marquee: marquee 30s linear infinite;

  @keyframes marquee {
    from {
      transform: translateX(0);
    }
    to {
      transform: translateX(calc(-100% - 1rem));
    }
  }
}
```

```tsx title="logo-marquee.tsx"
export function LogoMarquee({ logos }: { logos: string[] }) {
  return (
    <div className="group flex gap-4 overflow-hidden">
      {[0, 1].map((copy) => (
        <ul
          key={copy}
          aria-hidden={copy === 1}
          className="flex shrink-0 gap-4 animate-marquee group-hover:[animation-play-state:paused] motion-reduce:animate-none"
        >
          {logos.map((logo) => (
            <li key={logo} className="rounded-full border border-zinc-200 px-4 py-1.5 text-sm">
              {logo}
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}
```

The `1rem` in the keyframe must match `gap-4`, or the loop jumps. The second copy is `aria-hidden` so screen readers don't read the list twice.

## How do you respect reduced motion in Tailwind?

### 10. motion-safe and motion-reduce

Tailwind animation does not stop on its own when someone turns on Reduce Motion. Two variants handle it: `motion-safe:` applies only when the user has no preference, and `motion-reduce:` applies only when they asked for less.

```html title="reduced-motion.html"
<!-- Moves only for users who are fine with motion -->
<div class="transition duration-200 ease-out motion-safe:hover:-translate-y-1 hover:border-zinc-300">Card</div>

<!-- Spins only when motion is fine; the label still says Loading -->
<svg class="size-5 motion-safe:animate-spin" viewBox="0 0 24 24" role="status" aria-label="Loading"></svg>

<!-- Turns off a looping animation -->
<div class="animate-marquee motion-reduce:animate-none"></div>
```

Drop movement, keep the state change. A hover can still change the border color. A spinner that stops spinning should still say "Loading".

## When to use Framer Motion instead of Tailwind animation

Tailwind animation is CSS, and CSS is the right tool for hovers, presses, loops and simple entries. Framer Motion earns its bundle when you need:

- **Exit animations in React.** CSS can't animate an element React already removed. `AnimatePresence` keeps it mounted until the exit finishes.
- **Layout animations.** Reordering a list or resizing a card smoothly needs measuring before and after. The `layout` prop does that.
- **Gestures.** Drag with momentum, swipe to dismiss, and press feedback tied to the pointer.
- **Springs.** Interruptible motion that keeps its velocity when the target changes mid flight.

Here is the same panel with an exit, which plain Tailwind classes can't do once React unmounts it:

```tsx title="panel.tsx"
import { AnimatePresence, motion } from "motion/react";

export function Panel({ open }: { open: boolean }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="panel"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ type: "spring", stiffness: 400, damping: 32 }}
          className="rounded-2xl border border-zinc-200 p-4"
        />
      )}
    </AnimatePresence>
  );
}
```

A practical split: Tailwind for anything that loops or reacts to hover and focus, Framer Motion for anything that mounts, unmounts, reorders or follows a finger.

## Components built on these patterns

beUI is a free library of animated React components for Tailwind and Framer Motion, installed as source with the shadcn CLI. A few use exactly the techniques above:

- [Marquee](https://beui.dev/components/motion/marquee) is a Tailwind `@theme` animation with two tracks, a configurable gap, pause on hover and faded edges.
- [Text Shimmer](https://beui.dev/components/motion/text-animation/shimmer) sweeps a gradient across text for loading states.
- [Loader](https://beui.dev/components/motion/loader) has spinner, dots, bars and more from one component.
- [Button](https://beui.dev/components/motion/button/base) uses a Framer Motion spring for the press, for when `active:scale-95` isn't enough.

## FAQ

### Tailwind animate vs Framer Motion: which should I use?

For hovers, presses, spinners, skeletons and marquees, Tailwind animation is enough. Add Framer Motion when you need exit animations in React, layout animations, drag gestures or springs.

### How do I add custom keyframes in Tailwind CSS v4?

Inside `@theme`, define `--animate-name: name 300ms ease-out;` and a matching `@keyframes name { ... }`. Tailwind then generates `animate-name`.

### Does Tailwind animation respect prefers-reduced-motion?

Not automatically. Use `motion-safe:` to apply movement only when the user has no preference, or `motion-reduce:animate-none` to switch a loop off.

## Takeaway

Most interface motion is CSS: a transition on hover, a keyframe on mount, a loop while loading. Tailwind CSS v4 handles all of it in your stylesheet. Reach for Framer Motion when elements leave, move or follow a finger.

Browse the [beUI components](https://beui.dev) and install one:

```bash
npx shadcn@latest add @beui/marquee
```
