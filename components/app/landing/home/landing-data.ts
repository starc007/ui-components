import summary from "@/lib/native/summary.json";
import { type CategoryEntry, INSTALLABLE_COUNT } from "@/lib/registry";

export type Launch = {
  category: string;
  slug: string;
  name: string;
  previewKey: string;
  /** Ship date, `YYYY-MM-DD`. */
  launchedAt: string;
};

/**
 * The latest launches, newest first, named after their newest variant. Ranked
 * by date alone, not by age, so the prerendered page and the browser agree on
 * the list however long ago the site was built. Sounds have nothing to show in
 * a tile, so they are left out.
 */
export function latestLaunches(source: CategoryEntry[], count: number): Launch[] {
  return source
    .filter((category) => category.slug !== "sounds")
    .flatMap((category) =>
      category.components.flatMap((component): Launch[] => {
        const { slug, launchedAt } = component;
        if (!launchedAt) return [];
        const variant = component.examples
          ?.filter((example) => (example.launchedAt ?? "") >= launchedAt)
          .sort((a, b) => (b.launchedAt ?? "").localeCompare(a.launchedAt ?? ""))[0];
        return [
          {
            category: category.slug,
            slug,
            name: variant?.name ?? component.name,
            previewKey: (variant ?? component.examples?.[0])?.previewKey ?? `${category.slug}/${slug}`,
            launchedAt: variant?.launchedAt ?? launchedAt,
          },
        ];
      }),
    )
    .sort((a, b) => b.launchedAt.localeCompare(a.launchedAt))
    .slice(0, count);
}

export const WEB_COUNT = INSTALLABLE_COUNT;
export const NATIVE_COUNT = summary.variants;

export const PRO_URL = (content: string) =>
  `https://pro.beui.dev/?utm_source=beui&utm_medium=referral&utm_campaign=free_to_pro&utm_content=${content}`;

export const SPONSORS = [
  { name: "Tracwell", domain: "tracwell.app", icon: "tracwell-icon" },
  { name: "Illos", domain: "illos.dev", icon: "illos-icon" },
  { name: "Airtime", domain: "useairtime.app", icon: "airtime-icon" },
];
