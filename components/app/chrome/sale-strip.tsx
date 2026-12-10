"use client";

import { BorderBeam } from "border-beam";
import { ArrowRight } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useId } from "react";
import { useTranslations } from "use-intl";
import { sale, saleProUrl, useSaleLive } from "@/components/app/sale";
import { ButtonLink } from "@/components/motion/button";
import { SaleCountdown } from "./sale-countdown";
import styles from "./sale-strip.module.css";
import { Snowfall } from "./snowfall";

/**
 * Site-wide announcement above the header while a beUI Pro sale runs. It sits
 * in the page flow above the sticky header, so it scrolls away with the page,
 * and it renders nothing once the sale ends.
 */
export function SaleStrip() {
  const t = useTranslations("Chrome.saleStrip");
  const waveGradientId = useId();
  const reduceMotion = useReducedMotion();
  const onSale = useSaleLive();
  if (!onSale) return null;

  const values = { percent: sale.percent, end: sale.endLabel };
  const label = t("label");

  return (
    <aside
      aria-label={label}
      className="relative isolate flex h-(--announcement-h) items-center justify-center gap-x-2 border-b border-transparent bg-primary px-3 text-sm text-primary-foreground/80 sm:gap-x-3"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 80"
          preserveAspectRatio="none"
          className={`${styles.wave} opacity-15`}
        >
          <defs>
            <linearGradient id={waveGradientId} gradientUnits="userSpaceOnUse" x1="0" x2="720" spreadMethod="repeat">
              <stop offset="0%" stopColor="#dbeafe" />
              <stop offset="20%" stopColor="#d1fae5" />
              <stop offset="40%" stopColor="#fef3c7" />
              <stop offset="60%" stopColor="#ffedd5" />
              <stop offset="80%" stopColor="#fce7f3" />
              <stop offset="100%" stopColor="#dbeafe" />
            </linearGradient>
          </defs>
          <path fill={`url(#${waveGradientId})`} d="M0 40 Q180 0 360 40 T720 40 Q900 0 1080 40 T1440 40 V80 H0Z" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 80"
          preserveAspectRatio="none"
          className={`${styles.wave} ${styles.waveBack} opacity-10`}
        >
          <path fill={`url(#${waveGradientId})`} d="M0 30 Q180 70 360 30 T720 30 Q900 70 1080 30 T1440 30 V80 H0Z" />
        </svg>
        <Snowfall className="opacity-50" />
      </div>
      <p className="truncate">
        {t.rich("announcement", {
          ...values,
          more: (chunks) => <span className="hidden sm:inline">{chunks}</span>,
          timer: () => <SaleCountdown endsAt={sale.endsAt} />,
          strong: (chunks) => (
            <strong className="font-medium text-primary-foreground">{chunks}</strong>
          ),
        })}
      </p>
      <BorderBeam
        active={!reduceMotion}
        className="inline-flex shrink-0 rounded-full"
        colorVariant="ocean"
        duration={4}
        size="sm"
        staticColors
        strength={0.65}
        theme="auto"
      >
        <ButtonLink
          href={saleProUrl("strip")}
          variant="outline"
          size="sm"
          className="h-7 gap-1 rounded-full bg-background px-2.5 text-xs text-foreground hover:bg-background/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground"
        >
          {t("cta", values)}
          <span className="sr-only"> {label}</span>
          <ArrowRight aria-hidden className="size-3 shrink-0" />
        </ButtonLink>
      </BorderBeam>
    </aside>
  );
}
