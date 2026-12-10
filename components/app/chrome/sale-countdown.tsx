"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslations } from "use-intl";
import { DigitSwap } from "@/components/motion/digit-swap";
import { cn } from "@/lib/utils";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const subscribe = () => () => {};

/** Milliseconds left until `endsAt`, ticking every second; null until hydrated. */
function useTimeLeft(endsAt: number) {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), SECOND);
    return () => window.clearInterval(id);
  }, []);

  return hydrated ? Math.max(endsAt - now, 0) : null;
}

/**
 * Time left in the sale as "21d 04h 12m 09s", each segment's digits rolling
 * down as they change. Days drop off on the last day. The prerendered HTML
 * cannot know the time, so it holds an invisible placeholder of the same
 * shape and the real clock fades in after hydration.
 */
export function SaleCountdown({ endsAt }: { endsAt: number }) {
  const t = useTranslations("Chrome.saleStrip.units");
  const left = useTimeLeft(endsAt);
  const days = left === null ? 0 : Math.floor(left / DAY);
  const segments = [
    ...(left === null || days > 0 ? [{ unit: t("d"), value: left === null ? "00" : String(days) }] : []),
    { unit: t("h"), value: left === null ? "00" : pad(Math.floor((left % DAY) / HOUR)) },
    { unit: t("m"), value: left === null ? "00" : pad(Math.floor((left % HOUR) / MINUTE)) },
    { unit: t("s"), value: left === null ? "00" : pad(Math.floor((left % MINUTE) / SECOND)) },
  ];

  return (
    <span
      role="timer"
      className={cn(
        "inline-flex gap-1 rounded-full bg-primary-foreground/15 px-2 py-0.5 font-medium text-primary-foreground tabular-nums transition-opacity duration-200",
        left === null && "opacity-0",
      )}
    >
      {segments.map((segment) => (
        <span key={segment.unit} className="inline-flex items-baseline">
          <DigitSwap value={segment.value} direction="down" />
          {segment.unit}
        </span>
      ))}
    </span>
  );
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}
