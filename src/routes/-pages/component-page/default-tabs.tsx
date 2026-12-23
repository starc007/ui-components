import { useTranslations } from "use-intl";
import { PreviewCard } from "@/components/app/docs/preview-card";
import { getPreview } from "@/components/previews";
import type { SourceView } from "./types";

export function DefaultTabs({
  category,
  slug,
  usage,
  usageInstall,
  bundle,
}: SourceView & {
  category: string;
  slug: string;
}) {
  const t = useTranslations("Docs.component");
  const Preview = getPreview(category, slug);
  return (
    <section id="preview" className="mt-12 scroll-mt-24">
      <h2 className="sr-only">{t("preview")}</h2>
      <PreviewCard
        stageId="preview-stage"
        minHeight="min-h-[360px]"
        preview={Preview ? <Preview /> : null}
        usage={usage}
        usageInstall={usageInstall}
        bundle={bundle}
      />
    </section>
  );
}
