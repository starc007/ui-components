import type { Variants } from "motion/react";
import { EASE_DRAWER, EASE_OUT } from "@/lib/ease";

export const PANEL_TRANSITION = {
  duration: 0.36,
  ease: EASE_DRAWER,
} as const;

// The desktop rail settles at a hard zero-width boundary. Keep the spring
// critically damped so it cannot overshoot, pause against that boundary, and
// then snap back during the final frame.
export const SIDEBAR_MORPH_TRANSITION = {
  type: "spring",
  stiffness: 380,
  damping: 35,
  mass: 0.75,
} as const;

export const LABEL_ENTER_TRANSITION = {
  duration: 0.2,
  delay: 0.08,
  ease: EASE_OUT,
} as const;

export const LABEL_EXIT_TRANSITION = {
  duration: 0.12,
  ease: EASE_OUT,
} as const;

const SUBMENU_TRANSITION = {
  duration: 0.18,
  ease: EASE_OUT,
} as const;

// The clip sits 4px outside the submenu, so the focus ring on its rows shows.
// Motion mixes numbers, not units, so both bottom insets need the same calc.
const SUBMENU_CLOSED_CLIP =
  "inset(-4px -4px calc(100% - 0px) -4px round 8px)";
const SUBMENU_OPEN_CLIP = "inset(-4px -4px calc(0% - 4px) -4px round 8px)";

export const SUBMENU_VARIANTS: Variants = {
  closed: {
    opacity: 0,
    clipPath: SUBMENU_CLOSED_CLIP,
    transition: {
      duration: 0.14,
      ease: EASE_OUT,
      staggerChildren: 0.025,
      staggerDirection: -1,
    },
  },
  open: {
    opacity: 1,
    clipPath: SUBMENU_OPEN_CLIP,
    transition: {
      duration: 0.2,
      delayChildren: 0.035,
      ease: EASE_OUT,
      staggerChildren: 0.045,
    },
  },
};

// The same open state without the stagger.
export const SUBMENU_REDUCED_VARIANTS: Variants = {
  open: { opacity: 1, clipPath: SUBMENU_OPEN_CLIP },
};

export const SUBMENU_ITEM_VARIANTS: Variants = {
  closed: {
    opacity: 0,
    y: -6,
    filter: "blur(3px)",
  },
  open: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: SUBMENU_TRANSITION,
  },
};

export const REDUCED_TRANSITION = {
  duration: 0.16,
  ease: EASE_OUT,
} as const;
