type GtagParams = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    gtag?: (
      command: "event" | "config" | "js",
      action: string,
      params?: GtagParams,
    ) => void;
    /** Tracwell's script tag (production only) exposes its client here. */
    tracwell?: {
      track: (eventName: string, properties?: GtagParams) => void;
    };
  }
}

/**
 * Fire a client-side event to GA4 and Tracwell. Each no-ops when its script
 * is absent (analytics id unset, ad-blocker, SSR, dev), so callers never
 * need to guard.
 */
export function trackEvent(name: string, params?: GtagParams) {
  if (typeof window === "undefined") return;
  window.gtag?.("event", name, params);
  window.tracwell?.track(name, params);
}
