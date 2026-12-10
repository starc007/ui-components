import { useTranslations } from "use-intl";
import { formatUsd, sale, salePrice } from "@/components/app/sale";

/** The sale price line on the sidebar Pro cards: was, now, and the end date. */
export function ProSalePrice({ dollars }: { dollars: number }) {
  const t = useTranslations("Docs.proSale");
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-2 text-xs leading-5 text-muted-foreground">
      <span className="font-medium text-foreground">
        {t.rich("price", {
          was: formatUsd(dollars),
          price: formatUsd(salePrice(dollars)),
          del: (chunks) => <del className="font-normal text-muted-foreground">{chunks}</del>,
        })}
      </span>
      <span>{t("ends", { end: sale.endLabel })}</span>
    </p>
  );
}
