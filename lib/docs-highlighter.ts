import { createHighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import bash from "shiki/langs/bash.mjs";
import css from "shiki/langs/css.mjs";
import html from "shiki/langs/html.mjs";
import javascript from "shiki/langs/javascript.mjs";
import json from "shiki/langs/json.mjs";
import jsx from "shiki/langs/jsx.mjs";
import tsx from "shiki/langs/tsx.mjs";
import typescript from "shiki/langs/typescript.mjs";
import dark from "shiki/themes/github-dark-high-contrast.mjs";
import light from "shiki/themes/github-light-high-contrast.mjs";

// Workers prohibit runtime Wasm compilation. Load only the docs grammars with
// Shiki's JavaScript engine; reuse their compiled form across code blocks.
const highlighter = createHighlighterCore({
  engine: createJavaScriptRegexEngine(),
  langs: [tsx, typescript, javascript, jsx, css, html, json, bash],
  themes: [light, dark],
});

export async function codeToHtml(
  code: string,
  options: Parameters<Awaited<typeof highlighter>["codeToHtml"]>[1],
) {
  return (await highlighter).codeToHtml(code, options);
}

/** Whether a grammar is loaded, so callers can fall back to plain text. */
export async function hasLanguage(lang: string): Promise<boolean> {
  return (await highlighter).getLoadedLanguages().includes(lang);
}
