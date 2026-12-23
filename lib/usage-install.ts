import { allShadcnTargets, buildShadcnItem, type RegistryTarget } from "@/lib/registry-server";
import { readOptionalSourceFile, resolveSourceImport } from "@/lib/source-files";
import { variantCopy } from "@/lib/variant-copy";
import { docsPathFor } from "@/lib/variant-pages";

/** The other beUI items an example uses, with one command that adds everything. */
export type UsageInstall = {
  items: { slug: string; name: string; href: string }[];
  command: string;
};

const INTERNAL_IMPORT = /from\s+["']((?:@\/|\.)[^"']+)["']/g;

const shipped = new Map<string, Promise<Set<string>>>();

/** The files `@beui/<slug>` adds to a project. */
function shippedFiles(target: RegistryTarget) {
  let files = shipped.get(target.slug);
  if (!files) {
    files = buildShadcnItem(target.categorySlug, target.slug, { includeContent: false }).then(
      (item) => new Set(item?.files.map((file) => file.path)),
    );
    shipped.set(target.slug, files);
  }
  return files;
}

/**
 * Checks an example's usage code against what `@beui/<installSlug>` adds.
 * `install` lists the items the reader must add besides it, or is null when
 * the item is enough. `missing` holds imports no item provides: broken usage
 * code, which `check:registry` rejects.
 */
export async function resolveUsageInstall(
  installSlug: string,
  usageFile: string,
): Promise<{ install: UsageInstall | null; missing: string[] }> {
  const targets = allShadcnTargets();
  const own = targets.find((target) => target.slug === installSlug);
  const source = await readOptionalSourceFile(usageFile);
  if (!own || !source) return { install: null, missing: [] };

  const ownFiles = await shippedFiles(own);
  const missing: string[] = [];
  const extra = new Map<string, RegistryTarget>();
  for (const [, spec] of source.matchAll(INTERNAL_IMPORT)) {
    const path = (await resolveSourceImport(spec, usageFile))?.path;
    if (path && ownFiles.has(path)) continue;
    const target = targets.find((candidate) => candidate.file === path);
    if (target) extra.set(target.slug, target);
    else missing.push(spec);
  }

  // Skip an item that another one already brings along.
  const items: RegistryTarget[] = [];
  for (const target of extra.values()) {
    const others = [...extra.values()].filter((other) => other !== target);
    const covered = await Promise.all(
      others.map(async (other) => {
        if (!(await shippedFiles(other)).has(target.file)) return false;
        // Two items that ship each other: keep the first.
        const mutual = (await shippedFiles(target)).has(other.file);
        return !mutual || items.includes(other);
      }),
    );
    if (!covered.includes(true)) items.push(target);
  }
  if (!items.length) return { install: null, missing };

  return {
    install: {
      items: items.map((target) => ({
        slug: target.slug,
        name: variantCopy[target.slug]?.name ?? target.name,
        href: docsPathFor(target.categorySlug, target.pageSlug, target.slug),
      })),
      command: `npx shadcn@latest add ${[installSlug, ...items.map((target) => target.slug)]
        .map((slug) => `@beui/${slug}`)
        .join(" ")}`,
    },
    missing,
  };
}
