import { useTranslations } from "use-intl";
import { cn } from "@/lib/utils";
import { SPONSORS } from "./landing-data";

/** Diamond sponsors as one centered band of wordmarks. */
export function SponsorRow({
  placement,
  className,
}: {
  /** UTM content tag, so each variant's clicks stay separable. */
  placement: string;
  className?: string;
}) {
  const t = useTranslations("Landing.home");
  return (
    <section
      aria-labelledby={`sponsors-${placement}`}
      className={cn("flex flex-col items-center gap-5", className)}
    >
      <h2
        id={`sponsors-${placement}`}
        className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground"
      >
        {t("sponsoredBy")}
      </h2>
      <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 sm:gap-x-12">
        {SPONSORS.map((sponsor) => (
          <a
            key={sponsor.domain}
            href={`https://${sponsor.domain}/?utm_source=beui&utm_medium=referral&utm_campaign=sponsorship&utm_content=${placement}`}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-2.5 rounded-full px-2 py-1 text-foreground opacity-80 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <img
              src={`/sponsors/${sponsor.icon}-light.svg`}
              alt=""
              loading="lazy"
              width={32}
              height={32}
              className="size-7 sm:size-8 dark:hidden"
            />
            <img
              src={`/sponsors/${sponsor.icon}-dark.svg`}
              alt=""
              loading="lazy"
              width={32}
              height={32}
              className="hidden size-7 sm:size-8 dark:block"
            />
            <span className="text-xl font-medium tracking-tight sm:text-2xl">{sponsor.name}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
