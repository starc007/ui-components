"use client";
import { CircleUserRound, Folder, House, Layers } from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion as m,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { EASE_OUT } from "@/lib/ease";
import { useDismiss } from "@/lib/hooks/use-dismiss";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMessages } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { clamp, filterHalfWidth, filterOvershoot, rowCenter, smooth } from "./ribbon-dock/geometry";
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
  /** Icon for the section. Default: a house, layers, folder or person, by position. */
  icon?: ReactNode;
};
export type RibbonDockProps = {
  /** Four sections in display order. Defaults to Home, Stacks, Library and Profile. */
  items?: readonly [RibbonDockItem, RibbonDockItem, RibbonDockItem, RibbonDockItem];
  /** Fill from your theme: the primary color, or the page background with a border. Default: primary. */
  tone?: "primary" | "surface";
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
const sectionIcons = [House, Layers, Folder, CircleUserRound];

// The liquid look comes from pairs of springs that chase the same target at
// different speeds, which the shared one-speed tokens can't do. They use stiffness
// and damping, so a change of direction mid-flight keeps its momentum.
const spring = (stiffness: number, damping: number) =>
  ({ type: "spring", stiffness, damping }) as const;
/** The filter row pushes out of the bar and settles with a small overshoot. */
const SPRING_RISE = spring(360, 27);
/** It drains back faster, without a rebound. */
const SPRING_DRAIN = spring(560, 47);
/** The foot of the bridge reaches the next section first. */
const SPRING_FOOT = spring(520, 42);
/** The filter row follows, which leans the neck. */
const SPRING_ROW = spring(150, 19);
/** The leading and trailing edges of the filter highlight. */
const SPRING_LEAD = spring(560, 41);
const SPRING_TAIL = spring(240, 27);

function useTravel(target: number, transition: ReturnType<typeof spring>, instant = false) {
  const reduced = useReducedMotion();
  const value = useMotionValue(target);
  useEffect(() => {
    if (instant || reduced) {
      value.jump(target);
      return;
    }
    const controls = animate(value, target, transition);
    return () => controls.stop();
  }, [target, instant, reduced, value, transition]);
  return value;
}

// A whole word moves as one piece, so spaces and joined scripts keep their shape.
function Word({ label, column }: { label: string; column: number }) {
  const reduced = useReducedMotion();
  return (
    <span className="beui-rd-word" aria-hidden="true">
      <AnimatePresence initial={false}>
        <m.span
          className="beui-rd-line"
          key={label}
          style={{ opacity: 1, filter: "blur(0px)" }}
          exit={{ opacity: 0, filter: reduced ? "blur(0px)" : "blur(3px)" }}
          transition={{ duration: 0.11, ease: EASE_OUT }}
        >
          <span dir="auto" style={{ transitionDelay: `${column * 32}ms` }}>
            {label}
          </span>
        </m.span>
      </AnimatePresence>
    </span>
  );
}

// These are positional controls. Renaming a section or a filter must not remount a focused button.
const sectionSlots = ["first", "second", "third", "fourth"];
const slots = ["start", "middle", "end"];

// The leading edge pulls the trailing edge. Their separation controls
// the stretch of the highlight during travel.
function Selection({ index, labels }: { index: number; labels: readonly string[] }) {
  const lead = useTravel(index, SPRING_LEAD);
  const tail = useTravel(index, SPRING_TAIL);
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
        <div className="beui-rd-color absolute inset-0 rounded-full" />
      </m.div>
      <m.div className="beui-rd-selection absolute inset-0 grid grid-cols-3" style={{ clipPath }}>
        {labels.map((label, i) => (
          <Word key={slots[i]} label={label} column={i} />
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
  const rise = useTravel(open ? 1 : 0, open ? SPRING_RISE : SPRING_DRAIN);
  const target = vertical ? 125 + 250 * index : 185 + 210 * index;
  const center = useTravel(target, SPRING_FOOT, rise.get() < 0.02);
  const lag = useTravel(target, SPRING_ROW, rise.get() < 0.02);
  const row = useTravel(rowCenter(target, vertical), SPRING_ROW, rise.get() < 0.02);
  const optionClip = useTransform(() => {
    const lift = clamp(rise.get()) ** 2;
    if (lift === 1) return "none";
    const inset = (1 - smooth((lift - 0.32) / 0.68)) * 68;
    return `inset(${(1 - lift) * 155}% ${inset}% 0 round 100px)`;
  });
  const bubble = useTransform(
    () =>
      `translate(${(rowCenter(row.get(), vertical) - filterHalfWidth(vertical)) / 10}cqw, ${-filterOvershoot(rise.get(), vertical) / 10}cqw)`,
  );
  const reveal = useTransform(() => smooth((rise.get() - 0.5) / 0.3));
  const [unfolded, setUnfolded] = useState(false);
  useMotionValueEvent(rise, "change", (value) => {
    const ready = value >= 0.6;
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
        "pointer-events-none relative w-full max-w-[340px] [container-type:inline-size]",
        vertical && "aspect-square max-w-[340px] grid place-items-center",
        className,
      )}
    >
      <style>{styles}</style>
      <nav
        ref={root}
        className="beui-ribbon relative select-none"
        data-tone={tone}
        data-vertical={vertical}
        data-open={active !== null}
        aria-label={t("dock")}
        onPointerLeave={(e) => previewWithMouse(e.pointerType, null)}
        onBlur={(e) => {
          // Leaving the window blurs the button but keeps it as the active element.
          if (document.activeElement === e.target) return;
          if (!e.currentTarget.contains(e.relatedTarget)) show(null);
        }}
      >
        <Surface vertical={vertical} center={center} lag={lag} row={row} rise={rise} />
        <div className="beui-rd-bar absolute inset-x-0 bottom-0">
          {sections.map(({ name, icon }, i) => {
            const SectionIcon = sectionIcons[i];
            return (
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
                <span className="beui-rd-icon" aria-hidden="true">
                  {icon ?? <SectionIcon strokeWidth={1.75} />}
                </span>
                <span className="beui-rd-name" aria-hidden="true" dir="auto">
                  {name}
                </span>
              </button>
            );
          })}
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
              data-ready={open && unfolded}
              className="beui-rd-options relative grid h-full grid-cols-3 items-center"
            >
              {section.options.map((option, i) => (
                <Word key={slots[i]} label={option} column={i} />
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
