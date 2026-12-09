"use client";

import { motion, useReducedMotion } from "motion/react";
import { type HTMLAttributes, useState } from "react";
import { DigitSwap } from "@/components/motion/digit-swap";
import { Tabs, TabsList, TabsTrigger } from "@/components/motion/tabs";
import { EASE_OUT, SPRING_SWAP } from "@/lib/ease";
import { useMessages } from "@/lib/i18n";
import { useSound } from "@/lib/sound";
import { coinSound } from "@/lib/sounds/coin";
import { tapSound } from "@/lib/sounds/tap";
import { cn } from "@/lib/utils";

export const pricingToggleMessages = {
  period: "Billing period",
  monthly: "Monthly",
  yearly: "Yearly",
  perMonth: "/mo",
  save: "Save {percent}%",
  billed: "billed {total} yearly",
  monthlyPrice: "{price} per month",
  yearlyPrice: "{price} per month, billed {total} yearly",
};

export type PricingToggleMessages = typeof pricingToggleMessages;

/** Which billing period is shown. */
export type PricingPeriod = "monthly" | "yearly";

export interface PricingToggleProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "onChange"> {
  /** The billing period shown, for controlled use. */
  period?: PricingPeriod;
  /** The billing period shown first when uncontrolled. Default: "monthly" */
  defaultPeriod?: PricingPeriod;
  /** Called with the next period when the user switches. */
  onPeriodChange?: (period: PricingPeriod) => void;
  /** Price per month when billed monthly. */
  monthly: number;
  /** Price per month when billed yearly. The savings percent comes from the two prices. */
  yearly: number;
  /** Symbol placed before the price. Default: "$" */
  currency?: string;
  /** Override any built-in string, e.g. for translation. */
  labels?: Partial<PricingToggleMessages>;
  /** Play a coin when switching to yearly and a light tap back to monthly. Off by default; a `SoundProvider` can mute it app-wide. */
  sound?: boolean;
}

// The badge pops in on the swap spring and leaves on a short fade, so the
// exit is quicker than the entrance.
const BADGE_EXIT = { duration: 0.12, ease: EASE_OUT } as const;
const LINE_ENTER = { duration: 0.22, ease: EASE_OUT } as const;
const LINE_EXIT = { duration: 0.12, ease: EASE_OUT } as const;

function format(value: number, decimals: number) {
  return value.toFixed(decimals);
}

/**
 * A Monthly / Yearly billing switch above a price. Switching to yearly rolls
 * the price digits down to the lower amount, pops a "Save" badge in beside
 * the switch and fades in the yearly total. Switching back rolls the digits
 * up and the badge leaves faster than it came.
 */
export function PricingToggle({
  period: periodProp,
  defaultPeriod = "monthly",
  onPeriodChange,
  monthly,
  yearly,
  currency = "$",
  labels,
  sound = false,
  className,
  ...rest
}: PricingToggleProps) {
  const t = useMessages("PricingToggle", pricingToggleMessages, labels);
  const reduce = Boolean(useReducedMotion());
  const [internal, setInternal] = useState<PricingPeriod>(defaultPeriod);
  const period = periodProp ?? internal;
  const isYearly = period === "yearly";
  const playYearly = useSound(coinSound, { enabled: sound });
  const playMonthly = useSound(tapSound, { enabled: sound });

  // Whole prices stay whole; any cents show cents on both, so the digit
  // count only changes when the amount does.
  const decimals = Number.isInteger(monthly) && Number.isInteger(yearly) ? 0 : 2;
  const monthlyText = `${currency}${format(monthly, decimals)}`;
  const yearlyText = `${currency}${format(yearly, decimals)}`;
  const total = yearly * 12;
  const totalText = `${currency}${format(total, Number.isInteger(total) ? 0 : 2)}`;
  const percent = monthly > 0 ? Math.round((1 - yearly / monthly) * 100) : 0;
  const saves = percent > 0;
  const shown = isYearly ? yearlyText : monthlyText;
  const amount = isYearly ? yearly : monthly;

  // Roll by direction: a lower price drops in from above, a higher one rises.
  // Adjusted during render, so the new digits mount with the right direction.
  const [lastAmount, setLastAmount] = useState(amount);
  const [direction, setDirection] = useState<"up" | "down">("down");
  if (lastAmount !== amount) {
    setLastAmount(amount);
    setDirection(amount < lastAmount ? "down" : "up");
  }

  // Reserve the longer price so the row never shifts as digits change.
  const reserve = Math.max(monthlyText.length, yearlyText.length);

  const announcement = isYearly
    ? [t("yearlyPrice", { price: yearlyText, total: totalText }), saves ? t("save", { percent }) : ""]
        .filter(Boolean)
        .join(". ")
    : t("monthlyPrice", { price: monthlyText });

  const select = (next: PricingPeriod) => {
    if (next === period) return;
    if (next === "yearly") playYearly();
    else playMonthly();
    if (periodProp === undefined) setInternal(next);
    onPeriodChange?.(next);
  };

  const badgeShown = isYearly && saves;

  return (
    <div className={cn("inline-flex flex-col items-center gap-3 text-sm", className)} {...rest}>
      <div className="relative flex items-center">
        <Tabs<PricingPeriod> value={period} onValueChange={select} variant="pill">
          <TabsList aria-label={t("period")} className="border border-border bg-background">
            <TabsTrigger value="monthly">{t("monthly")}</TabsTrigger>
            <TabsTrigger value="yearly">{t("yearly")}</TabsTrigger>
          </TabsList>
        </Tabs>
        {/* A tag on the switch's top-right corner, out of flow, so the switch
            stays centered and never moves when the badge appears. */}
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={
            badgeShown
              ? { opacity: 1, scale: 1, y: 0 }
              : { opacity: 0, scale: reduce ? 1 : 0.6, y: reduce ? 0 : 4 }
          }
          transition={reduce ? { duration: 0.12 } : badgeShown ? SPRING_SWAP : BADGE_EXIT}
          style={{ originX: 0, originY: 1 }}
          className={cn(
            "absolute -top-3 -right-5 inline-flex items-center rounded-full border border-success/30 bg-background px-2 py-0.5 text-xs font-medium whitespace-nowrap text-success tabular-nums",
            !saves && "hidden",
          )}
        >
          {t("save", { percent: Math.max(percent, 0) })}
        </motion.span>
      </div>

      <div aria-hidden="true" className="flex items-baseline gap-1">
        <span className="inline-flex justify-end" style={{ minWidth: `${reserve}ch` }}>
          <DigitSwap
            value={shown}
            direction={direction}
            duration={0.24}
            stagger={0.02}
            className="text-4xl font-semibold tracking-tight text-foreground tabular-nums"
          />
        </span>
        <span className="text-muted-foreground">{t("perMonth")}</span>
      </div>

      {/* Height kept while monthly, so nothing below jumps. */}
      <motion.p
        aria-hidden="true"
        initial={false}
        animate={isYearly ? { opacity: 1, y: 0 } : { opacity: 0, y: reduce ? 0 : -4 }}
        transition={isYearly ? LINE_ENTER : LINE_EXIT}
        className="text-xs text-muted-foreground tabular-nums"
      >
        {t("billed", { total: totalText })}
      </motion.p>

      <span aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}
