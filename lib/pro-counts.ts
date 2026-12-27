import { FALLBACK_PRO_COUNTS, type ProCounts } from "@/components/app/pro-counts";

/** beUI Pro's public catalog: every item with its install slugs, no token needed. */
const PRO_CATALOG_URL = "https://pro.beui.dev/catalog.json";

interface CatalogItem {
  slug: string;
  category: string;
  install_slugs: string[];
}

function isCatalogItem(value: unknown): value is CatalogItem {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Partial<CatalogItem>;
  return typeof item.slug === "string" && typeof item.category === "string" && Array.isArray(item.install_slugs);
}

/**
 * Variants an item ships. A page with several can also list its own slug,
 * which usually installs the whole collection. The catalog doesn't say which,
 * so it is left out: the total may run a little low, never high.
 */
function countVariants({ slug, install_slugs }: CatalogItem) {
  if (install_slugs.length <= 1) return 1;
  return install_slugs.filter((install) => install !== slug).length;
}

/** "383" reads as "380+". */
const roundDown = (count: number) => Math.floor(count / 10) * 10;

/** Counts from the catalog, or null when it isn't the shape we expect. */
function countCatalog(data: unknown): ProCounts | null {
  const items = (data as { items?: unknown } | null)?.items;
  if (!Array.isArray(items) || !items.every(isCatalogItem)) return null;
  const total = (...categories: string[]) =>
    items
      .filter((item) => categories.includes(item.category))
      .reduce((sum, item) => sum + countVariants(item), 0);
  // Templates and illustrations stay out: the copy lists them on their own.
  const counts = {
    blocks: roundDown(total("block", "page", "component")),
    mobile: roundDown(total("mobile")),
  };
  return counts.blocks > 0 && counts.mobile > 0 ? counts : null;
}

async function fetchProCounts(): Promise<ProCounts> {
  try {
    const response = await fetch(PRO_CATALOG_URL, { signal: AbortSignal.timeout(5000) });
    if (response.ok) {
      const counts = countCatalog(await response.json());
      if (counts) return counts;
    }
    console.warn(`beUI Pro catalog: unusable response (${response.status}), using the fallback counts.`);
  } catch (error) {
    console.warn("beUI Pro catalog: unreachable, using the fallback counts.", error);
  }
  return FALLBACK_PRO_COUNTS;
}

let cached: Promise<ProCounts> | undefined;

/** What beUI Pro includes right now. Fetched once per build, for every page. */
export function getProCounts() {
  cached ??= fetchProCounts();
  return cached;
}
