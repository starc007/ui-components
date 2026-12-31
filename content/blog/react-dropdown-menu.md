---
title: "React Dropdown Menu With Animation and Keyboard Support"
description: "Build an accessible React dropdown menu: menu button ARIA, arrow keys, type-ahead, Escape and click outside, plus an origin-aware Framer Motion animation."
publishedAt: 2026-12-31
tags: react, framermotion, accessibility, tailwindcss
product: beui
draft: false
devto: https://dev.to/saurra3h/react-dropdown-menu-with-animation-and-keyboard-support-3lm
medium: https://saurra3h.medium.com/react-dropdown-menu-with-animation-and-keyboard-support-21f569e7c221
---

A react dropdown menu looks like ten lines of code. A button, a box, some links.

Then someone presses the down arrow and nothing happens. Escape does nothing. Focus gets lost behind the page. A screen reader announces a group of plain divs.

This post builds a dropdown menu that follows the WAI-ARIA menu button pattern, with a small open animation in Framer Motion that respects reduced motion. At the end there is a finished react dropdown component from [beUI](https://beui.dev) if you would rather install one.

## Menu, select or combobox: which react dropdown do you need?

"Dropdown" covers three different widgets, and the right ARIA depends on which one you have.

- **Menu**: a list of actions. Edit, Duplicate, Share, Log out. Picking one does something. Roles: `menu` and `menuitem`.
- **Select**: picks one value for a form field, like a country or a framework. The trigger shows the current value. A native `<select>` or a `listbox` with `option` rows.
- **Combobox**: a select you can type into to filter. Good once the list is long.

If the user is choosing a value that gets submitted, build a select, not a menu. Screen readers announce them differently, and a menu that pretends to hold a value confuses everyone. The rest of this post is about the action menu.

## What keyboard support does a dropdown menu need?

The menu button pattern from the WAI-ARIA Authoring Practices asks for this:

- The trigger is a `<button>` with `aria-haspopup="menu"` and `aria-expanded`.
- The panel has `role="menu"`, and each row has `role="menuitem"`.
- Enter, Space or Arrow Down opens the menu on the first item. Arrow Up opens it on the last.
- Arrow Up and Down move between items and wrap. Home and End jump to the ends.
- Typing a letter jumps to the next item that starts with it (type-ahead).
- Escape closes the menu and puts focus back on the button.
- Tab closes the menu, and a click outside closes it too.
- Disabled items are skipped by the keys.

## How do you build a React dropdown menu?

Here is the full component. It uses `aria-activedescendant`: focus sits on the menu panel and the attribute points at the active row. The Authoring Practices include an example that uses this approach, and it keeps the active row in one piece of state.

```tsx title="dropdown-menu.tsx"
"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";

type Item = { id: string; label: string; disabled?: boolean; onSelect: () => void };

type Props = { label: string; items: Item[]; side?: "top" | "bottom" };

export function DropdownMenu({ label, items, side = "bottom" }: Props) {
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", time: 0 });
  const buttonId = useId();
  const menuId = useId();
  const reduce = useReducedMotion();

  const enabled = items.filter((item) => !item.disabled);
  // Resolved during render: a stale id falls back to the first enabled item.
  const active = enabled.find((item) => item.id === activeId) ?? enabled[0];

  function openMenu(at: "first" | "last") {
    setActiveId((at === "first" ? enabled[0] : enabled.at(-1))?.id ?? null);
    setOpen(true);
  }

  function close() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  function choose(item: Item) {
    item.onSelect();
    close();
  }

  function move(step: 1 | -1) {
    setActiveId((prev) => {
      const i = enabled.findIndex((item) => item.id === prev);
      if (i === -1) return (step === 1 ? enabled[0] : enabled.at(-1))?.id ?? null;
      return enabled[(i + step + enabled.length) % enabled.length].id;
    });
  }

  function typeahead(char: string) {
    const now = Date.now();
    const t = typed.current;
    t.text = now - t.time > 500 ? char : t.text + char;
    t.time = now;
    const match = enabled.find((item) => item.label.toLowerCase().startsWith(t.text.toLowerCase()));
    if (match) setActiveId(match.id);
  }

  function onMenuKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        move(1);
        break;
      case "ArrowUp":
        e.preventDefault();
        move(-1);
        break;
      case "Home":
        e.preventDefault();
        setActiveId(enabled[0]?.id ?? null);
        break;
      case "End":
        e.preventDefault();
        setActiveId(enabled.at(-1)?.id ?? null);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (active) choose(active);
        break;
      case "Escape":
        e.preventDefault();
        close();
        break;
      case "Tab":
        setOpen(false);
        break;
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) typeahead(e.key);
    }
  }

  // Move focus into the menu once it has mounted.
  useEffect(() => {
    if (open) menuRef.current?.focus();
  }, [open]);

  // Close on a press anywhere outside the button and the menu.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      const target = e.target as Node;
      if (menuRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const origin = side === "bottom" ? "top left" : "bottom left";
  const offset = side === "bottom" ? -4 : 4;

  return (
    <div className="relative inline-block">
      <button
        ref={buttonRef}
        id={buttonId}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => (open ? setOpen(false) : openMenu("first"))}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            openMenu(e.key === "ArrowDown" ? "first" : "last");
          }
        }}
        className="rounded-full border px-4 py-2 text-sm"
      >
        {label}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            ref={menuRef}
            id={menuId}
            role="menu"
            tabIndex={-1}
            aria-labelledby={buttonId}
            aria-activedescendant={active ? `${menuId}-${active.id}` : undefined}
            onKeyDown={onMenuKeyDown}
            style={{ transformOrigin: origin }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: offset }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              reduce
                ? { opacity: 0, transition: { duration: 0.1 } }
                : { opacity: 0, scale: 0.98, transition: { duration: 0.12, ease: [0.4, 0, 1, 1] } }
            }
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute left-0 z-50 w-48 rounded-xl border bg-popover p-1 text-sm shadow-lg outline-none ${
              side === "bottom" ? "top-full mt-1.5" : "bottom-full mb-1.5"
            }`}
          >
            {items.map((item) => (
              <div
                key={item.id}
                id={`${menuId}-${item.id}`}
                role="menuitem"
                aria-disabled={item.disabled || undefined}
                onPointerMove={() => !item.disabled && setActiveId(item.id)}
                onClick={() => !item.disabled && choose(item)}
                className={`cursor-default select-none rounded-lg px-2 py-1.5 ${
                  active?.id === item.id ? "bg-muted" : ""
                } ${item.disabled ? "opacity-50" : ""}`}
              >
                {item.label}
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
```

Use it like this:

```tsx title="toolbar.tsx"
<DropdownMenu
  label="Options"
  items={[
    { id: "edit", label: "Edit", onSelect: () => console.log("edit") },
    { id: "duplicate", label: "Duplicate", onSelect: () => console.log("duplicate") },
    { id: "archive", label: "Archive", disabled: true, onSelect: () => {} },
    { id: "delete", label: "Delete", onSelect: () => console.log("delete") },
  ]}
/>
```

## Why resolve the active item during render?

Look at the `active` line near the top. The highlighted row is computed in render from two things: the id in state and the current list of enabled items.

A common version of this code stores an index and fixes it up in a `useEffect` when the items change. That leaves a gap. The effect runs after the browser paints, so for a frame or two the menu holds a wrong or missing active row. A key pressed in that window acts on the wrong item.

Three small choices avoid it:

- Store the item's **id**, not its index. An index cannot tell a list that shrank from a list that swapped its rows.
- Derive `active` in render, so it is never out of date.
- Step with a functional update (`setActiveId((prev) => ...)`), so two key presses in one batch move two rows.

## How do you animate a dropdown menu with Framer Motion?

A menu should look like it grows out of its button. That comes down to `transformOrigin`. A menu below the button scales from `top left`. A menu above it scales from `bottom left`. If the menu aligns to the right edge of the button, use `right` instead of `left`.

Keep the numbers small. Scale from 0.96, not 0.8, and a few pixels of `y`. About 180ms in with an ease-out curve, and a faster exit with an ease-in curve. A menu is opened many times a day; a long animation gets old fast.

`useReducedMotion()` drops the scale and slide and keeps the fade. The CSS `prefers-reduced-motion` media query cannot stop a JavaScript animation, so the hook is the way to honor that setting here.

One more trap: during the exit animation the panel is still on top of the page and can still catch clicks. The post on [exiting overlays that still catch clicks](https://beui.dev/blog/exiting-overlays-still-catch-clicks) covers the fix with `useIsPresent` and `inert`.

## What this version leaves out

The code above is a solid base, but a production menu needs more:

- **Flipping**: the `side` prop is fixed. A real menu measures the space below the trigger and opens upward when there is no room.
- **Submenus**: Arrow Right opens one, Arrow Left closes it, and a pointer moving diagonally toward an open submenu should not close it on the way.
- **Checkbox and radio items**: `menuitemcheckbox` and `menuitemradio` with `aria-checked`, which usually stay open after a pick.
- **Layered dismissal**: if a dialog sits under the menu, Escape should close only the menu.

## A ready-made React dropdown component: beUI Dropdown Menu

[beUI Dropdown Menu](https://beui.dev/components/motion/dropdown-menu) is a composable react dropdown component built with Framer Motion and Tailwind CSS. It covers everything above: the menu scales out of its trigger and flips to stay on screen, a highlight glides between rows as you point or use the keys, and submenus open to the side and stay open on a diagonal path. It has checkbox and radio items, labels, separators, shortcut hints and a destructive tone. With reduced motion, the menu and its submenus fade without scaling or sliding.

Install it with the shadcn CLI:

```bash
npx shadcn@latest add @beui/dropdown-menu
```

```tsx title="account-menu.tsx"
"use client";

import { ChevronDown, LogOut, Mail, Settings, Share2, User } from "lucide-react";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/motion/dropdown-menu";

export function AccountMenu() {
  const [compact, setCompact] = useState(false);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger>
        <button type="button" className="inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-sm">
          Options
          <ChevronDown aria-hidden="true" className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56">
        <DropdownMenuLabel>My account</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => console.log("profile")}>
          <User aria-hidden="true" />
          Profile
          <DropdownMenuShortcut>⇧⌘P</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuItem>
          <Settings aria-hidden="true" />
          Settings
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Share2 aria-hidden="true" />
            Share
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-44">
            <DropdownMenuItem>
              <Mail aria-hidden="true" />
              Email
            </DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem checked={compact} onCheckedChange={setCompact}>
          Compact rows
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem tone="destructive">
          <LogOut aria-hidden="true" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
```

`DropdownMenuContent` takes `side` (`"top"` or `"bottom"`), `align` and `sideOffset`. `DropdownMenu` works controlled with `open` and `onOpenChange`, and has an opt-in `sound` prop. Radio rows go inside `DropdownMenuRadioGroup` with `value` and `onValueChange`.

If your dropdown picks a value instead of running an action, reach for one of these:

- [Select](https://beui.dev/components/motion/select): composable select whose panel unfolds out of the trigger. `npx shadcn@latest add @beui/select`
- [Combobox](https://beui.dev/components/motion/combobox): searchable, with grouped filtering and keyboard navigation. `npx shadcn@latest add @beui/combobox`
- [Multi Select](https://beui.dev/components/motion/multi-select): pick several values, shown as removable tokens. `npx shadcn@latest add @beui/multi-select`

## FAQ

### What is the difference between a dropdown menu and a select in React?

A dropdown menu lists actions and uses `role="menu"`. A select picks one value for a form field and uses a native `<select>` or `role="listbox"`. If the choice gets submitted with a form, use a select.

### How do I close a React dropdown when clicking outside?

Add a `pointerdown` listener on `document` while the menu is open, and close it when the target is outside both the menu and its trigger. Remove the listener when the menu closes.

### Should focus move into the dropdown menu when it opens?

Yes. The menu button pattern moves focus into the menu, either onto the active item or onto the menu with `aria-activedescendant` pointing at it. Escape closes the menu and returns focus to the button.

## Takeaway

A good react dropdown menu is mostly keyboard and focus work: the right roles, arrow keys with wraparound, type-ahead, Escape back to the button, and an active row that is never stale. The animation is the small part. Scale from the trigger's corner, keep it short, and fade only when reduced motion is on.

Grab the finished one from [beUI](https://beui.dev/components/motion/dropdown-menu):

```bash
npx shadcn@latest add @beui/dropdown-menu
```
