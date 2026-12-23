import { useTranslations } from "use-intl";
import { Link } from "@/lib/navigation";
import type { UsageInstall } from "@/lib/usage-install";
import { CopyButton } from "./copy-button";

/** Above usage code that needs more beUI items than the page installs. */
export function UsageInstallNote({ install }: { install: UsageInstall }) {
  const t = useTranslations("Docs.component");
  return (
    <div className="mt-2 flex items-center justify-between gap-3 border-y border-border py-2 pr-2 pl-4 text-xs text-muted-foreground">
      <p className="flex min-w-0 flex-wrap gap-x-2 gap-y-1">
        <span>{t("alsoUses")}</span>
        {install.items.map((item) => (
          <Link
            key={item.slug}
            prefetch={false}
            href={item.href}
            className="rounded-sm font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            {item.name}
          </Link>
        ))}
      </p>
      <CopyButton
        text={install.command}
        label={t("copyInstall")}
        eventName="copy_install_command"
        eventLabel={install.items.map((item) => item.slug).join(",")}
        className="shrink-0"
      />
    </div>
  );
}
