// beUI Icons tools, registered on both the free and the Pro server so a Pro
// connection needs nothing extra. They read the public catalog at
// icons.beui.dev/r/index.json (names, categories, free flags, stroke options)
// and only ever hand back `npx beui-icons` commands: the CLI fetches each icon
// itself, with the user's own key for licensed ones, so no icon source and no
// key passes through this server. Drawing a missing icon works the same way:
// the server returns the public guide (/r/draw-guide) and the commands, and
// `npx beui-icons draw` renders it on the user's machine.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { fetchJson, PACKAGE_MANAGERS, PM_PREFIX, type PackageManager } from "./registry.js";

export type IconsEnv = {
  ICONS_URL?: string;
};

type CatalogIcon = { name: string; category: string; free: boolean };
type CatalogStyle = {
  slug: string;
  name: string;
  /** Line weights `--stroke` accepts; null for styles without one. */
  strokes: number[] | null;
  icons: CatalogIcon[];
};
type IconCatalog = { styles: CatalogStyle[] };

const SEARCH_LIMIT = 40;

function base(env: IconsEnv) {
  return (env.ICONS_URL ?? "https://icons.beui.dev").replace(/\/$/, "");
}

function getCatalog(env: IconsEnv) {
  return fetchJson<IconCatalog>(`${base(env)}/r/index.json`);
}

/** The public Markdown guide to writing a drawing file, cached like the catalog. */
async function getDrawGuide(env: IconsEnv) {
  const url = `${base(env)}/r/draw-guide`;
  const cache = caches.default;
  const cacheKey = new Request(url, { headers: { accept: "text/markdown" } });
  const cached = await cache.match(cacheKey);
  if (cached) return cached.text();
  const res = await fetch(cacheKey);
  if (!res.ok) throw new Error(`Icons site responded ${res.status} for ${url}`);
  const body = await res.text();
  await cache.put(
    cacheKey,
    new Response(body, {
      headers: { "content-type": "text/markdown; charset=utf-8", "cache-control": "public, max-age=300" },
    }),
  );
  return body;
}

/** A safe file and icon name: lowercase words joined by dashes. */
function kebab(value: string) {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .join("-");
}

function drawSteps(env: IconsEnv, icon?: string, styles?: string[]) {
  const name = (icon && kebab(icon)) || "<name>";
  const file = `icons-src/${name}.mjs`;
  const picked = (styles ?? []).map(kebab).filter(Boolean);
  const styleFlag = picked.length ? picked.join(",") : "<styles>";
  return [
    "# Draw a beUI icon locally",
    "",
    "- Needs a beUI Icons or beUI Pro Lifetime license. If the CLI says a key is needed, ask the user to run `npx beui-icons login <key>`. Never guess a key.",
    "- Everything runs on the user's machine: the CLI downloads the licensed draw kit with their key and caches it in `~/.cache/beui-icons`. This server draws nothing.",
    "",
    "## Next steps",
    "",
    `1. Write \`${file}\` following the draw guide${icon ? ` (the icon: ${icon})` : ""}.`,
    `2. Check it: \`npx beui-icons draw ${file} --check\`. Fix what it reports and run it again.`,
    `3. Draw it: \`npx beui-icons draw ${file} --style ${styleFlag} --preview preview.html\`${picked.length ? "" : " (leave out `--style` for every style; list_icon_styles has the slugs)"}, then open preview.html and fix the drawing if a style looks off.`,
    "",
    `Full steps and prompts: ${base(env)}/docs/draw.md`,
  ].join("\n");
}

const json = (value: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
});

const error = (message: string) => ({
  isError: true,
  content: [{ type: "text" as const, text: message }],
});

function pascal(value: string) {
  return value
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join("");
}

/** The component the CLI writes, such as `GlassHomeIcon`. Matches the CLI. */
function componentName(style: string, icon: string) {
  return `${pascal(style)}${pascal(icon)}Icon`;
}

/** Exact name, then name start, then a word of the name, then the category. */
function iconScore(icon: CatalogIcon, tokens: string[]) {
  let total = 0;
  const words = icon.name.split("-");
  const category = icon.category.toLowerCase();
  for (const token of tokens) {
    const score =
      icon.name === token
        ? 100
        : icon.name.startsWith(token)
          ? 60
          : words.some((word) => word.startsWith(token))
            ? 40
            : category.startsWith(token)
              ? 20
              : 0;
    if (!score) return 0;
    total += score;
  }
  return total;
}

const LICENSE_NOTE =
  "Free icons install with no key. Licensed icons need a beUI Icons lifetime license or any active beUI Pro Lifetime license: run `npx beui-icons login <key>` once (or set BEUI_ICONS_KEY), then add. Get one at https://icons.beui.dev/#pricing.";

export function registerIconTools(server: McpServer, env: IconsEnv) {
  server.registerTool(
    "list_icon_styles",
    {
      description:
        "List the beUI Icons styles (3D and line SVG icons for React: glass, metallic glass, clay, sticker, outline and more) with their icon counts, categories and the line weights `--stroke` accepts. Every style has the same icon names.",
      inputSchema: {},
    },
    async () => {
      try {
        const { styles } = await getCatalog(env);
        const categories = [...new Set(styles[0]?.icons.map((icon) => icon.category))];
        return json({
          styles: styles.map((style) => ({
            slug: style.slug,
            name: style.name,
            icons: style.icons.length,
            free: style.icons.filter((icon) => icon.free).length,
            strokes: style.strokes,
            page_url: `${base(env)}/icons/${style.slug}`,
          })),
          categories,
          license: LICENSE_NOTE,
        });
      } catch (e) {
        return error(`Failed to list icon styles: ${(e as Error).message}`);
      }
    },
  );

  server.registerTool(
    "search_icons",
    {
      description:
        "Search beUI Icons by name or category, e.g. 'lock', 'arrow', 'weather'. Names are the same in every style, so results list each name once with its category and whether it is free. Follow with get_icon_install. When the icon isn't in the library, the result says so: use get_icon_draw_guide to draw it locally.",
      inputSchema: {
        query: z
          .string()
          .optional()
          .describe("Icon name or category to find, e.g. 'lock' or 'arrow'. Leave out to list a whole category."),
        category: z
          .string()
          .optional()
          .describe("Only icons in this category, e.g. 'Security'. list_icon_styles lists the categories."),
        free_only: z.boolean().optional().describe("Only icons that install without a license. Default: false."),
      },
    },
    async ({ query, category, free_only }) => {
      try {
        const { styles } = await getCatalog(env);
        const tokens = (query ?? "").toLowerCase().split(/[\s-]+/).filter(Boolean);
        const wanted = category?.toLowerCase();
        if (!tokens.length && !wanted) return error("Give a query, a category, or both.");

        const icons = (styles[0]?.icons ?? [])
          .filter((icon) => !wanted || icon.category.toLowerCase() === wanted)
          .filter((icon) => !free_only || icon.free)
          .map((icon) => ({ icon, score: tokens.length ? iconScore(icon, tokens) : 1 }))
          .filter(({ score }) => score > 0)
          .sort((a, b) => b.score - a.score);

        // A strong match has every query word in the icon's name, or the query
        // names a category ('weather'). Without one, the icon likely isn't in
        // the library.
        const phrase = (query ?? "").toLowerCase().trim();
        const strong = icons.some(
          ({ icon, score }) => score >= 40 * tokens.length || icon.category.toLowerCase().startsWith(phrase),
        );
        const missing = tokens.length > 0 && !strong;

        return json({
          total: icons.length,
          icons: icons.slice(0, SEARCH_LIMIT).map(({ icon }) => icon),
          styles: styles.map((style) => style.slug),
          ...(missing
            ? {
                not_in_library: `No beUI icon is named "${query}"${icons.length ? "; the results above are only loose matches" : ""}. If none fits, a licensed user can draw it locally in every style: call get_icon_draw_guide with icon "${query}".`,
              }
            : {}),
        });
      } catch (e) {
        return error(`Icon search failed: ${(e as Error).message}`);
      }
    },
  );

  server.registerTool(
    "get_icon_install",
    {
      description:
        "Get the command that adds beUI Icons to a React project, with each icon's component name, import and usage. The CLI writes one standalone component per icon (SVG inlined, React only) to src/components/icons/<style>/ or components/icons/<style>/. Run the command in the user's project.",
      inputSchema: {
        style: z.string().describe("Style slug from list_icon_styles, e.g. 'glass' or 'outline'."),
        icons: z.array(z.string()).min(1).describe("Icon names from search_icons, e.g. ['lock', 'home']."),
        stroke: z
          .number()
          .optional()
          .describe("Line weight for styles that have one; must be one of the style's strokes. Leave out for the default."),
        packageManager: z
          .enum(PACKAGE_MANAGERS as [PackageManager, ...PackageManager[]])
          .optional()
          .describe("Package runner to use. Default: npm (npx)."),
      },
    },
    async ({ style: slug, icons, stroke, packageManager }) => {
      try {
        const { styles } = await getCatalog(env);
        const style = styles.find((s) => s.slug === slug);
        if (!style) {
          return error(`No icon style "${slug}". Styles: ${styles.map((s) => s.slug).join(", ")}.`);
        }
        if (stroke !== undefined) {
          if (!style.strokes) return error(`${style.name} has no line weight, so leave out stroke.`);
          if (!style.strokes.includes(stroke)) {
            return error(`${style.name} strokes are ${style.strokes.join(", ")}; ${stroke} isn't one.`);
          }
        }

        const byName = new Map(style.icons.map((icon) => [icon.name, icon]));
        const unknown = icons.filter((name) => !byName.has(name));
        if (unknown.length) {
          return error(`Unknown icon${unknown.length > 1 ? "s" : ""}: ${unknown.join(", ")}. Use search_icons to find names.`);
        }

        const names = [...new Set(icons)];
        const weight = stroke !== undefined ? ` --stroke ${stroke}` : "";
        const runner = PM_PREFIX[packageManager ?? "npm"];
        const licensed = names.filter((name) => !byName.get(name)?.free);

        return json({
          command: `${runner} beui-icons add ${style.slug} ${names.join(" ")}${weight}`,
          icons: names.map((name) => {
            const component = componentName(style.slug, name);
            return {
              name,
              free: byName.get(name)?.free ?? false,
              component,
              import: `import { ${component} } from "@/components/icons/${style.slug}/${name}";`,
              usage: `<${component} size={24} />`,
            };
          }),
          props:
            "size (number or CSS length, default 24), title (accessible label; without it the icon is hidden from screen readers), and any other SVG prop such as className.",
          ...(licensed.length
            ? { needs_license: licensed, license: LICENSE_NOTE }
            : {}),
        });
      } catch (e) {
        return error(`Could not build the install command: ${(e as Error).message}`);
      }
    },
  );

  server.registerTool(
    "get_icon_draw_guide",
    {
      description:
        "Draw a beUI icon the library doesn't have, on the user's machine. Returns the guide to writing a drawing file (icons-src/<name>.mjs: a soft line drawing on a 24 grid) and the `npx beui-icons draw` commands that turn it into a React component in every style. Needs a beUI Icons or beUI Pro Lifetime license; the CLI uses the user's own key, never this server. Check search_icons first.",
      inputSchema: {
        icon: z.string().optional().describe("What to draw, e.g. 'rocket'. Names the drawing file in the next steps."),
        styles: z
          .array(z.string())
          .optional()
          .describe("Style slugs from list_icon_styles to draw, e.g. ['glass', 'outline']. Leave out for every style."),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ icon, styles }) => {
      const steps = drawSteps(env, icon, styles);
      try {
        const guide = await getDrawGuide(env);
        return { content: [{ type: "text" as const, text: `${steps}\n\n---\n\n${guide}` }] };
      } catch (e) {
        return error(
          `Could not load the draw guide (${(e as Error).message}). Read ${base(env)}/r/draw-guide or ${base(env)}/docs/draw.md instead.\n\n${steps}`,
        );
      }
    },
  );
}
