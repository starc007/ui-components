"use client";

import { useSyncExternalStore } from "react";

/**
 * beUI Pro's current sale. The percent and dates match `lib/sale.ts` on
 * pro.beui.dev, which applies the discount at checkout, so links only need to
 * send people there. To run the next sale, change this object and the sale
 * strings in `messages/en/chrome.json` and `messages/en/docs.json`.
 */
/** Midnight at the end of Thursday Jan 1 in California. */
const ENDS_AT = Date.parse("2027-01-02T08:00:00Z");

export const sale = {
  percent: 20,
  startsAt: Date.parse("2026-12-10T00:00:00Z"),
  endsAt: ENDS_AT,
  /** The utm_campaign on links to pro.beui.dev while the sale runs. */
  campaign: "christmas",
  /** Last day of the sale, as copy shows it ("Jan 1"). */
  endLabel: new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "America/Los_Angeles",
  }).format(ENDS_AT - 1),
} as const;

/**
 * A pro.beui.dev page (pricing on the home page by default), tagged with
 * where on beUI the link sits.
 */
export function saleProUrl(content: string, path = "/#pricing") {
  const [pathname, hash = ""] = path.split("#");
  return `https://pro.beui.dev${pathname}?utm_source=beui&utm_medium=referral&utm_campaign=${sale.campaign}&utm_content=${content}${hash ? `#${hash}` : ""}`;
}

/** "$249" for whole dollars, "$199.20" otherwise. */
export function formatUsd(dollars: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(dollars) ? 0 : 2,
  }).format(dollars);
}

function isSaleLive(now = Date.now()) {
  return now >= sale.startsAt && now < sale.endsAt;
}

/** A price after the sale discount, to the cent, as checkout charges it. */
export function salePrice(dollars: number) {
  return Math.round(dollars * (100 - sale.percent)) / 100;
}

const subscribe = () => () => {};

/**
 * Whether the sale is running. Pages are prerendered while it runs, so the
 * static HTML carries the sale; the browser drops it once the sale ends,
 * without a rebuild.
 */
export function useSaleLive() {
  return useSyncExternalStore(subscribe, () => isSaleLive(), () => true);
}
