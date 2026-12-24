export type ProRegistryFile = {
  path: string;
  type: string;
  target: string;
  content?: string;
};

export type ProRegistryItem = {
  name: string;
  type: "registry:block";
  title: string;
  description: string;
  author: string;
  dependencies: string[];
  registryDependencies: string[];
  /** One line pointing at the item's docs page. */
  docs?: string;
  /** Props and the object types they take, with descriptions, and the
   * Markdown docs URL. Missing on items with no documented API. */
  meta?: {
    docsUrl: string;
    props: unknown[];
    types: unknown[];
  };
  files: ProRegistryFile[];
};

/** An installable item as `/r/catalog.json` lists it: no file lists. */
export type ProCatalogItem = {
  name: string;
  title: string;
  description: string;
  platform: "web" | "mobile";
};

/** A React Native item in the Pro agent index (`/r`), for Mobile licenses. */
export type ProMobileComponent = {
  slug: string;
  name: string;
  description: string;
  platform: "mobile";
  kind: "block" | "screen" | "template";
  install_slug: string;
  item_url: string;
  page_url: string;
  expo_sdk: number;
};

export class ProRegistryError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ProRegistryError";
  }
}

function base(env: { PRO_REGISTRY_URL?: string }) {
  return (env.PRO_REGISTRY_URL ?? "https://pro.beui.dev").replace(/\/$/, "");
}

async function fetchJson<T>(url: string, authorization: string): Promise<T> {
  // Private source must never enter caches.default or a shared Worker cache.
  const response = await fetch(url, {
    headers: {
      accept: "application/json",
      authorization,
    },
    cf: { cacheTtl: 0 },
  });

  if (!response.ok) {
    const message =
      response.status === 401
        ? "The beUI Pro token is invalid or expired."
        : response.status === 404
          ? "The requested beUI Pro component was not found."
          : `The beUI Pro registry responded with status ${response.status}.`;
    throw new ProRegistryError(message, response.status);
  }

  return (await response.json()) as T;
}

/** The license's installable items for listing and search: about 90 KB,
 * where registry.json, with every item's file list, is about 650 KB. */
export async function getProCatalog(
  env: { PRO_REGISTRY_URL?: string },
  authorization: string,
) {
  const catalog = await fetchJson<{ items: ProCatalogItem[] }>(
    `${base(env)}/r/catalog.json`,
    authorization,
  );
  return catalog.items;
}

/** The license's React Native items; empty without mobile access. */
export async function getProMobileComponents(
  env: { PRO_REGISTRY_URL?: string },
  authorization: string,
) {
  const index = await fetchJson<{ mobile_components?: ProMobileComponent[] }>(
    `${base(env)}/r`,
    authorization,
  );
  return index.mobile_components ?? [];
}

export function getProEntry(
  env: { PRO_REGISTRY_URL?: string },
  authorization: string,
  slug: string,
) {
  return fetchJson<ProRegistryItem>(
    `${base(env)}/r/${encodeURIComponent(slug)}.json`,
    authorization,
  );
}

async function fetchMarkdown(url: string) {
  const response = await fetch(url, {
    headers: { accept: "text/markdown" },
  });
  return response.ok ? response.text() : null;
}

/**
 * An item's docs as Markdown: usage, every prop with its type, default and
 * description, and the types they take. The docs pages are public. A page
 * slug resolves directly, web first and then React Native; an install slug
 * (a page's variant, or `native-<slug>`) resolves through its registry item,
 * which checks the license too.
 */
export async function getProMarkdown(
  env: { PRO_REGISTRY_URL?: string },
  authorization: string,
  slug: string,
) {
  // `native-` slugs are always install slugs, never pages.
  if (!slug.startsWith("native-")) {
    const page = `${encodeURIComponent(slug)}.md`;
    const direct =
      (await fetchMarkdown(`${base(env)}/components/${page}`)) ??
      (await fetchMarkdown(`${base(env)}/components/mobile/${page}`));
    if (direct) return direct;
  }

  const item = await getProEntry(env, authorization, slug);
  const docsUrl = item.meta?.docsUrl;
  const viaItem = docsUrl ? await fetchMarkdown(docsUrl) : null;
  if (!viaItem) {
    throw new ProRegistryError(`No docs page for "${slug}".`, 404);
  }
  return viaItem;
}

const PM_PREFIX = {
  bun: "bunx --bun",
  npm: "npx",
  pnpm: "pnpm dlx",
  yarn: "yarn dlx",
} as const;

export type ProPackageManager = keyof typeof PM_PREFIX;
export const PRO_PACKAGE_MANAGERS = Object.keys(
  PM_PREFIX,
) as ProPackageManager[];

export function proInstallCommand(slug: string, pm: ProPackageManager) {
  return `${PM_PREFIX[pm]} shadcn@latest add @beui-pro/${slug}`;
}

export const PRO_REGISTRY_SETUP = {
  "@beui": "https://beui.dev/r/{name}.json",
  "@beui-pro": {
    url: "https://pro.beui.dev/r/{name}.json",
    headers: {
      Authorization: "Bearer ${BEUI_PRO_TOKEN}",
    },
  },
} as const;
