"use client";

import { ArrowUpRight, Blocks, LayoutTemplate, PenTool, Smartphone, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { PRO_BUNDLE_PRICE_USD } from "@/components/app/docs/pro-card";
import { ProCta } from "@/components/app/pro-cta";
import { useProCounts } from "@/components/app/pro-counts";
import { formatUsd, sale, salePrice, saleProUrl, useSaleLive } from "@/components/app/sale";
import { TiltCard } from "@/components/motion/tilt-card";
import { Tooltip } from "@/components/motion/tooltip";
import { EASE_IN, EASE_OUT } from "@/lib/ease";
import { useFocusTrap } from "@/lib/hooks/use-focus-trap";
import { usePathname } from "@/lib/navigation";
import { PresenceGate } from "@/lib/presence-gate";
import { useScrollLock } from "@/lib/scroll-lock";

const PRO_URL =
  "https://pro.beui.dev/?utm_source=beui&utm_medium=referral&utm_campaign=free_to_pro&utm_content=popup";

/** It waits for real interest: the third page of a visit, never the landing page. */
const PAGES_BEFORE = 3;
/** A few seconds into that page, so the page shows first. */
const DELAY_MS = 3000;
/** Closing it, or following it to Pro, keeps it away for a month. */
const SNOOZE_MS = 30 * 24 * 60 * 60 * 1000;
/** localStorage: the time (ms) before which the popup stays hidden. */
export const PRO_POPUP_SNOOZE_KEY = "beui-pro-popup";
/** sessionStorage: pages seen in this visit. */
export const PAGES_SEEN_KEY = "beui-pages-seen";

function isSnoozed() {
  try {
    return Number(window.localStorage.getItem(PRO_POPUP_SNOOZE_KEY) ?? 0) > Date.now();
  } catch {
    // Storage blocked: never show it, rather than on every page.
    return true;
  }
}

/** Pages seen in this visit, counting this one when `add` is set. */
function pagesSeen(add: boolean) {
  try {
    const seen = Number(window.sessionStorage.getItem(PAGES_SEEN_KEY) ?? 0) + (add ? 1 : 0);
    window.sessionStorage.setItem(PAGES_SEEN_KEY, String(seen));
    return seen;
  } catch {
    // Storage blocked: never enough pages, so it never shows.
    return 0;
  }
}

function snooze() {
  try {
    window.localStorage.setItem(PRO_POPUP_SNOOZE_KEY, String(Date.now() + SNOOZE_MS));
  } catch {
    /* Nothing to remember it in; it closes for this page all the same. */
  }
}

/**
 * The beUI Pro announcement: a lifetime pass that tilts with the pointer, what
 * is in it, the price (the sale price while it runs), and the Pro button. It
 * opens on the third page of a visit, at most once a month. A modal
 * dialog: focus moves in, Tab stays inside, and Escape or the backdrop closes
 * it.
 */
export function ProPopup() {
  const t = useTranslations("Chrome.proPopup");
  const pathname = usePathname();
  const tPro = useTranslations("Landing.pro");
  const still = useReducedMotion() ?? false;
  const onSale = useSaleLive();
  const counts = useProCounts();
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const countedPath = useRef<string | null>(null);

  useEffect(() => {
    if (isSnoozed()) return;
    // Strict Mode runs this twice per page in development; count it once.
    const seen = pagesSeen(countedPath.current !== pathname);
    countedPath.current = pathname;
    if (seen < PAGES_BEFORE) return;
    const timer = window.setTimeout(() => setOpen(true), DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  const close = () => {
    snooze();
    setOpen(false);
  };

  useFocusTrap(open, panel, { onEscape: close });
  useScrollLock(open);

  const price = onSale ? salePrice(PRO_BUNDLE_PRICE_USD) : PRO_BUNDLE_PRICE_USD;

  // Worded as on the home page's Pro band.
  const features = [
    { icon: Blocks, label: tPro("features.blocks", { count: counts.blocks }) },
    { icon: Smartphone, label: tPro("features.mobile", { count: counts.mobile }) },
    { icon: LayoutTemplate, label: tPro("features.templates") },
    { icon: PenTool, label: tPro("features.illustrations") },
  ];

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
              aria-labelledby="pro-popup-title"
              aria-describedby="pro-popup-body"
              initial={{ opacity: 0, y: still ? 0 : 24 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.36, ease: EASE_OUT } }}
              exit={{ opacity: 0, y: still ? 0 : 12, transition: { duration: 0.18, ease: EASE_IN } }}
              {...gate}
              className="fixed inset-4 z-50 m-auto h-fit max-h-[calc(100dvh-2rem)] w-auto max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-border bg-background p-2 text-foreground outline-none"
            >
              {/* The lifetime pass, decorative: graphite like the Pro button. */}
              <div
                aria-hidden="true"
                className="grid place-items-center rounded-lg border border-border/60 bg-linear-to-b from-[color-mix(in_oklab,var(--foreground)_6%,var(--background))] to-[color-mix(in_oklab,var(--foreground)_2%,var(--background))] px-6 py-9"
              >
                <motion.div
                  initial={still ? false : { opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: still ? 0 : 0.5, ease: EASE_OUT, delay: still ? 0 : 0.12 }}
                  className="w-full max-w-64"
                >
                  <TiltCard
                    max={16}
                    className="flex aspect-[1.6] flex-col justify-between bg-primary bg-linear-to-br from-neutral-600 to-primary p-4 text-primary-foreground dark:from-white dark:to-neutral-400"
                  >
                    <span className="pointer-events-none absolute inset-0 rounded-[inherit] border border-white/20 dark:border-white/60" />
                    <span className="pointer-events-none absolute inset-y-0 left-0 w-1/2 animate-shine-sweep bg-linear-to-r from-transparent via-white/25 to-transparent motion-reduce:hidden dark:via-white/70" />
                    <span className="relative flex items-center justify-between text-xs font-medium">
                      beUI
                      <span className="opacity-60">{t("passPlatforms")}</span>
                    </span>
                    <span className="relative flex items-end justify-between">
                      <span className="font-display text-5xl leading-none font-medium tracking-tighter">Pro</span>
                      <span className="text-xs font-medium opacity-60">{t("passTerm")}</span>
                    </span>
                  </TiltCard>
                </motion.div>
              </div>

              <div className="px-3 pt-5 sm:px-4">
                <h2 id="pro-popup-title" className="text-xl font-medium tracking-tight text-balance">
                  {t("title")}
                </h2>
                <p id="pro-popup-body" className="mt-1 text-sm leading-6 text-pretty text-muted-foreground">
                  {t("body")}
                </p>
                <ul className="mt-4 grid gap-x-4 gap-y-2.5 text-sm sm:grid-cols-[auto_auto] sm:justify-between">
                  {features.map(({ icon: Icon, label }) => (
                    <li key={label} className="flex items-center gap-2">
                      <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                      {label}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-border/60 px-3 pt-4 pb-3 sm:px-4">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-baseline gap-x-1.5">
                    <span className="text-xl font-medium tracking-tight tabular-nums">{formatUsd(price)}</span>
                    {onSale ? (
                      <del className="text-sm text-muted-foreground tabular-nums">{formatUsd(PRO_BUNDLE_PRICE_USD)}</del>
                    ) : null}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {onSale ? t("saleEnds", { percent: sale.percent, end: sale.endLabel }) : t("lifetime")}
                  </p>
                </div>
                <ProCta
                  href={onSale ? saleProUrl("popup") : PRO_URL}
                  target="_blank"
                  rel="noreferrer noopener"
                  onClick={close}
                  className="shrink-0"
                >
                  {t("cta")}
                  <ArrowUpRight aria-hidden="true" className="size-4" />
                  <span className="sr-only"> {t("opensInNewTab")}</span>
                </ProCta>
              </div>

              {/* Last in the panel, so focus starts on the Pro button: starting
                  here would open this tooltip, and it would take the first Escape. */}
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
            </motion.div>
          )}
        </PresenceGate>
      ) : null}
    </AnimatePresence>
  );
}
