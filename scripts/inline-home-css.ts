import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Put the home page's stylesheets in its HTML, so first paint waits for one
 * request instead of two. Home only: every other page links the shared,
 * cached file, and hydration loads that file here too, ready for navigation.
 */
export async function inlineHomeCss(out: string) {
  const file = path.join(out, "index.html");
  const html = await readFile(file, "utf8");
  const links = [...html.matchAll(/<link rel="stylesheet" href="(\/assets\/[^"]+\.css)"[^>]*>/g)];
  if (links.length === 0) throw new Error(`No stylesheet links to inline in ${file}`);

  let result = html;
  for (const [tag, href] of links) {
    const css = await readFile(path.join(out, href), "utf8");
    // Relative URLs would resolve against the page instead of /assets.
    if (/url\(\s*["']?(?!["']?(?:\/|data:|https?:|#))/.test(css)) {
      throw new Error(`${href} has a relative url(), which can't be inlined`);
    }
    result = result.replace(tag, () => `<style>${css}</style>`);
  }
  await writeFile(file, result);
}
