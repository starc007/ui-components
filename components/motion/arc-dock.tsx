"use client";
import { useReducedMotion } from "motion/react";
import { Fragment, type KeyboardEvent, useId, useLayoutEffect, useRef, useState } from "react";
import { useDismiss } from "@/lib/hooks/use-dismiss";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMessages } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { BAR, TABS, third, TOOLS } from "./arc-dock/geometry";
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
export type ArcDockTab = "discover" | "layers" | "messages" | "studio";
export type ArcDockAction = "draft" | "capture" | "voice";
export type ArcDockProps = {
  /** Current destination when controlled by the parent. */
  value?: ArcDockTab;
  /** Initial destination in uncontrolled mode. Default: discover. */
  defaultValue?: ArcDockTab;
  /** Called when a destination is selected. */
  onChange?: (value: ArcDockTab) => void;
  /** Called when a tool in the arc is activated. */
  onAction?: (action: ArcDockAction) => void;
  /** Accessible names for the navigation, buttons and tool group. */
  labels?: Partial<typeof arcDockMessages>;
  /** Classes for the responsive wrapper. */
  className?: string;
};

function along(e: KeyboardEvent<HTMLButtonElement>, row: string) {
  const delta = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
  if (!delta) return;
  const nav = e.currentTarget.closest("nav") as HTMLElement;
  const buttons = Array.from(nav.querySelectorAll<HTMLButtonElement>(row));
  e.preventDefault();
  buttons[(buttons.indexOf(e.currentTarget) + delta + buttons.length) % buttons.length].focus();
}

export function ArcDock({
  value,
  defaultValue = "discover",
  onChange,
  onAction,
  labels,
  className,
}: ArcDockProps) {
  const [selected, setSelected] = useState(defaultValue);
  const current = value ?? selected;
  const [open, setOpen] = useState(false);
  const dock = useRef<HTMLElement>(null);
  const plus = useRef<HTMLButtonElement>(null);
  const tools = useRef<HTMLFieldSetElement>(null);
  const previous = useRef<ArcDockTab | null>(null);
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
    const bar = dock.current as HTMLElement;
    const wrap = bar.parentElement as HTMLElement;
    const fit = () => {
      if (wrap.clientWidth)
        bar.style.setProperty("--arc-scale", String(Math.min(1, wrap.clientWidth / BAR.w)));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(wrap);
    const controller = machine(bar);
    previous.current = null;
    works.current = controller;
    return () => {
      controller.free();
      works.current = null;
      observer.disconnect();
    };
  }, []);
  useLayoutEffect(() => {
    works.current?.choose(current, previous.current === null || reduced);
    previous.current = current;
  }, [current, reduced]);
  useLayoutEffect(() => {
    works.current?.open(open, reduced);
  }, [open, reduced]);
  const tab = ({ id }: (typeof TABS)[number]) => (
    <button
      key={id}
      type="button"
      className="arc-tile"
      data-tab={id}
      aria-label={t(id)}
      aria-current={id === current ? "page" : undefined}
      onPointerDown={(e) => works.current?.hold(id, { x: e.clientX, y: e.clientY })}
      onPointerUp={() => works.current?.hold(id)}
      onPointerLeave={() => works.current?.hold(id)}
      onPointerCancel={() => works.current?.hold(id)}
      onKeyDown={(e) => along(e, "[data-tab]")}
      onClick={(e) => {
        if (open) close();
        if (value === undefined) setSelected(id);
        if (e.detail && !reduced) works.current?.touch(id);
        onChange?.(id);
      }}
    >
      <span className="arc-drop" aria-hidden="true" />
      <span className="arc-light" aria-hidden="true">
        <i />
        <b className="arc-dent" />
      </span>
      <span className="arc-sunk" aria-hidden="true" />
      <Icon id={id} />
    </button>
  );
  return (
    <div className={cn("arc", className)}>
      <style>{styles}</style>
      <nav
        className="arc-dock"
        ref={dock}
        aria-label={t("dock")}
        onPointerMove={(e) => {
          if (hover && e.pointerType === "mouse") works.current?.look({ x: e.clientX, y: e.clientY });
        }}
        onPointerLeave={() => works.current?.look(null)}
      >
        <Surface />
        <div className="arc-side">{TABS.slice(0, 2).map(tab)}</div>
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
            <Fragment key={id}>
              <button
                type="button"
                className="arc-tool"
                data-tool={id}
                aria-label={t(id)}
                style={{ clipPath: third(at) }}
                disabled={!open}
                onPointerEnter={(e) => {
                  if (hover && e.pointerType === "mouse") works.current?.point(i);
                }}
                onPointerLeave={() => {
                  works.current?.point(-1);
                  works.current?.press(false);
                }}
                onPointerDown={() => {
                  works.current?.point(i);
                  works.current?.press(true);
                }}
                onPointerCancel={() => {
                  works.current?.point(-1);
                  works.current?.press(false);
                }}
                onFocus={() => works.current?.point(i, true)}
                onBlur={() => works.current?.point(-1)}
                onClick={() => {
                  close();
                  onAction?.(id);
                }}
                onKeyDown={(e) => along(e, "[data-tool]")}
              />
              <span data-rider={at}>
                <Icon id={id} />
              </span>
            </Fragment>
          ))}
        </fieldset>
        <div className="arc-side">{TABS.slice(2).map(tab)}</div>
      </nav>
    </div>
  );
}
