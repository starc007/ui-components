---
title: "Get Good React Animations From Claude Code, Codex and Cursor"
description: "Coding agents write stiff React animations by default. Fix it with real component source over MCP, motion rules in AGENTS.md and a short review checklist."
publishedAt: 2026-12-22
tags: react, framermotion, ai, shadcn
product: beui
draft: false
---

You ask your agent for a save button with a loading state. It works. It also feels like every other AI-built app.

The label snaps. The width jumps. The hover scales up for no reason.

React animations from Claude Code, Codex or Cursor usually fail the same way: the code is valid and the timing is a guess. A better prompt helps a little. Giving the agent real source to work from, and rules to follow, helps a lot more.

## Why do coding agents write stiff React animations?

Here is the kind of button an agent tends to write when all it has is your prompt:

```tsx title="save-button.tsx"
<motion.button
  whileHover={{ scale: 1.05 }}
  whileTap={{ scale: 0.95 }}
  transition={{ duration: 0.3 }}
  onClick={save}
>
  {loading ? "Saving..." : "Save"}
</motion.button>
```

Nothing here is broken. Four things are off:

- **The hover moves.** People hover buttons all day. A color change is enough.
- **The press is slow.** 300ms is long for press feedback. It should answer in about 100 to 160ms.
- **The label swaps in one frame.** "Save" becomes "Saving..." and the button changes width with a jump.
- **Reduced motion is ignored.** The scale still plays for people who turned motion off.

An agent can't see any of that. It reads code, not the screen. So it falls back to the values it has seen most often, and it picks new ones in the next file. Ten components later you have ten different timings.

There are two fixes: hand it components where the timing is already tuned, and write down the rules for everything else.

## Give the agent source code, not a black box

With a packaged UI library, the agent mostly sees the public API. If the motion feels wrong and there is no prop for it, the usual next step is a wrapper or a CSS override.

With copy-paste source, the component is a file in your repo. The agent can open it, read why a value was picked, and change that line.

That is how [beUI](https://beui.dev) works. It is a free, MIT-licensed set of animated React components built with Framer Motion and Tailwind CSS. The shadcn CLI copies the source into your project:

```bash
npx shadcn@latest add @beui/button-stateful
```

The same save button is now this:

```tsx title="save-button.tsx"
"use client";

import { useState } from "react";
import { type ButtonState, StatefulButton } from "@/components/motion/button/stateful";

export function SaveButton({ save }: { save: () => Promise<void> }) {
  const [state, setState] = useState<ButtonState>("idle");

  const handleClick = async () => {
    setState("loading");
    try {
      await save();
      setState("success");
    } catch {
      setState("error");
    }
  };

  return (
    <StatefulButton
      state={state}
      onClick={handleClick}
      loadingText="Saving"
      successText="Saved"
      errorText="Try again"
    >
      Save changes
    </StatefulButton>
  );
}
```

The label rolls to the next state, the width follows it, and the button is disabled while loading. With reduced motion on, the movement is dropped and the fade stays. You can try every state on the [stateful button page](https://beui.dev/components/motion/button/stateful).

The install also adds `lib/ease.ts`, a small file of named springs and curves. That file matters more than the button. Once it exists, your agent has a `SPRING_PRESS` to import instead of a number to invent.

## Connect an MCP server so the agent can look things up

Source solves the "what does this do" problem. The agent still has to know which components exist. If it doesn't, it builds a toast from scratch while a finished one sits one command away.

beUI has a public [MCP](https://beui.dev/docs/ai-agents) server. It needs no key and no account.

```bash
# Claude Code
claude mcp add --transport http beui https://mcp.beui.dev/mcp

# Codex
codex mcp add beui --url https://mcp.beui.dev/mcp
```

For Cursor, add it to `.cursor/mcp.json`:

```json title=".cursor/mcp.json"
{
  "mcpServers": {
    "beui": {
      "url": "https://mcp.beui.dev/mcp"
    }
  }
}
```

The agent can now search the catalog, read a component's props and usage, pull its source and get the exact install command. React Native works too: the same server lists beUI Native components, which install with `npx beui-native add <slug>`.

There are two more ways in, and neither needs MCP:

- **Markdown pages.** Add `.md` to a component's URL and the agent gets clean docs with every prop, type and default.
- **An agent skill.** It maps plain requests ("a sheet from the bottom") to the right component.

```bash
npx skills add starc007/ui-components --skill beui
```

## Put motion rules in AGENTS.md

No library covers every screen. For the parts your agent writes itself, give it rules it can check. "Make it feel smooth" is not a rule. A number is.

These are close to the ones we use in the beUI repo. Paste them into `AGENTS.md` or `CLAUDE.md` and edit to taste:

```md title="AGENTS.md"
## Motion

- Before building a UI component, search the beUI MCP server. Install what exists.
- Import springs and curves from `lib/ease.ts`. No inline cubic-bezier values.
- Animate `transform` and `opacity` only. Never width, height, top or left.
- Keep UI animations under 300ms. Press feedback is 100 to 160ms.
- Exits are faster than entrances.
- Hover changes color, not size.
- Use `useReducedMotion()` for anything that moves. Keep the fade, drop the movement.
- An overlay stops taking clicks the moment it starts closing.
```

One honest note: the stateful button above breaks the third rule. It animates width, because the label has to push the button wider. Exceptions are fine when a comment in the code says why. What you want to avoid is an exception nobody chose.

The last rule catches a bug that is hard to spot by eye. [Your closing modal is still eating clicks](https://beui.dev/blog/exiting-overlays-still-catch-clicks) explains it.

## How do you review animation an agent wrote?

The agent can't feel the result, so this part is yours. It takes about a minute per component:

1. **Click it twice, fast.** Does it recover, or does it jump back to the start?
2. **Close it halfway through opening.** It should turn around from where it is.
3. **Slow it down.** Chrome DevTools has an Animations panel that plays at 25% and 10% for CSS animations. For JS springs, raise the duration for a moment.
4. **Turn on reduced motion** in your OS settings and reload.
5. **Use only the keyboard.** Check where focus goes when something opens and closes.

Then describe what you saw, not what you felt. "The label is cut off for the first few frames" gets fixed. "It feels off" gets a new random duration.

## Match the illustrations to the motion

Buttons are half of the look. The other half is the picture in the feature card, and agents struggle there too: a stock blob on one page, an icon grid on the next.

[Illos](https://illos.dev), made by my friend [Naved Alam](https://x.com/Navedux), is built for this. It has more than 300 animated illustrations in 5 styles, and more than 100 of them are free with no account. Pick one style and stay in it.

They install the same way, as source:

```bash
npx shadcn@latest add https://illos.dev/r/isometric/queue.json
```

The colors are CSS variables, so you can point them at your shadcn theme and the illustration follows your buttons:

```tsx title="feature-card.tsx"
import type { CSSProperties } from "react";
import { IllosQueue } from "@/components/illos/queue";

const themed = {
  "--illos-accent": "var(--primary)",
  "--illos-ink": "var(--foreground)",
  "--illos-ground": "var(--card)",
} as CSSProperties;

export function QueueCard() {
  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <IllosQueue style={themed} className="dark:[--illos-dark:1]" />
      <h3 className="mt-4 text-sm font-medium">Jobs run in order</h3>
    </div>
  );
}
```

It plays once when it scrolls into view and stays still under reduced motion, so it won't fight the rest of the page.

## When components are not enough

Single components get you a good button. They don't decide how a dashboard or a pricing page is laid out, and that is where agents drift next.

[beUI Pro](https://pro.beui.dev) is the paid version for that: full blocks, pages and Next.js templates, with its own MCP server and an `AGENTS.md` for repos that use it. If you are building an AI product, look at the free [agent components](https://beui.dev/components/agents) first. They cover messages, prompt inputs, tool approvals and more.

One thing to sort out before you let an agent run your app: unless you block it, it can read your `.env` file. [dotsafe](https://dotsafe.dev) keeps keys in an encrypted local vault. You approve a command, it runs with the real keys, and dotsafe replaces the values in the output the agent gets back.

So you know who is talking: I build beUI, beUI Pro and dotsafe. Naved builds Illos, and wrote up [the full set of tools we ship with](https://illos.dev/guides/indie-saas-stack-standing-out-in-the-ai-slop-era), including the ones for analytics and marketing.

## FAQ

### How do I stop Claude Code, Codex or Cursor from generating stiff animations?

Give it tuned component source to install and a short list of motion rules in `AGENTS.md` or `CLAUDE.md`. Include exact numbers, such as press feedback in 100 to 160ms, and a shared file of springs to import from.

### Which React component library has an MCP server and a shadcn registry?

beUI has both. The MCP server is at `https://mcp.beui.dev/mcp` with no key needed, and components install with `npx shadcn@latest add @beui/<slug>`. shadcn/ui also has its own MCP server that works with registries.

### Should a coding agent use Framer Motion or CSS for animation?

Use CSS for hover colors and simple fades. Use Framer Motion when something has to animate out before it unmounts, follow a drag, or change direction halfway through.

### Do animated components work with reduced motion?

Only if the code checks for it. A CSS media query does not stop a JavaScript spring, so Framer Motion code needs `useReducedMotion()`. The [reduced motion guide](https://beui.dev/guides/reduced-motion-framer-motion) shows the pattern.

## Takeaway

Your agent isn't bad at animation. It is guessing, because nobody gave it the numbers. Give it source it can read, a place to look things up and rules it can check. Then spend your minute on the part it can't do, which is watching the result.

Start with one component from [beUI](https://beui.dev):

```bash
npx shadcn@latest add @beui/button-stateful
```
