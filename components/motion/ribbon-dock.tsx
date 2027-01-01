"use client";
import {
  AnimatePresence,
  motion as m,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useDismiss } from "@/lib/hooks/use-dismiss";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMessages } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { clamp, filterOffset, smooth } from "./ribbon-dock/geometry";
import { styles } from "./ribbon-dock/styles";
import { Surface } from "./ribbon-dock/surface";

export const ribbonDockMessages = {
  dock: "Navigation",
  filters: "{section} filters",
  home: "Home",
  feed: "Feed",
  recent: "Recent",
  saved: "Saved",
  stacks: "Stacks",
  all: "All",
  shared: "Shared",
  private: "Private",
  library: "Library",
  images: "Images",
  video: "Video",
  profile: "Profile",
  posts: "Posts",
  likes: "Likes",
  about: "About",
};
export type RibbonDockItem = {
  /** Short section name shown beside the icon. */
  name: string;
  /** Three short filter names in display order. */
  options: readonly [string, string, string];
  /** Custom icon in place of the built-in animated glyph. */
  icon?: ReactNode;
};
export type RibbonDockProps = {
  /** Four sections in display order. Defaults to Home, Stacks, Library and Profile. */
  items?: readonly [RibbonDockItem, RibbonDockItem, RibbonDockItem, RibbonDockItem];
  /** Theme colors (primary or surface) or the original black or white finish. Default: primary. */
  tone?: "primary" | "surface" | "black" | "white";
  /** Open filters to the right of a vertical rail. Default: false. */
  vertical?: boolean;
  /** Selected filter index for each section, from zero to two. */
  value?: RibbonDockValue;
  /** Initial filter indices when uncontrolled. Default: [0, 0, 1, 0]. */
  defaultValue?: RibbonDockValue;
  /** Receives all four indices when a filter changes. */
  onChange?: (value: RibbonDockValue) => void;
  /** Receives the section and filter names on activation. */
  onSelect?: (section: string, filter: string) => void;
  /** Override the built-in names and accessible labels. */
  labels?: Partial<typeof ribbonDockMessages>;
  /** Classes for the outer sizing container. */
  className?: string;
};
type FilterIndex = 0 | 1 | 2;
export type RibbonDockValue = readonly [FilterIndex, FilterIndex, FilterIndex, FilterIndex];
function Glyph({ index }: { index: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 28 28"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {
        [
          <g key="home">
            <path d="M3.5 12 13 3.9q1-.9 2 0l9.5 8.1v10q0 2-2 2h-5.3V17q0-1-1-1h-4.4q-1 0-1 1v7H5.5q-2 0-2-2Z" />
            <path className="door" d="M11 16.5 15 18v6l-4-.5Z" fill="currentColor" />
          </g>,
          <g key="layers">
            <path
              className="upper"
              d="m3 11 10-5.6q1-.6 2 0L25 11q1 .6 0 1.2L15 18q-1 .6-2 0L3 12.2q-1-.6 0-1.2Z"
            />
            <path className="lower" d="m3 16.5 10 5.8q1 .6 2 0l10-5.8" />
          </g>,
          <g key="folder">
            <path d="M3 21V6.5q0-2 2-2h5l3.5 3H22q2 0 2 2V21" />
            <path className="sheet" d="M6 16V10h15v6" fill="currentColor" />
            <path className="cover" d="M3 21 3 11h21v10q0 2-2 2H5q-2 0-2-2Z" />
          </g>,
          <g key="profile">
            <circle cx="14" cy="14" r="11.3" />
            <g className="portrait">
              <circle cx="14" cy="11" r="3.7" />
              <path d="M6.6 22.3c2-6.5 12.8-6.5 14.8 0" />
            </g>
          </g>,
        ][index]
      }
    </svg>
  );
}

// The two edges of the lens and the bridge travel at different speeds to stretch on direction changes.
function useTravel(target: number, duration: number, bounce: number, instant = false, delay = 0) {
  const reduced = useReducedMotion();
  const value = useSpring(target, { duration, bounce });
  useEffect(() => {
    if (instant || reduced) value.jump(target);
    else if (delay && value.get() < 0.02) {
      const timer = window.setTimeout(() => value.set(target), delay);
      return () => window.clearTimeout(timer);
    } else value.set(target);
  }, [target, instant, reduced, value, delay]);
  return value;
}

function Letters({ label, column }: { label: string; column: number }) {
  const reduced = useReducedMotion();
  return (
    <span className="beui-rd-word" aria-hidden="true">
      <AnimatePresence initial={false}>
        <m.span
          className="beui-rd-line"
          key={label}
          style={{ opacity: 1, filter: "none" }}
          exit={{ opacity: 0, filter: reduced ? "none" : "blur(2px)" }}
          transition={{ duration: reduced ? 0 : 0.12, ease: "easeOut" }}
        >
          {Array.from(label, (letter, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: The parent is keyed by the entire word, so its letters never reorder.
              key={i}
              style={{ transitionDelay: `${40 + column * 20 + i * 11}ms` }}
            >
              {letter}
            </span>
          ))}
        </m.span>
      </AnimatePresence>
    </span>
  );
}

// These are positional controls. Renaming a section or a filter must not remount a focused button.
const sectionSlots = ["first", "second", "third", "fourth"];
const slots = ["start", "middle", "end"];

// Coordinates are percentages of the lens. Each light has its own path
// and settling time so the colors continue to mix as the lens settles.
const lights = [
  [
    [9, 84],
    [83, 10],
    [33, 105],
  ],
  [
    [74, 5],
    [22, 102],
    [95, 32],
  ],
  [
    [99, 94],
    [4, 10],
    [16, 0],
  ],
] as const;

function ColorLight({ order, index }: { order: number; index: number }) {
  const [left, top] = lights[order][index];
  const x = useTravel(left, 590 + order * 85, 0.16);
  const y = useTravel(top, 760 - order * 75, 0.2);
  const transform = useTransform(() => `translate(${x.get()}%, ${y.get()}%)`);
  return <m.div className="beui-rd-light absolute inset-0" style={{ transform }} />;
}

// The leading edge pulls the trailing edge. Their separation controls
// the stretch of the highlight during travel.
function Selection({ index, labels }: { index: number; labels: readonly string[] }) {
  const lead = useTravel(index, 330, 0.18);
  const tail = useTravel(index, 470, 0.12);
  const clipPath = useTransform(() => {
    const left = Math.min(lead.get(), tail.get());
    const right = Math.max(lead.get(), tail.get());
    return `inset(0 calc(${((2 - right) * 100) / 3}% + var(--lens-inset, 0px)) 0 calc(${(left * 100) / 3}% + var(--lens-inset, 0px)) round 99px)`;
  });
  const filter = useTransform(() => `blur(${Math.abs(lead.get() - tail.get()) * 2.5}px)`);
  const transform = useTransform(() => {
    const distance = Math.abs(lead.get() - tail.get());
    return `translateX(${Math.min(lead.get(), tail.get()) * 100}%) scale(${1 + distance}, ${1 - distance * 0.18})`;
  });
  return (
    <div aria-hidden="true" className="beui-rd-highlight pointer-events-none absolute inset-0">
      <m.div
        className="beui-rd-lens absolute inset-y-0 left-0 w-1/3 origin-left rounded-full"
        style={{ transform, filter }}
      >
        <div className="beui-rd-color absolute inset-0 overflow-hidden rounded-full">
          {lights.map((_, order) => (
            <ColorLight key={slots[order]} order={order} index={index} />
          ))}
        </div>
      </m.div>
      <m.div className="beui-rd-selection absolute inset-0 grid grid-cols-3" style={{ clipPath }}>
        {labels.map((label, i) => (
          <Letters key={slots[i]} label={label} column={i} />
        ))}
      </m.div>
    </div>
  );
}

export function RibbonDock({
  items,
  tone = "primary",
  vertical = false,
  value,
  defaultValue = [0, 0, 1, 0],
  onChange,
  onSelect,
  labels,
  className,
}: RibbonDockProps) {
  const t = useMessages("ribbonDock", ribbonDockMessages, labels);
  const canHover = useHoverCapable();
  const groupId = useId();
  const sections: readonly RibbonDockItem[] = items ?? [
    { name: t("home"), options: [t("feed"), t("recent"), t("saved")] },
    { name: t("stacks"), options: [t("all"), t("shared"), t("private")] },
    { name: t("library"), options: [t("all"), t("images"), t("video")] },
    { name: t("profile"), options: [t("posts"), t("likes"), t("about")] },
  ];
  const root = useRef<HTMLElement>(null);
  const options = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const [last, setLast] = useState(0);
  const [internal, setFilters] = useState<RibbonDockValue>(defaultValue);
  const filters = value ?? internal;
  const active = preview ?? pinned;
  const index = active ?? last;
  const section = sections[index];
  const open = active !== null;
  const rise = useTravel(open ? 1 : 0, 510, 0.12, false, open ? 180 : 0);
  const target = vertical ? 125 + 250 * index : 185 + 210 * index;
  const center = useTravel(target, 340, 0.08, rise.get() < 0.02);
  const lag = useTravel(target, 410, 0.1, rise.get() < 0.02);
  const optionClip = useTransform(() => {
    const lift = clamp(rise.get()) ** 2;
    if (lift === 1) return "none";
    const inset = (1 - smooth((lift - 0.32) / 0.68)) * 68;
    return `inset(${(1 - lift) * 155}% ${inset}% 0 round 100px)`;
  });
  const bubble = useTransform(
    () => `translateX(${filterOffset(center.get(), lag.get(), vertical) / 10}cqw)`,
  );
  const reveal = useTransform(() => smooth((rise.get() - 0.84) / 0.16));
  const [unfolded, setUnfolded] = useState(false);
  useMotionValueEvent(rise, "change", (value) => {
    const ready = value >= 0.91;
    if (ready !== unfolded) setUnfolded(ready);
  });
  // Changing the filter group under keyboard focus would change the action of Enter.
  const previewWithMouse = (pointerType: string, sectionIndex: number | null) => {
    if (canHover && pointerType === "mouse" && !options.current?.querySelector(":focus-visible"))
      show(sectionIndex);
  };
  const show = (i: number | null) => {
    setPreview(i);
    if (i !== null) setLast(i);
    else if (pinned !== null) setLast(pinned);
  };
  const close = () => {
    setPinned(null);
    setPreview(null);
  };
  useDismiss(
    open,
    (reason) => {
      if (reason === "escape" && root.current?.contains(document.activeElement)) {
        root.current.querySelectorAll("button")[index]?.focus();
      }
      close();
    },
    root,
    { focusOutside: true },
  );
  const choose = (i: number, filter = filters[i]) => {
    setPinned(i);
    setLast(i);
    setPreview(null);
    if (filter !== filters[i]) {
      const next: [FilterIndex, FilterIndex, FilterIndex, FilterIndex] = [...filters];
      next[i] = filter;
      if (value === undefined) setFilters(next);
      onChange?.(next);
    }
    onSelect?.(sections[i].name, sections[i].options[filter]);
  };

  return (
    <div
      className={cn(
        "pointer-events-none relative w-full max-w-[460px] [container-type:inline-size]",
        vertical && "aspect-square max-w-[438px] grid place-items-center",
        className,
      )}
    >
      <style>{styles}</style>
      <nav
        ref={root}
        className="beui-ribbon relative select-none"
        data-tone={tone}
        data-filter={filters[index]}
        data-vertical={vertical}
        data-open={active !== null}
        aria-label={t("dock")}
        onPointerLeave={(e) => previewWithMouse(e.pointerType, null)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) show(null);
        }}
      >
        <Surface index={index} vertical={vertical} center={center} lag={lag} rise={rise} />
        <div className="beui-rd-bar absolute inset-x-0 bottom-0">
          {sections.map(({ name }, i) => (
            <button
              type="button"
              key={sectionSlots[i]}
              aria-label={name}
              aria-controls={groupId}
              aria-expanded={i === active}
              data-open={i === active}
              className="absolute top-0 flex h-full items-center"
              style={{
                transform: `translateX(${vertical || active === null ? 25 * i : 21 * i + (i > active ? 16 : 0)}cqw)`,
                width: vertical || active === null ? "25%" : i === active ? "37%" : "21%",
              }}
              onPointerEnter={(e) => previewWithMouse(e.pointerType, i)}
              onFocus={(e) => {
                if (e.currentTarget.matches(":focus-visible")) show(i);
              }}
              onClick={(e) => {
                if (pinned === i && e.detail) return close();
                if (e.detail !== 0) return choose(i);
                // Remove inert before transferring keyboard focus to the selected filter.
                flushSync(() => choose(i));
                options.current?.querySelectorAll("button")[filters[i]]?.focus();
              }}
            >
              {sections[i].icon ?? <Glyph index={i} />}
              <span className="beui-rd-name" aria-hidden="true">
                {name}
              </span>
            </button>
          ))}
        </div>
        <m.div
          className="beui-rd-bubble absolute top-0"
          role="group"
          id={groupId}
          aria-label={t("filters", { section: section.name })}
          inert={active === null}
          style={{ transform: bubble, opacity: reveal }}
        >
          {/* Only clip the paint. The three real buttons stay tappable from the first frame. */}
          <m.div
            className="beui-rd-paint pointer-events-none absolute inset-0"
            aria-hidden="true"
            style={{ clipPath: optionClip }}
          >
            <div
              data-ready={unfolded}
              className="beui-rd-options relative grid h-full grid-cols-3 items-center"
            >
              {section.options.map((option, i) => (
                <Letters key={slots[i]} label={option} column={i} />
              ))}
              <Selection index={filters[index]} labels={section.options} />
            </div>
          </m.div>
          <div ref={options} className="beui-rd-options relative grid h-full grid-cols-3">
            {section.options.map((option, i) => (
              <button
                type="button"
                key={slots[i]}
                aria-label={option}
                className="relative rounded-full"
                aria-pressed={filters[index] === i}
                onClick={() => choose(index, i as FilterIndex)}
              />
            ))}
          </div>
        </m.div>
      </nav>
    </div>
  );
}
