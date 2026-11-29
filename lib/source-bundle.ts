import { createHash } from "node:crypto";
import { type HighlightedCode, highlight } from "@/lib/highlight";
import { buildEntry } from "@/lib/registry-server";
import { withSignature } from "@/lib/signature";
import type { SourceBundle, SourceFileContent, SourceRef } from "@/lib/source-cache";
import { readSourceFile } from "@/lib/source-files";

/**
 * Server-only. A docs page names each source file by a fingerprint of its
 * content instead of carrying its highlighted HTML: the page data stays a few
 * KB, and a file shared by many components (lib/utils.ts, a hook) is one
 * static JSON for the whole site. `getSourceFile` highlights a file by that
 * fingerprint, from the sources this module has registered.
 */

// npm packages a manual install never needs to add: the app already has them.
const SKIP_DEPS = new Set(["react", "react-dom", "next"]);

const registered = new Map<string, { code: string; lang: string; path: string }>();

function langFor(path: string) {
  return path.split(".").pop() ?? "tsx";
}

/** Registers `code` under its fingerprint and returns the reference pages carry. */
function register(path: string, code: string): SourceRef {
  const lang = langFor(path);
  const hash = createHash("sha1").update(`${lang}\u0000${code}`).digest("hex").slice(0, 16);
  registered.set(hash, { code, lang, path });
  return { path, hash, lines: code.split("\n").length };
}

/** A single file read from the repository, such as a usage example. */
export async function sourceRef(path: string): Promise<SourceRef> {
  return register(path, await readSourceFile(path));
}

/**
 * Everything a component installs, as the registry ships it (component files
 * carry the page signature), with `mainFile` shown first. Falls back to the
 * main file alone when the slug has no registry entry.
 */
export async function sourceBundle({
  category,
  installSlug,
  mainFile,
  pageUrl,
}: {
  category: string;
  installSlug: string;
  mainFile: string;
  pageUrl: string;
}): Promise<SourceBundle> {
  const entry = await buildEntry(category, installSlug);
  const files = entry
    ? entry.files.filter((file) => file.type !== "preview").map((file) => register(file.path, file.content))
    : [];
  let selected = files.find((file) => file.path === mainFile);
  if (!selected) {
    selected = register(mainFile, withSignature(await readSourceFile(mainFile), mainFile, pageUrl));
    files.unshift(selected);
  }
  const deps = (entry?.dependencies ?? []).filter((dep) => !SKIP_DEPS.has(dep));
  const dependencies: HighlightedCode | null = deps.length
    ? await highlight(`npm i ${deps.join(" ")}`, { lang: "bash" })
    : null;
  return { files, selected: selected.hash, dependencies };
}

/** Highlights a registered file, or null when this server never registered it. */
export async function highlightRegistered(hash: string): Promise<SourceFileContent | null> {
  const file = registered.get(hash);
  if (!file) return null;
  const { html, code } = await highlight(file.code, { lang: file.lang });
  return { html, code };
}
