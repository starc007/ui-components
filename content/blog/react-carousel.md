---
title: "React Carousel With Framer Motion (With Code)"
description: "Build a React carousel with Framer Motion: drag and swipe with velocity snapping, prev and next buttons, arrow keys, ARIA labels, autoplay and reduced motion."
publishedAt: 2026-12-19
tags: react, framermotion, animation, accessibility
product: beui
draft: false
devto: https://dev.to/saurra3h/react-carousel-with-framer-motion-with-code-1odl
medium: https://saurra3h.medium.com/react-carousel-with-framer-motion-with-code-0cc8a88eebe8
---

Most react carousel code breaks in the same places. The swipe feels sticky, a flick doesn't move a slide, and screen readers hear a pile of images with no order.

This post builds one with Framer Motion that gets those right: a track of slides, prev and next buttons, drag with snapping that respects how hard you flicked, arrow keys, the WAI-ARIA carousel pattern and reduced motion. Then it covers the no-JS option, a library option, and the carousels you can install from beUI.

## What does a React carousel component need?

A short list before any code:

- **A track** that holds every slide in a row and moves with one `transform`.
- **Prev and next buttons**, real `<button>` elements with labels.
- **Drag and swipe** that snaps to the nearest slide, and treats a fast short flick like a long drag.
- **Arrow keys** while focus is inside the carousel.
- **Labels**: the container announces itself as a carousel, each slide as "2 of 5".
- **A pause button** if it autoplays.
- **Reduced motion**: no sliding spring for people who turned motion off.

## The slide track and the snap

The trick is one motion value, `x`, that both the drag and the buttons write to. A drag moves it directly. When the drag ends, we pick a slide and animate `x` to it with a spring, passing the drag velocity in so the motion continues from your finger instead of restarting.

To pick the slide, project where the flick would land: the drag distance plus a fraction of the velocity. A slow 80px drag stays put. A quick 40px flick at 900px/s moves one slide.

## Build a React carousel with Framer Motion

This runs with React 19, `motion` 12 and Tailwind 4.

```tsx title="carousel.tsx"
"use client";

import { animate, motion, type PanInfo, useMotionValue, useReducedMotion } from "motion/react";
import { type FocusEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";

export type Slide = { id: string; src: string; alt: string };

const SPRING = { type: "spring", stiffness: 320, damping: 36 } as const;

export function Carousel({ slides, label, autoplay = false }: { slides: Slide[]; label: string; autoplay?: boolean }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(autoplay);
  const [hovered, setHovered] = useState(false);
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const last = slides.length - 1;

  // Measure the viewport so one slide is one width.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Keep the track in place on resize, without animating.
  useEffect(() => {
    x.set(-index * width);
  }, [width]); // eslint-disable-line react-hooks/exhaustive-deps

  // No autoplay for people who asked for less motion.
  useEffect(() => {
    if (reduce) setPlaying(false);
  }, [reduce]);

  function goTo(next: number, velocity = 0) {
    const clamped = Math.max(0, Math.min(last, next));
    setIndex(clamped);
    const target = -clamped * width;
    if (reduce) x.set(target);
    else animate(x, target, { ...SPRING, velocity });
  }

  // Autoplay wraps around, and stops while the pointer is over the carousel.
  useEffect(() => {
    if (!playing || hovered) return;
    const id = setInterval(() => goTo(index === last ? 0 : index + 1), 5000);
    return () => clearInterval(id);
  });

  function onDragEnd(_event: unknown, info: PanInfo) {
    const projected = info.offset.x + info.velocity.x * 0.2;
    const threshold = width / 3;
    let next = index;
    if (projected < -threshold) next = index + 1;
    if (projected > threshold) next = index - 1;
    goTo(next, info.velocity.x);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowRight") goTo(index + 1);
    if (event.key === "ArrowLeft") goTo(index - 1);
  }

  // Keyboard focus inside stops rotation for good, per the APG pattern.
  function onFocus(event: FocusEvent) {
    if (event.target.matches(":focus-visible")) setPlaying(false);
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={onKeyDown}
      onFocus={onFocus}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative w-full"
    >
      <div className="mb-3 flex items-center gap-2">
        {autoplay && (
          <button type="button" onClick={() => setPlaying((p) => !p)} className="h-9 rounded-full border px-4 text-sm">
            {playing ? "Pause slides" : "Play slides"}
          </button>
        )}
        <button type="button" onClick={() => goTo(index - 1)} disabled={index === 0} aria-label="Previous slide" className="size-9 rounded-full border">
          ‹
        </button>
        <button type="button" onClick={() => goTo(index + 1)} disabled={index === last} aria-label="Next slide" className="size-9 rounded-full border">
          ›
        </button>
      </div>

      <div ref={viewportRef} className="overflow-hidden rounded-2xl">
        <motion.div
          aria-live={playing ? "off" : "polite"}
          aria-atomic="false"
          className="flex touch-pan-y"
          style={{ x }}
          drag="x"
          dragConstraints={{ left: -last * width, right: 0 }}
          dragElastic={0.12}
          dragMomentum={false}
          onDragEnd={onDragEnd}
        >
          {slides.map((slide, i) => (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${slides.length}`}
              inert={i !== index}
              className="w-full shrink-0"
            >
              <img src={slide.src} alt={slide.alt} draggable={false} className="aspect-video w-full object-cover" />
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
```

A few details that matter:

- **`dragMomentum={false}`** turns off Framer Motion's own inertia, because we run our own snap spring. Two would fight.
- **`velocity` on the spring** keeps a flick feeling continuous. Without it, the track stops dead and restarts.
- **`touch-pan-y`** lets the page still scroll vertically when a finger lands on the carousel.
- **`draggable={false}`** on images stops the browser's native image drag from stealing the gesture.
- **`inert`** on the slides you can't see keeps Tab from landing on a link in a hidden slide. React 19 accepts it as a boolean.

## How do you make a React carousel accessible?

The [WAI-ARIA carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/) is short, and the code above follows it:

- The container has `aria-roledescription="carousel"` and a label that doesn't repeat the word "carousel".
- Each slide is `role="group"` with `aria-roledescription="slide"`. Without a unique name, a number and set size like "3 of 10" works.
- Prev, next and the rotation control are native buttons.
- If the carousel autoplays, the rotation control comes first in the tab order. Rotation stops on hover, and stops when keyboard focus enters, and only starts again when the user presses play.
- The wrapper around the slides can use `aria-live="polite"` when it isn't rotating and `"off"` when it is, so screen readers aren't interrupted every five seconds.

Arrow keys are not part of the basic pattern, but they cost nothing and keyboard users reach for them.

## React carousel animation and reduced motion

`useReducedMotion()` returns `true` when the OS setting is on. In that case the carousel jumps to the slide with `x.set()` instead of a spring, and autoplay starts off. Dragging still works, because the user moves it directly. The global CSS media query can't stop a JS spring, so the hook is the part that does the work.

## Can you build a React slider with CSS scroll-snap?

Yes, and for a plain row of cards it's often the right call. A scroll container with `scroll-snap-type: x mandatory` and `scroll-snap-align: start` on each child gives you native touch scrolling, momentum and snapping with zero JavaScript:

```tsx title="snap-row.tsx"
export function SnapRow({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-2">
      {children}
    </div>
  );
}
```

Give each child `snap-start shrink-0`. Prev and next buttons can call `scrollBy({ left: el.clientWidth })`. What you give up is control over the spring and the snap logic, and mouse drag on desktop isn't built in.

## Should you use a carousel library like Embla?

If you need loops, variable slide widths, plugins and wide browser testing, use a library. [Embla Carousel](https://www.embla-carousel.com/) is MIT licensed, has a React package (`embla-carousel-react`) with a `useEmblaCarousel` hook, and an autoplay plugin. It's also what the shadcn/ui carousel is built on. Write your own when you want the motion to match the rest of a Framer Motion app, or need something a library doesn't do.

## Carousels you can install from beUI

[beUI](https://beui.dev) has a few components in this space, built on the same Framer Motion and Tailwind setup.

### Cylinder Carousel

[Cylinder Carousel](https://beui.dev/components/motion/cylinder-carousel) lines items on the inside (or outside) of a cylinder. You drag, scroll or arrow-key to roll it, it snaps to the nearest item, and reduced motion drops the glide.

```bash
npx shadcn@latest add @beui/cylinder-carousel
```

```tsx title="gallery.tsx"
import { CylinderCarousel } from "@/components/motion/cylinder-carousel";

export function Gallery({ covers }: { covers: { id: string; src: string; alt: string }[] }) {
  return (
    <CylinderCarousel variant="concave" itemSize={230} height={310}>
      {covers.map((cover) => (
        <img key={cover.id} src={cover.src} alt={cover.alt} className="h-full w-full rounded-full object-cover" />
      ))}
    </CylinderCarousel>
  );
}
```

Other props: `onIndexChange`, `visibleItems`, `snap`, `autoRotate`, `autoRotateSpeed`, `defaultIndex` and `dragSpeed`.

### Marquee

For logos or testimonials that scroll on their own, a [Marquee](https://beui.dev/components/motion/marquee) is a better fit than a carousel. It loops, pauses on hover, and fades its edges.

```bash
npx shadcn@latest add @beui/marquee
```

```tsx title="logos.tsx"
import { Marquee } from "@/components/motion/marquee";

export function Logos({ names }: { names: string[] }) {
  return (
    <Marquee speed={25} direction="left">
      {names.map((name) => (
        <div key={name} className="rounded-full border px-6 py-3 text-sm">{name}</div>
      ))}
    </Marquee>
  );
}
```

### Image Viewer

When the carousel is really a photo gallery, the [Image Viewer](https://beui.dev/components/motion/image-viewer) opens a thumbnail into a full-size lightbox with swipe and keyboard navigation, zoom and pan. It's composable: `ImageViewer`, `ImageViewerGallery`, `ImageViewerThumbnail`, `ImageViewerContent`, plus `ImageViewerPrevious`, `ImageViewerNext`, `ImageViewerCounter` and `ImageViewerCaption`.

```bash
npx shadcn@latest add @beui/morphing-lightbox
```

## FAQ

### How do I make a React carousel swipeable?

Put the track on a `motion.div` with `drag="x"`, read `info.offset.x` and `info.velocity.x` in `onDragEnd`, and animate to the nearest slide. Add `touch-pan-y` so vertical page scroll still works.

### What is the difference between a React carousel and a React slider?

People use both words for a row of slides. "Slider" also means a range input for picking a value, which is a different component with `role="slider"`.

### Should a carousel autoplay?

Usually not. If it does, add a visible pause button first in the tab order, and stop rotation on hover and on keyboard focus.

## Takeaway

A good carousel is one motion value, a snap that reads velocity, and labels that say where you are. Build that once and the animation is the easy part.

For a ready-made one, browse the [beUI components](https://beui.dev/components/motion) and install:

```bash
npx shadcn@latest add @beui/cylinder-carousel
```
