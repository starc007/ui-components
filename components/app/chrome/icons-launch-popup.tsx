"use client";

import { ArrowUpRight, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { ICONS_LAUNCH_SEEN_KEY, ICONS_LAUNCHED_AT, iconsUrl } from "@/components/app/icons-launch";
import { ProCta } from "@/components/app/pro-cta";
import { Tooltip } from "@/components/motion/tooltip";
import { trackEvent } from "@/lib/analytics";
import { getNewBadgeRemainingMs } from "@/lib/component-status";
import { EASE_IN, EASE_OUT } from "@/lib/ease";
import { useFocusTrap } from "@/lib/hooks/use-focus-trap";
import { PresenceGate } from "@/lib/presence-gate";
import { useScrollLock } from "@/lib/scroll-lock";

/** A few seconds after the visitor lands, so the page shows first. */
const DELAY_MS = 3000;

// One icon per style, as icons.beui.dev's own social card shows them. The
// site draws each one as a PNG; they sit on white tiles in both themes.
const ICONS = [
  ["metallic-glass", "verified"],
  ["glass", "favorite"],
  ["dither", "featured"],
  ["blueprint", "alerts"],
  ["outline", "messages"],
  ["solid", "location"],
  ["duotone", "wallet"],
  ["sticker", "camera"],
  ["clay", "cart"],
] as const;

const iconSrc = (style: string, icon: string) =>
  `https://icons.beui.dev/preview/${style}/${icon}.png?size=192`;

function hasSeen() {
  try {
    return window.localStorage.getItem(ICONS_LAUNCH_SEEN_KEY) !== null;
  } catch {
    // Storage blocked: never show it, rather than on every page.
    return true;
  }
}

function markSeen() {
  try {
    window.localStorage.setItem(ICONS_LAUNCH_SEEN_KEY, String(Date.now()));
  } catch {
    /* Nothing to remember it in; it closes for this page all the same. */
  }
}

/**
 * A one-time announcement for beUI Icons. While the launch is new, it opens a
 * few seconds after a visitor lands; closing it or following it is
 * remembered in localStorage, so it never opens again. A modal dialog: focus
 * moves in, Tab stays inside, and Escape or the backdrop closes it.
 */
export function IconsLaunchPopup() {
  const t = useTranslations("Chrome.iconsLaunch");
  const still = useReducedMotion() ?? false;
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (getNewBadgeRemainingMs(ICONS_LAUNCHED_AT) <= 0 || hasSeen()) return;
    const timer = window.setTimeout(() => setOpen(true), DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const close = () => {
    markSeen();
    setOpen(false);
  };

  useFocusTrap(open, panel, { onEscape: close });
  useScrollLock(open);

  // Two fixed siblings, as in the Drawer: the backdrop paints the scrim
  // across the viewport, and the panel is inset from every edge and paints
  // its own surface.
  return (
    <AnimatePresence>
      {open ? (
        <PresenceGate key="backdrop">
          {({ gate }) => (
            <motion.button
              type="button"
              aria-label={t("close")}
              tabIndex={-1}
              onClick={close}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.25, ease: EASE_OUT } }}
              exit={{ opacity: 0, transition: { duration: 0.18, ease: EASE_OUT } }}
              {...gate}
              className="fixed inset-0 z-50 h-full w-full cursor-default bg-black/40 backdrop-blur-sm"
            />
          )}
        </PresenceGate>
      ) : null}
      {open ? (
        <PresenceGate key="panel">
          {({ gate }) => (
            <motion.div
              ref={panel}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-labelledby="icons-launch-title"
              aria-describedby="icons-launch-body"
              initial={{ opacity: 0, y: still ? 0 : 24 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.36, ease: EASE_OUT } }}
              exit={{ opacity: 0, y: still ? 0 : 12, transition: { duration: 0.18, ease: EASE_IN } }}
              {...gate}
              className="fixed inset-4 z-50 m-auto h-fit max-h-[calc(100dvh-2rem)] w-auto max-w-lg overflow-y-auto overscroll-contain rounded-2xl border border-border bg-background p-2 text-foreground outline-none"
            >
              {/* The stage: one real icon from each style, decorative. */}
              <div
                aria-hidden="true"
                className="relative rounded-xl border border-border/60 bg-linear-to-b from-[color-mix(in_oklab,var(--foreground)_6%,var(--background))] to-[color-mix(in_oklab,var(--foreground)_2%,var(--background))] px-6 pt-10 pb-6 sm:px-10"
              >
                <span className="absolute top-3 left-3 rounded-full border border-border bg-background/85 px-2 py-0.5 text-[11px] font-medium text-foreground backdrop-blur-sm">
                  {t("badge")}
                </span>
                <div className="mx-auto grid max-w-72 grid-cols-3 gap-2.5 sm:gap-3">
                  {ICONS.map(([style, icon], index) => (
                    <motion.div
                      key={style}
                      initial={still ? false : { opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, ease: EASE_OUT, delay: 0.12 + index * 0.04 }}
                      className="grid aspect-square place-items-center rounded-2xl border border-black/5 bg-white"
                    >
                      <img
                        src={iconSrc(style, icon)}
                        alt=""
                        width={96}
                        height={96}
                        decoding="async"
                        draggable={false}
                        className="size-3/5 select-none"
                      />
                    </motion.div>
                  ))}
                </div>
              </div>

              <Tooltip content={t("close")} side="bottom">
                <button
                  type="button"
                  onClick={close}
                  aria-label={t("close")}
                  className="absolute top-3.5 right-3.5 grid size-8 place-items-center rounded-full border border-border bg-background/85 text-muted-foreground outline-none backdrop-blur-sm transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </Tooltip>

              <div className="px-3 pt-5 pb-3 sm:px-4">
                <h2 id="icons-launch-title" className="text-xl font-medium tracking-tight text-balance">
                  {t("title")}
                </h2>
                <p id="icons-launch-body" className="mt-1.5 text-sm leading-6 text-pretty text-muted-foreground">
                  {t("body")}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 px-3 pb-3 sm:px-4">
                <p className="text-xs text-muted-foreground">{t("note")}</p>
                <ProCta
                  href={iconsUrl("popup")}
                  target="_blank"
                  rel="noreferrer noopener"
                  onClick={() => {
                    trackEvent("click_icons_launch_cta", { label: "popup" });
                    close();
                  }}
                  className="min-h-9 text-xs"
                >
                  {t("cta")}
                  <ArrowUpRight aria-hidden="true" className="size-3.5" />
                  <span className="sr-only"> {t("opensInNewTab")}</span>
                </ProCta>
              </div>
            </motion.div>
          )}
        </PresenceGate>
      ) : null}
    </AnimatePresence>
  );
}
