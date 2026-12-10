---
title: "React Tabs Component: Animated and Accessible (With Code)"
description: "Build a React tabs component that is accessible and animated: the WAI-ARIA tabs pattern, roving tabindex, arrow keys and a Framer Motion sliding indicator."
publishedAt: 2026-12-10
tags: react, accessibility, framermotion, typescript
product: beui
draft: false
devto: https://dev.to/saurra3h/react-tabs-component-animated-and-accessible-with-code-57p6
medium: https://saurra3h.medium.com/react-tabs-component-animated-and-accessible-with-code-c58b4e230802
---

Most React tabs component examples are a row of buttons and a `useState`. They look right and fail the moment someone uses a keyboard or a screen reader.

Tabs have a defined accessibility pattern. Follow it and they work for everyone. Then add motion on top, without breaking any of it.

This post builds a React tabs component from scratch: roles and ARIA wiring, a roving tabindex, arrow keys, automatic and manual activation, then a sliding indicator with Framer Motion that respects reduced motion. At the end, the same thing as a ready-made component you can install.

## What does an accessible React tabs component need?

The WAI-ARIA tabs pattern asks for three roles and a few attributes:

- A container with `role="tablist"` and an accessible name (`aria-label` or `aria-labelledby`).
- Each tab is a `<button role="tab">` with `aria-selected` (true on one tab only) and `aria-controls` pointing at its panel.
- Each panel has `role="tabpanel"` and `aria-labelledby` pointing back at its tab.

Keyboard behavior:

- Tab moves focus into the tab list, onto the selected tab, and Tab again moves to the panel. The list is one tab stop.
- Left and Right arrows move between tabs and wrap at the ends.
- Home and End jump to the first and last tab.
- Disabled tabs are skipped.

The "one tab stop" part is a **roving tabindex**: the selected tab gets `tabIndex={0}`, every other tab gets `tabIndex={-1}`, and arrow keys move focus by hand.

## Automatic vs manual activation

There are two ways to react to the arrow keys:

- **Automatic:** the tab is selected as soon as it gets focus. Best when panels render instantly, which is most of the time.
- **Manual:** arrows only move focus; Enter or Space selects. Use it when showing a panel is slow (a fetch, a heavy chart), so arrowing past three tabs does not start three loads.

The component below supports both.

## How do you build tabs in React from scratch?

Here is the full component. It works controlled or uncontrolled, and it computes the tab stop during render, not in an effect. An effect runs after paint, so the first render (and server-rendered HTML) would have no reachable tab, and a key pressed in that window would act on stale state.

```tsx title="tabs.tsx"
"use client";

import { type KeyboardEvent, type ReactNode, useId, useRef, useState } from "react";

export type TabItem = {
  value: string;
  label: string;
  content: ReactNode;
  disabled?: boolean;
};

type TabsProps = {
  items: TabItem[];
  /** Accessible name for the tab list. */
  label: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  activation?: "automatic" | "manual";
};

export function Tabs({
  items,
  label,
  value,
  defaultValue,
  onValueChange,
  activation = "automatic",
}: TabsProps) {
  const [internal, setInternal] = useState(defaultValue ?? items[0]?.value ?? "");
  const selected = value ?? internal;
  const baseId = useId();
  const refs = useRef(new Map<string, HTMLButtonElement>());

  const enabled = items.filter((item) => !item.disabled);
  // Resolved during render: the selected tab, or the first enabled one.
  const tabStop = enabled.some((item) => item.value === selected)
    ? selected
    : enabled[0]?.value;

  const select = (next: string) => {
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, current: string) => {
    const index = enabled.findIndex((item) => item.value === current);
    let next: TabItem | undefined;
    if (event.key === "ArrowRight") next = enabled[(index + 1) % enabled.length];
    else if (event.key === "ArrowLeft") next = enabled[(index - 1 + enabled.length) % enabled.length];
    else if (event.key === "Home") next = enabled[0];
    else if (event.key === "End") next = enabled[enabled.length - 1];
    if (!next) return;
    event.preventDefault();
    refs.current.get(next.value)?.focus();
    if (activation === "automatic") select(next.value);
  };

  const tabId = (v: string) => `${baseId}-tab-${v}`;
  const panelId = (v: string) => `${baseId}-panel-${v}`;

  return (
    <div>
      <div role="tablist" aria-label={label} className="inline-flex gap-1 rounded-full border p-1">
        {items.map((item) => {
          const isSelected = item.value === selected;
          return (
            <button
              key={item.value}
              ref={(node) => {
                if (node) refs.current.set(item.value, node);
                else refs.current.delete(item.value);
              }}
              type="button"
              role="tab"
              id={tabId(item.value)}
              aria-selected={isSelected}
              aria-controls={panelId(item.value)}
              tabIndex={item.value === tabStop ? 0 : -1}
              disabled={item.disabled}
              onClick={() => select(item.value)}
              onKeyDown={(event) => onKeyDown(event, item.value)}
              className="rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground aria-selected:bg-primary aria-selected:text-primary-foreground disabled:opacity-50"
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {items.map((item) => (
        <div
          key={item.value}
          role="tabpanel"
          id={panelId(item.value)}
          aria-labelledby={tabId(item.value)}
          hidden={item.value !== selected}
          tabIndex={0}
          className="mt-4 text-sm"
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
```

A few details worth calling out:

- **`useId` for ids.** Two tab sets on one page never collide, and server and client ids match.
- **Panels stay in the DOM with `hidden`.** Inactive panels are hidden from everyone, but their content is in the server HTML. If a panel is expensive, render it only when selected instead.
- **`tabIndex={0}` on the panel.** A panel with only text still needs to be reachable with Tab.
- **Manual mode needs no extra code for Enter and Space.** They fire `click` on a native button, and `onClick` selects.
- **Values go into ids.** Keep them simple (letters, digits, dashes) or sanitize them first.

Usage:

```tsx title="settings-tabs.tsx"
import { Tabs } from "./tabs";

export function SettingsTabs() {
  return (
    <Tabs
      label="Settings"
      defaultValue="profile"
      items={[
        { value: "profile", label: "Profile", content: <p>Your name and photo.</p> },
        { value: "billing", label: "Billing", content: <p>Plan and invoices.</p> },
        { value: "audit", label: "Audit log", content: <p>Coming soon.</p>, disabled: true },
      ]}
    />
  );
}
```

## How do you animate the active tab indicator?

Now the motion. Instead of painting the selected tab's background with a class, render one indicator inside the selected tab and give it a `layoutId`. When the selection changes, the old indicator unmounts, the new one mounts in another tab, and Framer Motion animates between the two positions.

The `layoutId` must be unique per tab set. If two instances share `"indicator"`, Framer Motion treats them as one element and the pill flies between the two lists. `useId` fixes that, the same way it fixed the ARIA ids.

Change the button in the component above:

```tsx title="tabs.tsx"
import { motion, useReducedMotion } from "motion/react";

// inside Tabs():
const reduce = useReducedMotion();
const indicatorId = `${baseId}-indicator`;

// inside items.map, replace the <button>:
<button
  // ...same props as before, minus the aria-selected:bg-primary classes
  className="relative rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground aria-selected:text-primary-foreground disabled:opacity-50"
>
  {isSelected && (
    <motion.span
      layoutId={indicatorId}
      className="absolute inset-0 rounded-full bg-primary"
      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 400, damping: 35 }}
    />
  )}
  <span className="relative z-10">{item.label}</span>
</button>
```

Notes:

- **Reduced motion.** With `duration: 0` the indicator jumps to the new tab. The selection still changes color, so the state stays clear.
- **No overshoot.** A spring that overshoots looks fine in a wide row, but in a list that scrolls it can push past the edge for a frame. Pick damping high enough to settle cleanly.
- **Text color.** The label switches color at once while the pill is still traveling. For a smoother look, clip a second copy of the label to the pill's position. That is more work, and the [animated tabs guide](https://beui.dev/guides/framer-motion-animated-tabs) covers the motion side in depth.

## A ready-made React tabs component: beUI Tabs

If you would rather not maintain this, [beUI Tabs](https://beui.dev/components/motion/tabs) is the same pattern, already built. It is free and installs as source into your project:

```bash
npx shadcn@latest add @beui/tabs
```

```tsx title="dashboard-tabs.tsx"
"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/motion/tabs";

export function DashboardTabs() {
  return (
    <Tabs defaultValue="overview" variant="pill">
      <TabsList aria-label="Dashboard">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="activity">Activity</TabsTrigger>
        <TabsTrigger value="settings">Settings</TabsTrigger>
      </TabsList>
      <TabsContent value="overview">High-level summary.</TabsContent>
      <TabsContent value="activity">Recent events.</TabsContent>
      <TabsContent value="settings">Preferences.</TabsContent>
    </Tabs>
  );
}
```

What it handles:

- **Three variants.** `variant="pill"` (default), `"segment"` or `"underline"`, each with a spring indicator.
- **Icons.** Pass `icon` to a `TabsTrigger`. With `icons="selected"` on `Tabs`, the icon springs open only on the selected tab, and the pill tracks the tab's changing width.
- **Controlled or uncontrolled.** Use `defaultValue`, or `value` with `onValueChange`. The value type is inferred, so a union of tab values flows through to your setter.
- **Overflow.** When tabs do not fit, the list scrolls horizontally with faded edges and scroll buttons, and the selected or focused tab scrolls into view.
- **Keyboard.** Automatic activation, arrow keys that wrap, Home and End, disabled tabs skipped, and arrow direction flips in right-to-left layouts. The tab stop is resolved during render.
- **Reduced motion.** The indicator and panel fade stop moving; color changes stay.
- **Extras.** `sound` plays an optional soft tick on change (off by default), and `labels` translates the scroll button labels.

A controlled segment control with typed values:

```tsx title="range-picker.tsx"
"use client";

import { useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/motion/tabs";

export function RangePicker() {
  const [range, setRange] = useState<"day" | "week" | "month">("week");
  return (
    <Tabs value={range} onValueChange={setRange} variant="segment">
      <TabsList aria-label="Date range">
        <TabsTrigger value="day">Day</TabsTrigger>
        <TabsTrigger value="week">Week</TabsTrigger>
        <TabsTrigger value="month">Month</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
```

Need something different? [Expandable Tabs](https://beui.dev/components/blocks/expandable-tabs) is an icon bar whose active tab expands into a labelled pill, and [Morphing Tabs](https://beui.dev/components/blocks/morphing-tabs) lets users reorder tabs. For mobile apps there is a [React Native Tabs](https://beui.dev/react-native/tabs) component in beUI Native.

## FAQ

### How do I make React tabs accessible?

Use `role="tablist"`, `role="tab"` and `role="tabpanel"`, link tabs and panels with `aria-controls` and `aria-labelledby`, and set `aria-selected` on the selected tab. Make the list one tab stop with a roving tabindex and move between tabs with the arrow keys, Home and End.

### Should tabs activate on focus or on Enter?

Activate on focus (automatic) when panels show instantly. Use manual activation, where Enter or Space selects, when a panel loads data or is slow to render.

### Why does my Framer Motion tab indicator jump between components?

Two tab sets share the same `layoutId`. Build it from `useId` so each instance gets its own.

### Do I need a library for React tabs?

No. The component in this post is about 100 lines. A library saves you the overflow scrolling, icons, variants and right-to-left handling.

## Takeaway

Get the semantics right first: roles, ids, one tab stop and arrow keys. The animation is a single `layoutId` on top, with a reduced motion fallback.

Browse more animated components on [beUI](https://beui.dev), or install the tabs:

```bash
npx shadcn@latest add @beui/tabs
```
