"use client";
import { useReducedMotion } from "motion/react";
import {
  type ComponentPropsWithRef,
  Fragment,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useDismiss } from "@/lib/hooks/use-dismiss";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMessages } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { TABS, third, TOOLS } from "./arc-dock/geometry";
import { Icon } from "./arc-dock/icons";
import { machine } from "./arc-dock/motion";
import { styles } from "./arc-dock/styles";
import { Surface } from "./arc-dock/surface";

export const arcDockMessages = {
  dock: "Dock",
  create: "Create",
  close: "Close",
  discover: "Discover",
  layers: "Layers",
  messages: "Messages",
  studio: "Studio",
  draft: "Draft",
  capture: "Capture",
  voice: "Voice",
};
export type ArcDockAction = {
  /** Unique ID passed to onAction. */
  id: string;
  /** Accessible name of the tool. */
  label: string;
  /** Decorative icon for the tool. */
  icon: ReactNode;
};
export type ArcDockItem = {
  /** Unique destination ID used by value and onChange. */
  id: string;
  /** Accessible name of the destination. */
  label: string;
  /** Decorative icon for the page. */
  icon: ReactNode;
  /** Render a link instead of a button. */
  href?: string;
};

/** Exactly four destinations, from left to right. */
export type ArcDockItems = readonly [ArcDockItem, ArcDockItem, ArcDockItem, ArcDockItem];
/** Exactly three tools, from left to right. */
export type ArcDockActions = readonly [ArcDockAction, ArcDockAction, ArcDockAction];

export type ArcDockProps = {
  /** Four destinations from left to right, with distinct IDs. Omit for the built-in pages. */
  items?: ArcDockItems;
  /** Three tools from left to right, with distinct IDs. Omit for the built-in actions. */
  actions?: ArcDockActions;
  /** Controlled destination ID. An ID that is not in the dock selects nothing. */
  value?: string;
  /** Initial destination ID. Defaults to the first item. */
  defaultValue?: string;
  /** Called on a normal selection. Modified link clicks keep native browser behavior. */
  onChange?: (value: string) => void;
  /** Render your router's Link for items with an href, spreading these props onto it. Default: a native link. */
  renderLink?: (props: ComponentPropsWithRef<"a">) => ReactElement;
  /** Called with the selected action ID. */
  onAction?: (action: string) => void;
  /** Accessible names for the navigation, buttons and tool group. */
  labels?: Partial<typeof arcDockMessages>;
  /** Classes for the responsive wrapper. */
  className?: string;
};

function along(e: KeyboardEvent<HTMLElement>, row: string) {
  const delta = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
  if (!delta) return;
  const nav = e.currentTarget.closest("nav") as HTMLElement;
  const buttons = Array.from(nav.querySelectorAll<HTMLElement>(row));
  e.preventDefault();
  buttons[(buttons.indexOf(e.currentTarget) + delta + buttons.length) % buttons.length].focus();
}

function validSlots(slots: readonly ArcDockAction[] | undefined, size: number) {
  if (slots === undefined) return true;
  return (
    Array.isArray(slots) &&
    slots.length === size &&
    Array.from(slots).every(
      (slot) =>
        typeof slot?.id === "string" &&
        slot.id.trim() &&
        typeof slot.label === "string" &&
        slot.label.trim() &&
        slot.icon != null,
    ) &&
    new Set(slots.map((slot) => slot.id)).size === size
  );
}

export function ArcDock(props: ArcDockProps) {
  const { items, actions } = props;
  if (!validSlots(items, TABS.length) || !validSlots(actions, TOOLS.length)) return null;
  return <Dock {...props} />;
}

function Dock({
  items,
  actions,
  value,
  defaultValue,
  onChange,
  renderLink,
  onAction,
  labels,
  className,
}: ArcDockProps) {
  // Rebind the animation when nodes change or move, not when their labels change.
  const layout = JSON.stringify([
    !!renderLink,
    items?.map((item) => [item.id, !!item.href]),
    actions?.map((action) => action.id),
  ]);
  const pages = items ?? TABS;
  const [selected, setSelected] = useState(defaultValue ?? pages[0].id);
  // -1 when the controlled page is not in the dock, so nothing reads as selected.
  const current = pages.findIndex((item) => item.id === (value ?? selected));
  if (current < 0 && value === undefined) setSelected(pages[0].id);
  const focused = useRef<HTMLElement | null>(null);
  /** The tool a pointer went down on, which can move on before the click. */
  const pressed = useRef<number | null>(null);
  const [open, setOpen] = useState(false);
  const dock = useRef<HTMLElement>(null);
  const plus = useRef<HTMLButtonElement>(null);
  const tools = useRef<HTMLFieldSetElement>(null);
  const previous = useRef<{ layout: string; current: number; open: boolean; reduced: boolean } | null>(
    null,
  );
  const works = useRef<ReturnType<typeof machine> | null>(null);
  const preference = useReducedMotion();
  const [reduced, setReduced] = useState(!!preference);
  const hover = useHoverCapable();
  const group = useId();
  const t = useMessages("arcDock", arcDockMessages, labels);
  function close() {
    if (tools.current?.contains(document.activeElement)) plus.current?.focus({ preventScroll: true });
    works.current?.point(-1);
    works.current?.press(false);
    setOpen(false);
  }
  useDismiss(open, close, dock, { focusOutside: true });
  useLayoutEffect(() => {
    // Motion reads the preference on mount. Follow later OS changes too.
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    media.addEventListener("change", update);
    update();
    return () => media.removeEventListener("change", update);
  }, []);
  useLayoutEffect(() => {
    return () => {
      works.current?.free();
      works.current = null;
      previous.current = null;
    };
  }, []);
  useLayoutEffect(() => {
    const last = previous.current;
    const rebind = layout !== last?.layout;
    if (rebind) {
      works.current?.free();
      const bar = dock.current as HTMLElement;
      works.current = machine(bar, open);
      // A link can become a button, or a focused destination can disappear.
      const target = focused.current;
      if (target && document.activeElement === document.body) {
        const replacement = Array.from(bar.querySelectorAll<HTMLElement>("[data-tab]")).find(
          (page) => page.dataset.tab === target.dataset.tab,
        );
        (replacement ?? plus.current)?.focus({ preventScroll: true });
      }
    }
    if (rebind || last.current !== current || last.reduced !== reduced)
      works.current?.choose(current, rebind || reduced);
    if (rebind || last.open !== open || last.reduced !== reduced) works.current?.open(open, reduced);
    previous.current = { layout, current, open, reduced };
  }, [layout, current, open, reduced]);
  function tab(index: number) {
    const preset = TABS[index].id;
    const item = items?.[index];
    const id = item?.id ?? preset;
    const shared = {
      className: "arc-tile",
      "data-tab": id,
      "aria-label": item?.label ?? t(preset),
      "aria-current": index === current ? ("page" as const) : undefined,
      onPointerDown: (e: PointerEvent) => works.current?.hold(index, { x: e.clientX, y: e.clientY }),
      onPointerUp: () => works.current?.hold(index),
      onPointerLeave: () => works.current?.hold(index),
      onPointerCancel: () => works.current?.hold(index),
      onKeyDown: (e: KeyboardEvent<HTMLElement>) => along(e, "[data-tab]"),
      onClick: (e: MouseEvent) => {
        if (item?.href && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)) return;
        if (open) close();
        if (value === undefined) setSelected(id);
        if (e.detail && !reduced) works.current?.touch(index);
        onChange?.(id);
      },
      children: (
        <>
          <span className="arc-drop" aria-hidden="true" />
          <span className="arc-light" aria-hidden="true">
            <i />
            <b className="arc-dent" />
          </span>
          <span className="arc-sunk" aria-hidden="true" />
          {item ? (
            <span className="arc-custom" aria-hidden="true">
              {item.icon}
            </span>
          ) : (
            <Icon id={preset} selected={index === current} />
          )}
        </>
      ),
    };
    if (!item?.href) return <button key={id} type="button" {...shared} />;
    const link = { ...shared, href: item.href };
    return <Fragment key={id}>{renderLink ? renderLink(link) : <a {...link} />}</Fragment>;
  }
  return (
    <div className={cn("arc", className)}>
      <style>{styles}</style>
      <nav
        className="arc-dock"
        ref={dock}
        aria-label={t("dock")}
        onFocusCapture={(e) => {
          focused.current = e.target;
        }}
        onBlurCapture={() => {
          focused.current = null;
        }}
        onKeyDownCapture={() => {
          // A press dragged off its tool never clicks, so it ends here.
          pressed.current = null;
        }}
        onPointerMove={(e) => {
          if (hover && e.pointerType === "mouse") works.current?.look({ x: e.clientX, y: e.clientY });
        }}
        onPointerLeave={() => works.current?.look(null)}
      >
        <Surface />
        <div className="arc-side">{[0, 1].map(tab)}</div>
        <button
          type="button"
          ref={plus}
          className="arc-plus"
          aria-expanded={open}
          aria-controls={group}
          aria-label={t(open ? "close" : "create")}
          onClick={() => (open ? close() : setOpen(true))}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M12 5.4V18.6M5.4 12H18.6" />
          </svg>
        </button>
        <fieldset
          id={group}
          ref={tools}
          aria-label={t("create")}
          aria-hidden={!open}
          inert={!open}
          className="arc-tools"
        >
          {TOOLS.map(({ id, at }, i) => (
            <Fragment key={actions?.[i].id ?? id}>
              <button
                type="button"
                className="arc-tool"
                data-tool={actions?.[i].id ?? id}
                aria-label={actions?.[i].label ?? t(id)}
                style={{ clipPath: third(at) }}
                disabled={!open}
                onPointerEnter={(e) => {
                  if (hover && e.pointerType === "mouse") works.current?.point(i);
                }}
                onPointerLeave={() => {
                  works.current?.point(-1);
                  works.current?.press(false);
                }}
                onPointerDown={(e) => {
                  const tool = works.current?.toolAt({ x: e.clientX, y: e.clientY }, i) ?? i;
                  pressed.current = tool;
                  works.current?.point(tool);
                  works.current?.press(true);
                }}
                onPointerCancel={() => {
                  pressed.current = null;
                  works.current?.point(-1);
                  works.current?.press(false);
                }}
                onFocus={() => {
                  // Focus from the keyboard lands the tools at once. A press leaves the sweep alone.
                  if (pressed.current === null) works.current?.point(i, true);
                }}
                onBlur={() => works.current?.point(-1)}
                onClick={() => {
                  const tool = pressed.current ?? i;
                  pressed.current = null;
                  close();
                  onAction?.(actions?.[tool].id ?? TOOLS[tool].id);
                }}
                onKeyDown={(e) => along(e, "[data-tool]")}
              />
              <span data-rider="" aria-hidden="true">
                {actions ? <span className="arc-custom">{actions[i].icon}</span> : <Icon id={id} />}
              </span>
            </Fragment>
          ))}
        </fieldset>
        <div className="arc-side">{[2, 3].map(tab)}</div>
      </nav>
    </div>
  );
}
