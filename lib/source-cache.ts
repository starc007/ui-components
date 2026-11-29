import type { HighlightedCode } from "@/lib/highlight";

/** A source file as a docs page carries it: no code, just what finds it. */
export type SourceRef = {
  /** Repository path, also where the file goes in an app. */
  path: string;
  /** Fingerprint of the file's language and content. */
  hash: string;
  /** Line count, shown before the file loads. */
  lines: number;
};

/** Every file a component installs, with the one to show first. */
export type SourceBundle = {
  files: SourceRef[];
  /** Hash of the file shown first: the component itself. */
  selected: string;
  /** The `npm i` line for its packages, or null when it needs none. */
  dependencies: HighlightedCode | null;
};

/** A loaded file: highlighted HTML and the plain text to copy. */
export type SourceFileContent = { html: string; code: string };

/**
 * Loaded files by hash. On the server, `getSourceFile` fills it while a page's
 * data loads, so the page renders its visible code into the HTML without the
 * code also riding in the page data. In the browser it remembers what was
 * fetched or adopted from server HTML, so a file loads once per visit.
 */
const cache = new Map<string, SourceFileContent>();

export function cachedSource(hash: string): SourceFileContent | undefined {
  return cache.get(hash);
}

export function rememberSource(hash: string, file: SourceFileContent) {
  cache.set(hash, file);
}
