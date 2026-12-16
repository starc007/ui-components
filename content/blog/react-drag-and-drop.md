---
title: "React Drag and Drop: Build a Sortable List With Framer Motion"
description: "React drag and drop with Framer Motion: build a sortable list with Reorder, a drag handle, keyboard reordering and screen reader announcements."
publishedAt: 2026-12-16
tags: react, framermotion, accessibility, animation
product: beui
draft: false
devto: https://dev.to/saurra3h/react-drag-and-drop-build-a-sortable-list-with-framer-motion-1p0f
medium: https://saurra3h.medium.com/react-drag-and-drop-build-a-sortable-list-with-framer-motion-4557b53d98d5
---

A task list, a playlist, a settings page with a priority order. Sooner or later you need React drag and drop.

The first version takes ten minutes. The version that works with a keyboard, tells a screen reader what moved, and doesn't fight scrolling on a phone takes longer.

This post builds a react sortable list with Framer Motion's `Reorder` components, step by step: the basic list, a drag handle, keyboard moves and announcements. Then it shows when a full drag and drop library is the better call, and the beUI component that ships all of it.

## How do you build drag and drop in React with Framer Motion?

Framer Motion ships two components for this: `Reorder.Group` and `Reorder.Item`. The group takes the current order as `values` and a setter as `onReorder`. Each item takes the `value` it represents. While you drag, Framer Motion swaps items as they cross each other, calls `onReorder` with the new array, and animates every other row into its new spot with a layout animation.

```tsx title="task-list.tsx"
"use client";

import { Reorder } from "motion/react";
import { useState } from "react";

type Task = { id: string; label: string };

const initialTasks: Task[] = [
  { id: "research", label: "Collect references" },
  { id: "design", label: "Explore the visual system" },
  { id: "build", label: "Build the first prototype" },
  { id: "ship", label: "Ship something useful" },
];

export function TaskList() {
  const [items, setItems] = useState(initialTasks);

  return (
    <Reorder.Group axis="y" values={items} onReorder={setItems} className="space-y-2">
      {items.map((task) => (
        <Reorder.Item
          key={task.id}
          value={task}
          className="relative rounded-2xl border bg-background p-3 text-sm"
        >
          {task.label}
        </Reorder.Item>
      ))}
    </Reorder.Group>
  );
}
```

A few details that matter:

- `Reorder.Group` renders a `ul` and `Reorder.Item` renders an `li`, so you get list semantics for free. Change them with `as` if you need to.
- Use a stable `key` (the id, never the index). The key keeps React state and focus attached to the right row while rows move.
- The dragged item gets a `z-index` so it floats above its neighbours, but `z-index` only applies to positioned elements. That is why the item has `relative`.
- If the group sits inside a scrollable container, Framer Motion scrolls that container when you drag near its edges.

That is a working react sortable list. Now the problems.

## Add a drag handle with useDragControls

By default the whole row is draggable. That breaks text selection, makes buttons inside the row awkward, and on touch screens it fights with page scrolling.

A handle fixes all three. Turn off the item's own listener with `dragListener={false}`, create controls with `useDragControls`, and start the drag from the handle's `pointerdown`:

```tsx title="task-row.tsx"
"use client";

import { GripVertical } from "lucide-react";
import { Reorder, useDragControls } from "motion/react";

type Task = { id: string; label: string };

export function TaskRow({ task }: { task: Task }) {
  const controls = useDragControls();

  return (
    <Reorder.Item
      value={task}
      dragListener={false}
      dragControls={controls}
      className="relative flex items-center gap-3 rounded-2xl border bg-background p-3 text-sm"
    >
      <button
        type="button"
        aria-label={`Reorder ${task.label}`}
        onPointerDown={(event) => controls.start(event)}
        className="flex size-9 shrink-0 cursor-grab touch-none items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
      >
        <GripVertical size={18} aria-hidden="true" />
      </button>
      <span className="min-w-0 flex-1">{task.label}</span>
    </Reorder.Item>
  );
}
```

`touch-none` on the handle is the important line. It tells the browser that a touch on the handle is a drag, not a scroll, while the rest of the row still scrolls the page normally.

The handle is a real `button`, not a `div`. That gives it a place in the tab order, which is what the next step needs.

## How do you make a React sortable list keyboard accessible?

A list that only reorders with a pointer locks out keyboard and screen reader users. Two things fix it: a way to move items with keys, and a message that says where the item ended up.

A note on versions first. Framer Motion 12 has no keyboard support in `Reorder`. Motion 14.6 added grab-and-move keyboard reordering (Space to grab, arrow keys to move, Escape to cancel). If you're on a recent version, test that built-in path before adding your own keys so the two don't fight. Either way, the docs don't describe screen reader announcements, so you still want the live region below.

Here is the full list with keyboard moves on the handle and an `aria-live` region:

```tsx title="sortable-tasks.tsx"
"use client";

import { GripVertical } from "lucide-react";
import { Reorder, useDragControls, useReducedMotion } from "motion/react";
import { type KeyboardEvent, useId, useLayoutEffect, useRef, useState } from "react";

type Task = { id: string; label: string };

const initialTasks: Task[] = [
  { id: "research", label: "Collect references" },
  { id: "design", label: "Explore the visual system" },
  { id: "build", label: "Build the first prototype" },
  { id: "ship", label: "Ship something useful" },
];

export function SortableTasks() {
  const [items, setItems] = useState(initialTasks);
  const [message, setMessage] = useState("");
  const handles = useRef(new Map<string, HTMLButtonElement>());
  const refocus = useRef<string | null>(null);
  const helpId = useId();

  // React may move the focused row's DOM node, which drops focus. Put it back.
  useLayoutEffect(() => {
    if (!refocus.current) return;
    handles.current.get(refocus.current)?.focus();
    refocus.current = null;
  }, [items]);

  function announce(task: Task, index: number) {
    setMessage(`${task.label} moved to position ${index + 1} of ${items.length}.`);
  }

  function move(id: string, to: number) {
    const from = items.findIndex((task) => task.id === id);
    if (from === -1 || to < 0 || to >= items.length || to === from) return;
    const next = [...items];
    const [task] = next.splice(from, 1);
    next.splice(to, 0, task);
    refocus.current = id;
    setItems(next);
    announce(task, to);
  }

  return (
    <div className="w-full max-w-md">
      <p id={helpId} className="sr-only">
        Drag a handle to reorder. With a handle focused, use Up and Down to move the item, Home and End to
        move it to the start or end.
      </p>
      <Reorder.Group axis="y" values={items} onReorder={setItems} aria-label="Tasks" className="space-y-2">
        {items.map((task, index) => (
          <TaskRow
            key={task.id}
            task={task}
            index={index}
            last={items.length - 1}
            helpId={helpId}
            onMove={move}
            onDrop={() => announce(task, index)}
            handleRef={(element) => {
              if (element) handles.current.set(task.id, element);
              else handles.current.delete(task.id);
            }}
          />
        ))}
      </Reorder.Group>
      <p role="status" aria-live="polite" className="sr-only">
        {message}
      </p>
    </div>
  );
}

type TaskRowProps = {
  task: Task;
  index: number;
  last: number;
  helpId: string;
  onMove: (id: string, to: number) => void;
  onDrop: () => void;
  handleRef: (element: HTMLButtonElement | null) => void;
};

function TaskRow({ task, index, last, helpId, onMove, onDrop, handleRef }: TaskRowProps) {
  const controls = useDragControls();
  const reduce = useReducedMotion();

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const to =
      event.key === "ArrowUp"
        ? index - 1
        : event.key === "ArrowDown"
          ? index + 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (to === null) return;
    event.preventDefault();
    onMove(task.id, to);
  }

  return (
    <Reorder.Item
      value={task}
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDrop}
      transition={reduce ? { duration: 0 } : { type: "spring", duration: 0.35, bounce: 0.15 }}
      className="relative flex items-center gap-3 rounded-2xl border bg-background p-3 text-sm"
    >
      <button
        ref={handleRef}
        type="button"
        aria-label={`Reorder ${task.label}`}
        aria-describedby={helpId}
        onPointerDown={(event) => controls.start(event)}
        onKeyDown={onKeyDown}
        className="flex size-9 shrink-0 cursor-grab touch-none items-center justify-center rounded-full text-muted-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <GripVertical size={18} aria-hidden="true" />
      </button>
      <span className="min-w-0 flex-1">{task.label}</span>
    </Reorder.Item>
  );
}
```

What each piece does:

- **Arrow keys on the handle.** The handle already has focus, so it is the natural place for Up, Down, Home and End. `preventDefault` stops the page from scrolling.
- **Refocus after a move.** When a row moves down, React can move that row's DOM node, and a moved node loses focus. The layout effect puts focus back on the same handle before the browser paints, so the user can keep pressing keys.
- **One persistent live region.** The `role="status"` element is always in the DOM and only its text changes. Screen readers announce changes to a region that already exists far more reliably than a region that appears with its text.
- **Announce drops too.** `onDragEnd` reads the position from the latest render, so pointer users with a screen reader hear the same message.
- **Reduced motion.** `useReducedMotion` sets the layout transition to zero, so rows snap into place instead of sliding. The order still changes, only the movement goes.

Move up and Move down buttons are a fine alternative to arrow keys if your users are less keyboard-heavy. They are discoverable without instructions. Keep the live region either way.

## When should you use dnd-kit or pragmatic-drag-and-drop instead?

`Reorder` covers one job well: reordering a single list with nice motion. It is not a general drag and drop react toolkit. Reach for a dedicated library when you need:

- **Dragging between lists**, like a kanban board.
- **Drop targets that aren't list slots**, like dropping a card on a folder.
- **Files or data dragged in from outside the page.**
- **Very long or virtualized lists**, where items outside the viewport aren't rendered.

Two solid options:

- **dnd-kit** is a React drag and drop toolkit (MIT). Its `@dnd-kit/sortable` preset handles sortable lists, and it has keyboard sensors and screen reader announcements built in. A newer `@dnd-kit/react` package is still on 0.x versions, so check its docs for what is stable before you pick it.
- **Pragmatic drag and drop** from Atlassian (Apache-2.0) is framework agnostic and builds on the browser's native drag and drop. It splits into small packages and leaves the visuals to you. Its docs include accessibility guidance, which matters because native drag and drop has no keyboard path on its own.

Both are good. If all you need is one sortable list with motion, `Reorder` plus the code above is less to learn.

## A react sortable list you can install: beUI Sortable List

If you'd rather not maintain the code above, beUI's [Sortable List](https://beui.dev/components/motion/sortable-stack) is the same approach, finished. It is built on Framer Motion's `Reorder` and ships as composable parts:

- `SortableList` holds the items, controlled (`items`, `onItemsChange`) or uncontrolled (`defaultItems`).
- `SortableListGroup`, `SortableListItem`, `SortableListHandle` and `SortableListItemContent` build each row.
- `SortableListUndo` restores the order from before the last drag or key move.
- `useSortableList` gives custom controls `moveItem`, `undo` and `canUndo`.

Keyboard reordering lives on the handle (Up, Down, Home and End), focus follows the moved row, and a polite live region announces "Collect references moved to position 2 of 4." after every drag, key move and undo. Rows snap instead of sliding when reduced motion is on.

```bash
npx shadcn@latest add @beui/sortable-stack
```

```tsx title="priorities.tsx"
"use client";

import {
  SortableList,
  SortableListGroup,
  SortableListHandle,
  SortableListItem,
  SortableListItemContent,
  SortableListUndo,
} from "@/components/motion/sortable-list";

const tasks = [
  { id: "research", title: "Collect references" },
  { id: "design", title: "Explore the visual system" },
  { id: "build", title: "Build the first prototype" },
  { id: "ship", title: "Ship something useful" },
];

export function Priorities() {
  return (
    <SortableList defaultItems={tasks} label="Priorities" getItemLabel={(item) => item.title}>
      {(items) => (
        <>
          <SortableListGroup>
            {items.map((item) => (
              <SortableListItem key={item.id} id={item.id}>
                <SortableListHandle />
                <SortableListItemContent>
                  <p className="text-sm font-medium">{item.title}</p>
                </SortableListItemContent>
              </SortableListItem>
            ))}
          </SortableListGroup>
          <SortableListUndo />
        </>
      )}
    </SortableList>
  );
}
```

For a quick list, skip the parts and pass `renderItem={(item) => item.title}`. The undo button shows by default in that form. Every string, including the announcement, can be translated through the `labels` prop.

Need sortable data instead of a list? beUI's [Table](https://beui.dev/components/motion/table) has sortable headers and column reorder. The rest of the library is on the [components page](https://beui.dev/components/motion).

## FAQ

### Does Framer Motion Reorder work on mobile?

Yes. It uses pointer events, so touch works. Use a drag handle with `touch-action: none` (`touch-none` in Tailwind) so dragging a row doesn't fight page scrolling.

### Can Framer Motion Reorder drag items between two lists?

No. `Reorder` reorders items inside one group. For dragging between lists, use dnd-kit or pragmatic-drag-and-drop.

### How do I save the new order?

`onReorder` gives you the new array on every swap during a drag, so it can fire many times. Save on `onDragEnd` or after a key move instead of on every `onReorder` call.

### Is native HTML drag and drop accessible?

Not by itself. The HTML drag and drop API has no keyboard interaction, so you need to add keyboard moves and announcements whichever library you use.

## Takeaway

React drag and drop for one list is a short job with `Reorder`: a group, items, a handle with `useDragControls`. The work that makes it usable is the keyboard path, the refocus and the live region. Build those in from the start, or install a list that already has them.

Get the [beUI Sortable List](https://beui.dev/components/motion/sortable-stack):

```bash
npx shadcn@latest add @beui/sortable-stack
```
