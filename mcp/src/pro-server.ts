import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  getProEntry,
  getProCatalog,
  getProMarkdown,
  getProMobileComponents,
  PRO_PACKAGE_MANAGERS,
  PRO_REGISTRY_SETUP,
  ProRegistryError,
  proInstallCommand,
  type ProCatalogItem,
  type ProPackageManager,
} from "./pro-registry.js";
import { type IconsEnv, registerIconTools } from "./icons.js";

type ProEnv = IconsEnv & {
  PRO_REGISTRY_URL?: string;
};

const json = (value: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
});

const error = (message: string) => ({
  isError: true,
  content: [{ type: "text" as const, text: message }],
});

function score(item: ProCatalogItem, query: string) {
  const normalized = query.toLowerCase();
  const name = item.name.toLowerCase();
  const title = item.title.toLowerCase();
  if (name === normalized || title === normalized) return 100;
  if (name.includes(normalized) || title.includes(normalized)) return 60;
  if (item.description.toLowerCase().includes(normalized)) return 30;
  return 0;
}

function summary(item: ProCatalogItem) {
  return {
    slug: item.name,
    name: item.title,
    description: item.description,
    platform: item.platform,
  };
}

/**
 * What to try when a slug is not installable: a page's variants (installed
 * as `<page>-<variant>`), else the closest names.
 */
function closest(items: ProCatalogItem[], slug: string) {
  const variants = items.filter((item) => item.name.startsWith(`${slug}-`));
  if (variants.length) {
    return {
      note: `"${slug}" is a page with separate variants; install one of them.`,
      variants: variants.map(summary),
    };
  }
  const words = slug.split("-").filter(Boolean);
  const matches = items
    .map((item) => ({
      item,
      relevance: words.reduce((total, word) => total + score(item, word), 0),
    }))
    .filter(({ relevance }) => relevance > 0)
    .sort((a, b) => b.relevance - a.relevance)
    .slice(0, 5)
    .map(({ item }) => item.name);
  return {
    note: `"${slug}" is not an installable beUI Pro slug for this license.${
      matches.length ? ` Closest: ${matches.join(", ")}.` : ""
    } Use search_components to find one.`,
  };
}

const notFound = (cause: unknown) =>
  cause instanceof ProRegistryError && cause.status === 404;

/** Matches a search term against a mobile item's name, slug, kind and text. */
function matchesMobile(
  item: { slug: string; name: string; description: string; kind: string },
  query: string,
) {
  const normalized = query.toLowerCase();
  return [item.slug, item.name, item.description, item.kind].some((field) =>
    field.toLowerCase().includes(normalized),
  );
}

export function createProServer(env: ProEnv, authorization: string) {
  const server = new McpServer({
    name: "beUI Pro",
    version: "0.1.0",
  });

  server.registerTool(
    "list_components",
    {
      description:
        "List every installable beUI Pro premium animated block and component available to this license.",
      inputSchema: {},
    },
    async () => {
      try {
        const items = await getProCatalog(env, authorization);
        return json(items.map(summary));
      } catch (cause) {
        return error(
          `Failed to list beUI Pro components: ${(cause as Error).message}`,
        );
      }
    },
  );

  server.registerTool(
    "search_components",
    {
      description:
        "Search installable beUI Pro blocks and components by name, slug, or description. Returns the closest matches first.",
      inputSchema: {
        query: z
          .string()
          .min(1)
          .describe("Search term, such as 'hero', 'social proof', or 'pricing'."),
      },
    },
    async ({ query }) => {
      try {
        const items = await getProCatalog(env, authorization);
        const matches = items
          .map((item) => ({ item, relevance: score(item, query) }))
          .filter(({ relevance }) => relevance > 0)
          .sort((a, b) => b.relevance - a.relevance)
          .map(({ item }) => summary(item));
        return json(matches);
      } catch (cause) {
        return error(
          `Failed to search beUI Pro components: ${(cause as Error).message}`,
        );
      }
    },
  );

  server.registerTool(
    "list_mobile_components",
    {
      description:
        "List the beUI Pro React Native blocks and screens for Expo and React Native that this license includes. Install one with get_component or get_install_command using its install slug (native-<slug>). Requires a Mobile or Web + Mobile license.",
      inputSchema: {
        query: z
          .string()
          .min(1)
          .optional()
          .describe("Optional search term, such as 'login', 'paywall', or 'tab bar'."),
        kind: z
          .enum(["block", "screen", "template"])
          .optional()
          .describe("Optional filter: a block, a full screen, or an app template."),
      },
    },
    async ({ query, kind }) => {
      try {
        const components = await getProMobileComponents(env, authorization);
        if (components.length === 0) {
          return error(
            "This license doesn't include beUI Pro for mobile. React Native items need a Mobile or Web + Mobile license: https://pro.beui.dev/#pricing",
          );
        }
        return json(
          components
            .filter((item) => !kind || item.kind === kind)
            .filter((item) => !query || matchesMobile(item, query))
            .map((item) => ({
              slug: item.install_slug,
              name: item.name,
              description: item.description,
              kind: item.kind,
              page: item.page_url,
              expoSdk: item.expo_sdk,
            })),
        );
      } catch (cause) {
        return error(
          `Failed to list beUI Pro mobile components: ${(cause as Error).message}`,
        );
      }
    },
  );

  server.registerTool(
    "get_component",
    {
      description:
        "Get a licensed beUI Pro item with its dependencies, its props and the types they take (each with a description), and complete source files. Use the returned source to install or adapt the block in the current project; get_component_docs has usage and composition.",
      inputSchema: {
        slug: z
          .string()
          .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
          .describe("An exact slug returned by list_components or search_components."),
      },
    },
    async ({ slug }) => {
      try {
        const item = await getProEntry(env, authorization, slug);
        return json({
          slug: item.name,
          name: item.title,
          description: item.description,
          dependencies: item.dependencies,
          registryDependencies: item.registryDependencies,
          install: proInstallCommand(item.name, "bun"),
          requiredRegistries: PRO_REGISTRY_SETUP,
          docs: item.meta?.docsUrl ?? item.docs,
          props: item.meta?.props ?? [],
          types: item.meta?.types ?? [],
          files: item.files.map((file) => ({
            path: file.path,
            target: file.target,
            type: file.type,
            content: file.content,
          })),
        });
      } catch (cause) {
        if (notFound(cause)) {
          const items = await getProCatalog(env, authorization).catch(() => []);
          return error(closest(items, slug).note);
        }
        return error(
          `Could not load beUI Pro component "${slug}": ${(cause as Error).message}`,
        );
      }
    },
  );

  server.registerTool(
    "get_component_docs",
    {
      description:
        "Get a beUI Pro item's documentation as Markdown: install command, usage code, every prop with its type, default and description, the data types its props take, and composition. React Native items return their variants, install commands and libraries; their props are in the source from get_component. Read this before writing code that uses the block.",
      inputSchema: {
        slug: z
          .string()
          .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
          .describe(
            "A page slug such as 'churn-breakdown', or an install slug such as 'churn-breakdown-reasons' or, for React Native, 'native-agenda-screen'.",
          ),
      },
    },
    async ({ slug }) => {
      try {
        const text = await getProMarkdown(env, authorization, slug);
        return { content: [{ type: "text" as const, text }] };
      } catch (cause) {
        return error(
          `No docs for "${slug}": ${(cause as Error).message} Use search_components to find a valid slug.`,
        );
      }
    },
  );

  server.registerTool(
    "get_setup",
    {
      description:
        "One-time project setup for beUI Pro: what a project needs, the components.json registries, and the BEUI_PRO_TOKEN environment variable the shadcn CLI sends. Call this once before installing Pro items into a new project.",
      inputSchema: {},
    },
    async () =>
      json({
        requirements: [
          "React 18 or 19",
          "Tailwind CSS v4",
          "the shadcn CLI (npx shadcn@latest init, once)",
        ],
        steps: [
          "Add both registries below to components.json under `registries`. Pro items depend on free @beui components.",
          "Set BEUI_PRO_TOKEN to the license key in the environment the CLI runs in (for example .env.local). Never commit it.",
          "Install an item with get_install_command's command. It brings its files, npm dependencies and beUI theme tokens.",
        ],
        requiredEnvironmentVariable: "BEUI_PRO_TOKEN",
        requiredRegistries: PRO_REGISTRY_SETUP,
        docs: "https://pro.beui.dev/components/installation.md",
      }),
  );

  server.registerTool(
    "get_install_command",
    {
      description:
        "Get the authenticated shadcn CLI install command and required components.json registry configuration for an installable beUI Pro item.",
      inputSchema: {
        slug: z
          .string()
          .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
          .describe("An exact slug returned by list_components or search_components."),
        packageManager: z
          .enum(["bun", "npm", "pnpm", "yarn"])
          .default("bun")
          .describe("Package manager. Defaults to bun."),
      },
    },
    async ({ slug, packageManager }) => {
      try {
        // The license's catalog lists exactly what it can install, so it
        // checks the slug and entitlement without loading any source.
        const items = await getProCatalog(env, authorization);
        const item = items.find((entry) => entry.name === slug);
        const pm = packageManager as ProPackageManager;
        if (!item) {
          const suggestion = closest(items, slug);
          return "variants" in suggestion && suggestion.variants
            ? json({
                slug,
                note: suggestion.note,
                variants: suggestion.variants.map((variant) => ({
                  ...variant,
                  command: proInstallCommand(variant.slug, pm),
                })),
              })
            : error(suggestion.note);
        }
        return json({
          slug: item.name,
          packageManager: pm,
          command: proInstallCommand(item.name, pm),
          all: PRO_PACKAGE_MANAGERS.map((manager) => ({
            packageManager: manager,
            command: proInstallCommand(item.name, manager),
          })),
          requiredEnvironmentVariable: "BEUI_PRO_TOKEN",
          requiredRegistries: PRO_REGISTRY_SETUP,
        });
      } catch (cause) {
        return error(
          `Could not create an install command for "${slug}": ${(cause as Error).message}`,
        );
      }
    },
  );

  // The same public icon tools as the free server, so Pro users need no second connection.
  registerIconTools(server, env);

  return server;
}
