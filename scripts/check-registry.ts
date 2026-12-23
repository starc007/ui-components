import { existsSync, readFileSync } from "node:fs";
import { agentPicker, pickerSlugs } from "../lib/agent-picker";
import { allComponents, INSTALL_SLUGS, isInstallable } from "../lib/registry";
import { SKILL_PATH, syncedSkill } from "./sync-skill";
import { componentAbout } from "../lib/component-about";
import { componentDates } from "../lib/component-dates";
import { componentSeo, SEO_DESCRIPTION_MAX, SEO_TITLE_MAX } from "../lib/component-seo";
import { componentSummaries, SUMMARY_MAX } from "../lib/component-summaries";
import { seoPages } from "../lib/seo-pages";
import { variantCopy, VARIANT_SUMMARY_MAX } from "../lib/variant-copy";
import { allVariantPages } from "../lib/variant-pages";
import { changelogEntries } from "../lib/changelog";
import { allShadcnTargets, buildEntry, buildShadcnItem } from "../lib/registry-server";
import { readSourceFile, resolveSourceImport } from "../lib/source-files";
import { getComponentProps, getReferencedTypes } from "../lib/props-extractor";
import { redirectMatches, redirectSources } from "../lib/redirects";
import { sitemap } from "../lib/sitemap";

const errors: string[] = [];
const slugLabels = new Map<string, string[]>();
const installSlugLabels = new Map<string, string[]>();
/** The files each install slug adds to a project. */
const shippedFiles = new Map<string, Set<string>>();

for (const component of allComponents()) {
  const label = `${component.category.slug}/${component.slug}`;
  slugLabels.set(component.slug, [...(slugLabels.get(component.slug) ?? []), label]);

  try {
    componentDates(component.category.slug, component.slug);
  } catch (error) {
    errors.push(`${label}: ${(error as Error).message}`);
  }

  try {
    const entry = await buildEntry(component.category.slug, component.slug);
    if (!entry) {
      errors.push(`${label}: registry entry was not created`);
    } else if (entry.files.length === 0) {
      errors.push(`${label}: registry entry has no files`);
    }
  } catch (error) {
    errors.push(`${label}: ${(error as Error).message}`);
  }

  for (const example of component.examples ?? []) {
    for (const file of [example.file, example.previewFile]) {
      try {
        await readSourceFile(file);
      } catch (error) {
        errors.push(`${label}/${example.slug}: ${(error as Error).message}`);
      }
    }
  }
}

for (const target of allShadcnTargets()) {
  const label = `${target.categorySlug}/${target.slug}`;
  installSlugLabels.set(target.slug, [...(installSlugLabels.get(target.slug) ?? []), label]);

  try {
    const item = await buildShadcnItem(target.categorySlug, target.slug);
    if (!item) {
      errors.push(`${label}: shadcn item was not created`);
    } else if (item.files.length === 0) {
      errors.push(`${label}: shadcn item has no files`);
    } else {
      shippedFiles.set(target.slug, new Set(item.files.map((file) => file.path)));
    }
  } catch (error) {
    errors.push(`${label}: ${(error as Error).message}`);
  }
}

// A page with examples credits each example, so a byline under the title can't
// claim designs its contributor didn't build.
for (const component of allComponents()) {
  if (component.credit && component.examples?.length) {
    errors.push(
      `${component.category.slug}/${component.slug}: move credit onto the examples the contributor built`,
    );
  }
}

// Every component page needs About notes plus a search title and description
// within the limits search results display, all written without em dashes.
for (const component of allComponents()) {
  const label = `${component.category.slug}/${component.slug}`;
  const about = componentAbout[component.slug];
  if (!about) {
    errors.push(`${label}: missing entry in lib/component-about.ts`);
  } else if (/\u2014/.test(JSON.stringify(about))) {
    errors.push(`${label}: About copy contains an em dash`);
  }
  const summary = componentSummaries[component.slug];
  if (!summary) {
    errors.push(`${label}: missing summary in lib/component-summaries.ts`);
  } else {
    if (summary.length > SUMMARY_MAX) {
      errors.push(`${label}: summary is ${summary.length} chars (max ${SUMMARY_MAX})`);
    }
    if (/—/.test(summary)) errors.push(`${label}: summary contains an em dash`);
  }
  const seo = componentSeo[component.slug];
  if (!seo) {
    errors.push(`${label}: missing entry in lib/component-seo.ts`);
    continue;
  }
  if (seo.title.length > SEO_TITLE_MAX) {
    errors.push(`${label}: SEO title is ${seo.title.length} chars (max ${SEO_TITLE_MAX})`);
  }
  if (seo.description.length > SEO_DESCRIPTION_MAX) {
    errors.push(
      `${label}: SEO description is ${seo.description.length} chars (max ${SEO_DESCRIPTION_MAX})`,
    );
  }
  if (/\u2014/.test(seo.title + seo.description)) {
    errors.push(`${label}: SEO copy contains an em dash`);
  }
}

const componentSlugs = new Set(allComponents().map((component) => component.slug));
for (const slug of [
  ...Object.keys(componentSeo),
  ...Object.keys(componentAbout),
  ...Object.keys(componentSummaries),
]) {
  if (!componentSlugs.has(slug)) errors.push(`SEO, About or summary entry "${slug}" has no component`);
}

// Variant pages: every one needs its own name, search copy and summary.
const variantInstallSlugs = new Set<string>();
for (const { category, comp, example } of allVariantPages()) {
  const label = `${category}/${comp.slug}/${example.slug}`;
  variantInstallSlugs.add(example.installSlug);
  const copy = variantCopy[example.installSlug];
  if (!copy) {
    errors.push(`${label}: missing entry "${example.installSlug}" in lib/variant-copy.ts`);
    continue;
  }
  if (!copy.name.trim()) errors.push(`${label}: variant name is empty`);
  if (copy.title.length > SEO_TITLE_MAX) {
    errors.push(`${label}: variant title is ${copy.title.length} chars (max ${SEO_TITLE_MAX})`);
  }
  if (copy.description.length > SEO_DESCRIPTION_MAX) {
    errors.push(
      `${label}: variant description is ${copy.description.length} chars (max ${SEO_DESCRIPTION_MAX})`,
    );
  }
  if (copy.summary.length > VARIANT_SUMMARY_MAX) {
    errors.push(`${label}: variant summary is ${copy.summary.length} chars (max ${VARIANT_SUMMARY_MAX})`);
  }
  if (/—/.test(JSON.stringify(copy))) errors.push(`${label}: variant copy contains an em dash`);
}
for (const slug of Object.keys(variantCopy)) {
  if (!variantInstallSlugs.has(slug)) errors.push(`Variant copy "${slug}" has no variant page`);
}

// Alternatives and guides pages: search copy limits, real component links,
// unique slugs and enough substance to stand on their own.
for (const kind of ["alternatives", "guides"] as const) {
  const seen = new Set<string>();
  for (const page of seoPages(kind)) {
    const label = `/${kind}/${page.slug}`;
    if (seen.has(page.slug)) errors.push(`${label}: duplicate slug`);
    seen.add(page.slug);
    if (page.title.length > SEO_TITLE_MAX) {
      errors.push(`${label}: title is ${page.title.length} chars (max ${SEO_TITLE_MAX})`);
    }
    if (page.description.length > SEO_DESCRIPTION_MAX) {
      errors.push(
        `${label}: description is ${page.description.length} chars (max ${SEO_DESCRIPTION_MAX})`,
      );
    }
    if (page.sections.length < 3) errors.push(`${label}: needs at least 3 sections`);
    if (page.faq.length < 3) errors.push(`${label}: needs at least 3 FAQ items`);
    if (/\u2014/.test(JSON.stringify(page))) errors.push(`${label}: contains an em dash`);
    for (const slug of page.components) {
      if (!componentSlugs.has(slug)) errors.push(`${label}: unknown component "${slug}"`);
    }
  }
}

// Changelog: one entry per ship date, newest first, each item tied to a real
// component when it names one.
changelogEntries.forEach((entry, index) => {
  const label = `changelog ${entry.date}`;
  const day = new Date(`${entry.date}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(entry.date) ||
    Number.isNaN(day.getTime()) ||
    day.toISOString().slice(0, 10) !== entry.date
  ) {
    errors.push(`${label}: date must be a real YYYY-MM-DD day`);
  }
  const previous = changelogEntries[index - 1];
  if (previous && previous.date <= entry.date) {
    errors.push(`${label}: entries must be newest first with one per date`);
  }
  if (entry.items.length === 0) errors.push(`${label}: has no items`);
  if (new Set(entry.items.map((item) => item.text)).size !== entry.items.length) {
    errors.push(`${label}: duplicate item text`);
  }
  if (/\u2014/.test(JSON.stringify(entry))) errors.push(`${label}: contains an em dash`);
  for (const item of entry.items) {
    if (item.component && !componentSlugs.has(item.component)) {
      errors.push(`${label}: unknown component "${item.component}"`);
    }
    if (item.href && !item.href.startsWith("/")) {
      errors.push(`${label}: href must be a site path, got "${item.href}"`);
    }
  }
});

// Cloudflare applies `_redirects` before it looks for a file, so a rule that
// matches a real page sends every visitor of that page somewhere else.
for (const { url } of sitemap()) {
  const path = new URL(url).pathname;
  for (const candidate of [path, `${path}.md`]) {
    const source = redirectSources().find((rule) => redirectMatches(rule, candidate));
    if (source) errors.push(`Redirect "${source}" shadows the page ${candidate}`);
  }
}

// The code shown as a component's usage (the docs Usage tab, its Markdown and
// what agents copy) must run in someone else's project: nothing from the site
// chrome or the demo helpers. A preview that needs those sets `usageFile` to a
// separate, plain composition instead.
const SITE_ONLY_IMPORT = /from\s+["']@\/components\/(?:app|previews)\//;
const INTERNAL_IMPORT = /from\s+["']((?:@\/|\.)[^"']+)["']/g;
// Every internal import must also exist after an install: a file the item
// itself adds, or the main file of another item the reader can add by slug.
const installableFiles = new Set(allShadcnTargets().map((target) => target.file));
for (const component of allComponents()) {
  const categorySlug = component.category.slug;
  const targets = component.examples?.length
    ? component.examples.map((example) => ({
        label: `${categorySlug}/${component.slug}/${example.slug}`,
        file: example.usageFile ?? example.previewFile,
        installSlug: isInstallable(example) ? example.installSlug : component.slug,
      }))
    : [
        {
          label: `${categorySlug}/${component.slug}`,
          file: component.usageFile ?? `components/previews/${categorySlug}/${component.slug}.preview.tsx`,
          installSlug: component.slug,
        },
      ];
  for (const { label, file, installSlug } of targets) {
    if (!existsSync(file)) continue;
    const source = readFileSync(file, "utf8");
    if (SITE_ONLY_IMPORT.test(source)) {
      errors.push(
        `${label}: usage code ${file} imports from the site or demo helpers; give it a plain usageFile`,
      );
      continue;
    }
    for (const [, spec] of source.matchAll(INTERNAL_IMPORT)) {
      const resolved = (await resolveSourceImport(spec, file))?.path;
      if (resolved && (shippedFiles.get(installSlug)?.has(resolved) || installableFiles.has(resolved))) continue;
      errors.push(
        `${label}: usage code ${file} imports "${spec}", which @beui/${installSlug} does not install; import a file it ships`,
      );
    }
  }
}

// Every prop, and every field of the data types props take (`CommandItem`),
// carries a description: the API table, the Markdown, the registry JSON and
// the MCP docs all show it, and an agent writing code against a component has
// nothing else to go on. Add a one-line JSDoc comment on the member.
const documentedFiles = new Set<string>();
for (const component of allComponents()) {
  const files = component.examples?.length
    ? component.examples.map((example) => example.file)
    : [component.file];
  for (const file of files) {
    if (documentedFiles.has(file) || file.startsWith("lib/sounds/")) continue;
    documentedFiles.add(file);
    for (const doc of getComponentProps(file)) {
      for (const prop of doc.props) {
        if (!prop.description) errors.push(`${file}: prop ${doc.displayName}.${prop.name} has no description`);
      }
    }
    for (const type of getReferencedTypes(file)) {
      for (const field of type.fields) {
        if (!field.description) errors.push(`${type.file}: field ${type.name}.${field.name} has no description`);
      }
    }
  }
}

// The beUI skill's picker and evals name install slugs an agent will run, so
// every one must exist, and SKILL.md must carry the table lib/agent-picker.ts
// generates (`bun scripts/sync-skill.ts` rewrites it).
const installable = new Set(INSTALL_SLUGS);
for (const row of agentPicker) {
  for (const slug of pickerSlugs(row)) {
    if (!installable.has(slug)) errors.push(`Skill picker "${row.ask}": "${slug}" is not an install slug`);
  }
}
const skill = readFileSync(SKILL_PATH, "utf8");
if (syncedSkill(skill) !== skill) {
  errors.push(`${SKILL_PATH}: picker table is out of date; run bun scripts/sync-skill.ts`);
}
const skillEvals = JSON.parse(readFileSync("skills/beui/evals.json", "utf8")) as {
  evals: { id: string; expected_slugs?: string[]; not_slugs?: string[] }[];
};
for (const item of skillEvals.evals) {
  for (const slug of [...(item.expected_slugs ?? []), ...(item.not_slugs ?? [])]) {
    if (!installable.has(slug)) errors.push(`Skill eval "${item.id}": "${slug}" is not an install slug`);
  }
}

for (const [slug, labels] of slugLabels) {
  if (labels.length > 1) {
    errors.push(`Duplicate component slug "${slug}" used by: ${labels.join(", ")}`);
  }
}

for (const [slug, labels] of installSlugLabels) {
  if (labels.length > 1) {
    errors.push(`Duplicate install slug "${slug}" used by: ${labels.join(", ")}`);
  }
}

if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}

console.log(`Validated ${allComponents().length} registry components.`);
