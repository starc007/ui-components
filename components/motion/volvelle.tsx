"use client";

import { useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import { useDismiss } from "@/lib/hooks/use-dismiss";
import { useHoverCapable } from "@/lib/hooks/use-hover-capable";
import { useMessages } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { Icon } from "./volvelle/icons";
import { styles } from "./volvelle/styles";
import { Wheel } from "./volvelle/wheel";

export { ICONS as volvelleIcons } from "./volvelle/icons";

export const volvelleMessages = {
  trigger: "{name}. Open the wheel",
  question: "Where to?",
  space: "Space",
  menu: "Choose a destination",
  instructions:
    "Left and right select items. Down and up browse actions. Enter chooses. Escape cancels.",
};

export type VolvelleAction = {
  /** Short label around the outer ring. */
  name: string;
  /** Main text in the center, such as a count. */
  value: string;
  /** Short caption below the value. */
  note: string;
};

export type VolvelleItem = {
  /** Unique destination identifier. */
  id: string;
  /** Short label on the wheel and closed button. */
  name: string;
  /** Single keyboard shortcut while the wheel is open. */
  key: string;
  /** Animated SVG layers on a 24-unit grid. Use a preset from volvelleIcons or return a fixed number of layers for progress from 0 to 1. */
  icon: Icon;
  /** Main text in the center when this item is highlighted. */
  value: string;
  /** Short caption below the value. */
  note: string;
  /** Outer ring commands. Pass an empty array for a destination without commands. */
  actions: readonly VolvelleAction[];
};

export type VolvelleProps = {
  /** Destinations in clockwise order. Use short names and two to eight items. */
  items: readonly VolvelleItem[];
  /** Controlled destination ID. */
  value?: string;
  /** Initial destination ID. Default: first item. */
  defaultValue?: string;
  /** Called with the chosen destination and its action, or null for a direct selection. */
  onChoose?: (item: VolvelleItem, action: VolvelleAction | null) => void;
  /** Translations for the trigger, center prompt, shortcut and menu. */
  labels?: Partial<typeof volvelleMessages>;
  /** Classes for the square wheel container. */
  className?: string;
};

export function Volvelle({ items, value, defaultValue, onChoose, labels, className }: VolvelleProps) {
  const host = useRef<HTMLDivElement>(null);
  const wheel = useRef<Wheel | null>(null);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(defaultValue);
  const index = Math.max(
    0,
    items.findIndex((item) => item.id === (value ?? selected)),
  );
  const t = useMessages("volvelle", volvelleMessages, labels);
  const reduced = useReducedMotion();
  const hover = useHoverCapable();
  useDismiss(open, () => wheel.current?.hide(null), host, { focusOutside: true });

  const settings = {
    items,
    t,
    value: index,
    controlled: value !== undefined,
    reduced: !!reduced,
    hover,
  };
  const latest = useRef({ settings, onChoose });
  // The wheel outlives its props: new items or labels update it in place, open or not.
  useLayoutEffect(() => {
    latest.current = { settings, onChoose };
    if (items.length) wheel.current?.update(settings);
  });

  const empty = !items.length;
  useLayoutEffect(() => {
    if (!host.current || empty) return;
    const instance = new Wheel(host.current, {
      ...latest.current.settings,
      onOpen: setOpen,
      onChoose(item, action) {
        if (!latest.current.settings.controlled) setSelected(item.id);
        latest.current.onChoose?.(item, action);
      },
    });
    wheel.current = instance;
    return () => {
      instance.destroy();
      wheel.current = null;
      setOpen(false);
    };
  }, [empty]);

  if (empty) return null;
  return (
    <>
      <style>{styles}</style>
      <div ref={host} className={cn("volvelle", className)} />
    </>
  );
}
