import { messages } from "@/i18n/messages";
import { getTranslations } from "@/i18n/server";
import { native } from "@/lib/native";
import { INSTALLABLE_COUNT } from "@/lib/registry";

export const ABOUT_PATH = "/about";

const ABOUT_LINKS = {
  github: "https://github.com/starc007/ui-components",
  native: "https://github.com/starc007/beui-native",
  pro: "https://pro.beui.dev",
  x: "https://x.com/saurra3h",
} as const;

export type AboutSection = { heading: string; paragraphs?: string[]; list?: string[] };

/**
 * The /about copy from `Pages.about`, with live component counts. Server only:
 * the page's static server function and its Markdown twin both read it.
 */
export function aboutCopy() {
  const t = getTranslations("Pages.about");
  const copy = messages.Pages.about;
  return {
    title: copy.meta.title,
    description: copy.meta.description,
    heading: copy.heading,
    intro: t("intro", { components: INSTALLABLE_COUNT, native: native.components.length }),
    sections: copy.sections as AboutSection[],
    linksHeading: copy.linksHeading,
    links: (Object.keys(ABOUT_LINKS) as (keyof typeof ABOUT_LINKS)[]).map((key) => ({
      label: copy.links[key],
      href: ABOUT_LINKS[key],
    })),
  };
}
