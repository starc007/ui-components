"use client";

import { BorderBeam, type BorderBeamProps } from "border-beam";
import { useReducedMotion } from "motion/react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * BorderBeam in the site's theme. The prerendered HTML can't know the
 * visitor's theme or motion setting, so the first client render matches it (a
 * still dark beam) and the real values apply right after hydration. Don't use
 * the package's `theme="auto"`: it reads the system theme while hydrating,
 * which breaks hydration for light systems.
 */
export function SiteBeam(props: Omit<BorderBeamProps, "theme" | "active">) {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const { resolvedTheme } = useTheme();
  const reduce = useReducedMotion() ?? false;

  return (
    <BorderBeam
      {...props}
      theme={hydrated && resolvedTheme === "light" ? "light" : "dark"}
      active={hydrated && !reduce}
    />
  );
}
