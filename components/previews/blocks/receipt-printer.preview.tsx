"use client";

import { Coffee } from "lucide-react";
import { useState } from "react";
import {
  ReceiptBarcode,
  ReceiptPrinter,
  ReceiptRow,
  ReceiptRule,
} from "@/components/motion/receipt-printer";

const ITEMS = [
  { name: "1x Flat white", price: "$4.50" },
  { name: "2x Almond croissant", price: "$10.50" },
  { name: "1x Cold brew", price: "$5.75" },
];

export function ReceiptPrinterPreview() {
  const [printed, setPrinted] = useState(false);

  return (
    <ReceiptPrinter
      printed={printed}
      onPrint={() => setPrinted(true)}
      onTear={() => setPrinted(false)}
      stamp="Paid"
      sound
    >
      <Coffee aria-hidden="true" className="size-6 self-center" strokeWidth={1.75} />
      <p className="text-center font-semibold text-sm">Corner Coffee</p>
      <ReceiptRow label="Order 0142" value="Table 6" className="text-muted-foreground" />
      <ReceiptRule className="my-1" />
      {ITEMS.map((item) => (
        <ReceiptRow key={item.name} label={item.name} value={item.price} />
      ))}
      <ReceiptRule className="my-1" />
      <ReceiptRow label="Tax" value="$1.66" className="text-muted-foreground" />
      <ReceiptRow label="Total" value="$22.41" className="font-semibold text-base" />
      <ReceiptBarcode value="0142 8836 20" className="pt-3" />
    </ReceiptPrinter>
  );
}
