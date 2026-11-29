"use client";

import { Check, Copy } from "lucide-react";
import { useTranslations } from "use-intl";
import { useEffect, useRef, useState } from "react";
import { ActionSwapCascadeIcon } from "@/components/motion/action-swap-cascade";
import { Button } from "@/components/motion/button";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";

export function CopyButton({
  text,
  className,
  eventName = "copy_code",
  eventLabel,
  label,
}: {
  /** The text, or a function that loads it (a file not fetched yet). */
  text: string | (() => Promise<string>);
  /** Visible text beside the icon, e.g. "Copy all". Without it the button is icon-only. */
  label?: string;
  className?: string;
  /** GA4 event name. Defaults to "copy_code". */
  eventName?: string;
  /** What was copied (component slug, filename, install command). */
  eventLabel?: string;
}) {
  const t = useTranslations("Docs.copyButton");
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    },
    [],
  );

  return (
    <Button
      variant="secondary"
      size={label ? "sm" : "icon"}
      pressScale={label ? undefined : 0.85}
      onClick={async () => {
        let chars = 0;
        try {
          chars = await writeClipboard(text);
        } catch {
          // Clipboard blocked (permission denied or insecure context).
          return;
        }
        setCopied(true);
        if (resetTimer.current) clearTimeout(resetTimer.current);
        resetTimer.current = setTimeout(() => setCopied(false), 1500);
        trackEvent(eventName, { label: eventLabel, chars });
      }}
      aria-label={label ? undefined : copied ? t("copied") : t("copy")}
      className={cn(
        "rounded-full text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      <ActionSwapCascadeIcon value={copied ? "check" : "copy"} className="h-3.5 w-3.5">
        {copied
          ? <Check className="h-3.5 w-3.5 text-(--color-success)" />
          : <Copy className="h-3.5 w-3.5" />
        }
      </ActionSwapCascadeIcon>
      {label ? <span>{copied ? t("copied") : label}</span> : null}
    </Button>
  );
}

/**
 * Writes `text` to the clipboard and returns its length. Text that still has
 * to load goes in as a promise through ClipboardItem: Safari only allows a
 * clipboard write that starts inside the click, not one after an await.
 */
async function writeClipboard(text: string | (() => Promise<string>)): Promise<number> {
  if (typeof text === "string") {
    await navigator.clipboard.writeText(text);
    return text.length;
  }
  const loading = text();
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
    await navigator.clipboard.write([
      new ClipboardItem({
        "text/plain": loading.then((value) => new Blob([value], { type: "text/plain" })),
      }),
    ]);
    return (await loading).length;
  }
  const value = await loading;
  await navigator.clipboard.writeText(value);
  return value.length;
}
