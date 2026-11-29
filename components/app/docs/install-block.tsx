import { InstallCommand } from "@/components/app/docs/install-command";
import { InstallTabs } from "@/components/app/docs/install-tabs";
import { ManualInstall } from "@/components/app/docs/manual-install";
import type { SourceBundle } from "@/lib/source-cache";

/**
 * Install UI for a component: the shadcn CLI command plus a shadcn-free
 * manual path (deps, theme, the files to add), switchable via tabs.
 */
export function InstallBlock({
  slug,
  bundle,
}: {
  slug: string;
  bundle: SourceBundle | null;
}) {
  return (
    <InstallTabs
      cli={<InstallCommand slug={slug} />}
      manual={bundle ? <ManualInstall bundle={bundle} /> : null}
    />
  );
}
