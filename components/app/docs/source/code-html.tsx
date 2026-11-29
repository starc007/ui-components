"use client";

import { type CSSProperties, type Ref, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "use-intl";
import { mergeRefs } from "@/lib/merge-refs";
import { cachedSource, rememberSource, type SourceFileContent } from "@/lib/source-cache";
import { loadSourceFile } from "@/lib/source-file-fn";
import { cn } from "@/lib/utils";

/**
 * One highlighted source file, named by its hash, with the page data holding
 * no code. On the server the file is already in the cache (the page's server
 * function loaded it), so it renders into the HTML. In the browser the first
 * render passes an empty `__html`: React does not patch innerHTML while
 * hydrating, so the server markup stays (as long as later renders pass the
 * same object), and the component adopts it instead of fetching. After client navigation there is no server markup, and it
 * loads the file (usually already preloaded by the page's loader).
 *
 * Key it by `hash`: a mounted instance keeps the markup it adopted.
 */
export function CodeHtml({
  hash,
  lines,
  id,
  className,
  style,
  ref,
}: {
  hash: string;
  /** Line count, for the placeholder while the file loads. */
  lines: number;
  id?: string;
  className?: string;
  style?: CSSProperties;
  ref?: Ref<HTMLDivElement>;
}) {
  const t = useTranslations("Docs.component");
  const [file, setFile] = useState<SourceFileContent | null>(() => cachedSource(hash) ?? null);
  const [status, setStatus] = useState<"ready" | "loading" | "error">("ready");
  const own = useRef<HTMLDivElement>(null);
  const merged = useMemo(() => mergeRefs(ref, own), [ref]);
  // React rewrites innerHTML whenever this object is a new one, even with the
  // same string: a fresh `{ __html: "" }` on any re-render (a style change,
  // say) would wipe the server markup this instance adopted. One object per
  // loaded file keeps it untouched until real content arrives.
  const inner = useMemo(() => ({ __html: file?.html ?? "" }), [file]);

  useEffect(() => {
    if (file) return;
    const el = own.current;
    if (el && el.childElementCount > 0) {
      // Hydrated over server HTML: keep it, and remember it for copying and
      // for the next time this file is shown.
      rememberSource(hash, {
        html: el.innerHTML,
        code: el.querySelector("pre")?.textContent ?? el.textContent ?? "",
      });
      return;
    }
    let live = true;
    setStatus("loading");
    loadSourceFile(hash).then(
      (loaded) => {
        if (!live) return;
        if (loaded) {
          setFile(loaded);
          setStatus("ready");
        } else setStatus("error");
      },
      () => live && setStatus("error"),
    );
    return () => {
      live = false;
    };
  }, [hash, file]);

  return (
    <>
      <div
        ref={merged}
        id={id}
        className={className}
        style={style}
        suppressHydrationWarning
        dangerouslySetInnerHTML={inner}
      />
      {status === "loading" ? <CodePlaceholder lines={lines} /> : null}
      {status === "error" ? (
        <p role="alert" className="px-5 py-4 text-xs text-muted-foreground">
          {t("loadError")}
        </p>
      ) : null}
    </>
  );
}

// Bars as wide as typical code lines, so the frame keeps roughly its height.
const WIDTHS = ["w-2/5", "w-3/5", "w-1/2", "w-4/5", "w-1/3", "w-2/3"];

function CodePlaceholder({ lines }: { lines: number }) {
  const shown = Math.min(Math.max(lines, 1), 12);
  return (
    <div aria-hidden="true" className="flex flex-col gap-2.5 px-5 pb-4">
      {Array.from({ length: shown }, (_, index) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed placeholder rows
          key={index}
          className={cn("h-3 animate-pulse rounded-full bg-muted", WIDTHS[index % WIDTHS.length])}
        />
      ))}
    </div>
  );
}

/** The plain text of a file, loading it if it isn't cached yet. */
export function sourceText(hash: string) {
  return loadSourceFile(hash).then((file) => file?.code ?? "");
}
