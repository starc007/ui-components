import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";
import { highlightRegistered } from "@/lib/source-bundle";
import {
  cachedSource,
  rememberSource,
  type SourceBundle,
  type SourceFileContent,
  type SourceRef,
} from "@/lib/source-cache";

/**
 * One highlighted source file by fingerprint. Static: the build writes each
 * call's result as JSON, keyed only by the hash, so a file shared by many
 * components is one file the browser fetches and caches once.
 */
export const getSourceFile = createServerFn({ method: "GET" })
  .middleware([staticFunctionMiddleware])
  .validator((input: { hash: string }) => input)
  .handler(async ({ data: { hash } }) => {
    const file = await highlightRegistered(hash);
    if (file) rememberSource(hash, file);
    return file;
  });

const pending = new Map<string, Promise<SourceFileContent | null>>();

/** Loads a file once: from the cache, an in-flight request, or the network. */
export function loadSourceFile(hash: string): Promise<SourceFileContent | null> {
  const cached = cachedSource(hash);
  if (cached) return Promise.resolve(cached);
  let request = pending.get(hash);
  if (!request) {
    request = getSourceFile({ data: { hash } })
      .then((file) => {
        if (file) rememberSource(hash, file);
        return file;
      })
      .finally(() => pending.delete(hash));
    pending.set(hash, request);
  }
  return request;
}

/**
 * Called from a page's server function. Highlights every file the page
 * references: the build writes each one's static JSON, and the render that
 * follows finds the visible ones in the cache.
 */
export async function prepareSources(refs: SourceRef[]) {
  await Promise.all(refs.map((ref) => getSourceFile({ data: { hash: ref.hash } })));
}

/**
 * Called from a page's loader in the browser after client navigation: loads
 * the files the page shows without a click (usage, and each bundle's first
 * file), so it renders with its code instead of an empty frame.
 */
export async function preloadVisibleSources(views: { usage: SourceRef; bundle: SourceBundle }[]) {
  if (typeof document === "undefined") return;
  await Promise.all(
    views.flatMap(({ usage, bundle }) => [loadSourceFile(usage.hash), loadSourceFile(bundle.selected)]),
  );
}
