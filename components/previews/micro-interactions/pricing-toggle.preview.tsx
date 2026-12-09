"use client";

import { useState } from "react";
import { type PricingPeriod, PricingToggle } from "@/components/motion/pricing-toggle";
import { useAutoplay } from "./autoplay";

export function PricingTogglePreview() {
  const [period, setPeriod] = useState<PricingPeriod>("monthly");
  const stage = useAutoplay(
    () => setPeriod((value) => (value === "monthly" ? "yearly" : "monthly")),
    2000,
  );

  return (
    <div {...stage}>
      <PricingToggle sound monthly={24} yearly={19} period={period} onPeriodChange={setPeriod} />
    </div>
  );
}
