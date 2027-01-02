"use client";

import { useSyncExternalStore } from "react";

/**
 * A beUI Pro sale. The percent and dates match `lib/sale.ts` on pro.beui.dev,
 * which applies the discount at checkout, so links only need to send people
 * there.
 */
export type Sale = {
  percent: number;
  /** Start time in milliseconds. */
  startsAt: number;
  /** End time in milliseconds. */
  endsAt: number;
  /** The utm_campaign on links to pro.beui.dev while the sale runs. */
  campaign: string;
  /** Last day of the sale, as copy shows it ("Jan 1"). */
  endLabel: string;
};

/**
 * The current sale, or null when there is none. To run one, set this object
 * and check the sale strings in `messages/en/chrome.json` and
 * `messages/en/docs.json`.
 */
const currentSale = null as Sale | null;

/**
 * A pro.beui.dev page (pricing on the home page by default), tagged with
 * where on beUI the link sits.
 */
export function saleProUrl(sale: Sale, content: string, path = "/#pricing") {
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

/** A price after the sale discount, to the cent, as checkout charges it. */
export function salePrice(sale: Sale, dollars: number) {
  return Math.round(dollars * (100 - sale.percent)) / 100;
}

function liveSale() {
  const now = Date.now();
  return currentSale && now >= currentSale.startsAt && now < currentSale.endsAt ? currentSale : null;
}

const subscribe = () => () => {};

/**
 * The sale while it runs, or null. Pages are prerendered while it runs, so the
 * static HTML carries the sale; the browser drops it once the sale ends,
 * without a rebuild.
 */
export function useSale() {
  return useSyncExternalStore(subscribe, liveSale, () => currentSale);
}
