import { readFile } from "node:fs/promises";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import type { ReactElement } from "react";
import satori from "satori";
import type { BlogProduct } from "@/lib/blog";
import { CARD_TEXT_FONT, CARD_TITLE_FONT, loadCardFonts } from "@/lib/og-fonts";

/**
 * Blog banners in the "code window" style: the title on the left and, on the
 * right, an editor panel showing the first lines of the post's own first code
 * block. Every post looks different because its code is different, and a
 * reader sees at a glance that the post has code. A post without code gets
 * the title alone, set larger. Build scripts only.
 *
 * Each post gets two images: the 1200x630 social card and a 2000x840 cover
 * (dev.to's 1000x420 at 2x, also used on the post page and on Medium).
 */

/**
 * Satori already turns text into paths, so resvg needs no fonts. Loading the
 * system's fonts anyway costs ~0.7s per image and changes no pixel.
 */
export const RESVG_OPTIONS = { font: { loadSystemFonts: false } } as const;

export const BANNER_SIZES = {
  og: { width: 1200, height: 630 },
  cover: { width: 2000, height: 840 },
} as const;

// IBM Plex Mono has no code ligatures, so "=>" and "!==" print as typed.
const MONO_FONT = "IBM Plex Mono";
const PAGE = "#f6f6f8";
const PANEL = "#ffffff";
const BORDER = "#e3e4e9";
const TEXT = "#0f1115";
const MUTED = "#5d6270";
const CHIP = "#e9eaee";
const CODE = "#3b3f4a";
const LINE_NO = "#c2c6cf";
const KEYWORD = "#0285f7";
const STRING = "#0a7f55";
const COMMENT = "#9aa0ab";

/** Most code lines shown in the panel; the rest of the snippet is cut. */
const MAX_LINES = 13;

const TOKEN =
  /("[^"]*"|'[^']*'|`[^`]*`|\/\/.*$|\b(?:import|from|export|default|function|const|let|return|type|interface|if|else|await|async|new|use client)\b)/g;

/** A one-line install command would leave the panel empty, so a block needs this many lines. */
const MIN_LINES = 4;

/**
 * The post's first fenced code block with at least MIN_LINES lines: its
 * filename (from title="…", else one made from the language) and its lines.
 */
export function firstCodeBlock(markdown: string) {
  for (const match of markdown.matchAll(/^```(\w+)?([^\n]*)\n([\s\S]*?)^```/gm)) {
    const lines = match[3].split("\n").filter((line) => line.trim() !== "");
    if (lines.length < MIN_LINES) continue;
    const lang = match[1] ?? "";
    const filename = /title="([^"]+)"/.exec(match[2] ?? "")?.[1];
    const fallbackName = lang === "bash" || lang === "sh" ? "Terminal" : `example.${lang || "tsx"}`;
    return { filename: filename ?? fallbackName, lines: lines.slice(0, MAX_LINES) };
  }
  return null;
}

function codeLine(line: string, index: number, fontSize: number) {
  const parts: { text: string; color: string }[] = [];
  let last = 0;
  for (const match of line.matchAll(TOKEN)) {
    const start = match.index ?? 0;
    if (start > last) parts.push({ text: line.slice(last, start), color: CODE });
    const token = match[0];
    const color = token.startsWith("//") ? COMMENT : /^["'`]/.test(token) ? STRING : KEYWORD;
    parts.push({ text: token, color });
    last = start + token.length;
  }
  if (last < line.length) parts.push({ text: line.slice(last), color: CODE });
  return (
    <div key={index} style={{ display: "flex", whiteSpace: "pre", fontSize, lineHeight: 1.6 }}>
      <div style={{ display: "flex", width: fontSize * 2.1, flexShrink: 0, color: LINE_NO }}>{String(index + 1)}</div>
      {parts.map((part, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a fixed render of one line
        <span key={i} style={{ color: part.color }}>
          {part.text}
        </span>
      ))}
    </div>
  );
}

function bannerElement({
  width,
  height,
  title,
  label,
  tags,
  code,
  logoSrc,
}: {
  width: number;
  height: number;
  title: string;
  label: string;
  tags: string[];
  code: ReturnType<typeof firstCodeBlock>;
  logoSrc: string;
}): ReactElement {
  const unit = height / 630;
  const pad = Math.round(64 * unit);
  const gap = Math.round(44 * unit);
  const innerH = height - pad * 2;
  // The code panel takes what the title column leaves; the cover is wider, so
  // the panel grows there and the title column keeps its size.
  const titleW = code ? Math.round(430 * unit) : width - pad * 2;
  const panelW = width - pad * 2 - titleW - gap;
  const titleSize = Math.round((code ? (title.length > 48 ? 40 : 44) : title.length > 48 ? 60 : 68) * unit);

  return (
    <div style={{ width, height, display: "flex", position: "relative", background: PAGE, fontFamily: CARD_TEXT_FONT }}>
      <div style={{ position: "absolute", left: pad, top: pad, width: width - pad * 2, height: innerH, display: "flex", gap }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: titleW, height: innerH }}>
          <div style={{ display: "flex", alignItems: "center", gap: Math.round(14 * unit), fontSize: Math.round(20 * unit), color: MUTED }}>
            <img src={logoSrc} alt="" width={Math.round(44 * unit)} height={Math.round(44 * unit)} style={{ borderRadius: Math.round(12 * unit) }} />
            {label}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: Math.round(20 * unit) }}>
            <div
              style={{
                display: "flex",
                fontFamily: CARD_TITLE_FONT,
                fontWeight: 500,
                fontSize: titleSize,
                lineHeight: 1.12,
                letterSpacing: "-0.02em",
                wordSpacing: "0.08em",
                color: TEXT,
              }}
            >
              {title}
            </div>
            <div style={{ display: "flex", gap: Math.round(8 * unit) }}>
              {tags.slice(0, code ? 2 : 4).map((tag) => (
                <div
                  key={tag}
                  style={{
                    display: "flex",
                    fontFamily: MONO_FONT,
                    fontSize: Math.round(16 * unit),
                    color: MUTED,
                    background: CHIP,
                    borderRadius: 999,
                    padding: `${Math.round(6 * unit)}px ${Math.round(14 * unit)}px`,
                  }}
                >
                  {tag}
                </div>
              ))}
            </div>
          </div>
        </div>
        {code ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: panelW,
              height: innerH,
              background: PANEL,
              border: `${Math.max(1, Math.round(unit))}px solid ${BORDER}`,
              borderRadius: Math.round(18 * unit),
              overflow: "hidden",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: Math.round(10 * unit),
                padding: `${Math.round(14 * unit)}px ${Math.round(20 * unit)}px`,
                borderBottom: `${Math.max(1, Math.round(unit))}px solid ${BORDER}`,
                fontFamily: MONO_FONT,
                fontSize: Math.round(15 * unit),
                color: MUTED,
              }}
            >
              <div style={{ display: "flex", width: Math.round(10 * unit), height: Math.round(10 * unit), borderRadius: 99, background: KEYWORD }} />
              {code.filename}
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                padding: `${Math.round(16 * unit)}px ${Math.round(20 * unit)}px`,
                fontFamily: MONO_FONT,
              }}
            >
              {code.lines.map((line, i) => codeLine(line, i, Math.round(16 * unit)))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export type BannerAssets = Awaited<ReturnType<typeof loadBannerAssets>>;

export async function loadBannerAssets() {
  const monoFile = (weight: number) =>
    readFile(
      path.join("node_modules/@fontsource/ibm-plex-mono/files", `ibm-plex-mono-latin-${weight}-normal.woff`),
    );
  const [fonts, mono, logo] = await Promise.all([
    loadCardFonts(),
    monoFile(400),
    readFile(path.join("public", "beui-mark.png")),
  ]);
  return {
    fonts: [...fonts, { name: MONO_FONT, data: mono, weight: 400 as const, style: "normal" as const }],
    logoSrc: `data:image/png;base64,${logo.toString("base64")}`,
  };
}

/** Both banners for one post, as PNG buffers. `body` is the post's Markdown, for the code panel. */
export async function renderBlogBanners(
  post: { slug: string; title: string; product: BlogProduct; tags?: string[]; body?: string },
  assets: BannerAssets,
) {
  const label = { beui: "beUI blog", pro: "beUI Pro", native: "beUI Native" }[post.product];
  const code = post.body ? firstCodeBlock(post.body) : null;
  const render = async (size: { width: number; height: number }) => {
    const svg = await satori(
      bannerElement({ ...size, title: post.title, label, tags: post.tags ?? [], code, logoSrc: assets.logoSrc }),
      { ...size, fonts: assets.fonts },
    );
    return new Resvg(svg, RESVG_OPTIONS).render().asPng();
  };
  const [og, cover] = await Promise.all([render(BANNER_SIZES.og), render(BANNER_SIZES.cover)]);
  return { og, cover };
}
