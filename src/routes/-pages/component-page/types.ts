import type { ComponentPropsDoc } from "@/lib/props-extractor";
import type { ComponentCredit, ComponentExample } from "@/lib/registry";
import type { SourceBundle, SourceRef } from "@/lib/source-cache";
import type { UsageInstall } from "@/lib/usage-install";

export type ComponentPageInput = { category: string; slug: string };

/** The code under a preview: its usage file and everything it installs. */
export type SourceView = {
  usage: SourceRef;
  /** Other beUI items the usage code needs. */
  usageInstall: UsageInstall | null;
  bundle: SourceBundle;
};

export type ExampleData = SourceView & {
  example: ComponentExample;
  propsDocs: ComponentPropsDoc[];
};

export type CreditGroup = { credit: ComponentCredit; examples: ComponentExample[] };

export type VariantCardData = {
  slug: string;
  name: string;
  previewKey: string;
  href: string;
  badge: "new" | null;
  launchedAt: string | null;
};
