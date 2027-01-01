"use client";

import { useState } from "react";
import { Button } from "@/components/motion/button/base";
import { ReceiptPrinter, ReceiptRow, ReceiptRule } from "@/components/motion/receipt-printer";

const ITEMS = [
  { name: "Flat white", price: "$4.50" },
  { name: "Almond croissant", price: "$5.25" },
  { name: "Cold brew, large", price: "$5.75" },
];

export function ReceiptPrinterPreview() {
  const [printed, setPrinted] = useState(false);

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <ReceiptPrinter printed={printed} onTear={() => setPrinted(false)} sound>
        <p className="text-center font-semibold text-sm">Corner Coffee</p>
        <p className="text-center text-muted-foreground">Order 0142</p>
        <ReceiptRule className="my-1" />
        {ITEMS.map((item) => (
          <ReceiptRow key={item.name} label={item.name} value={item.price} />
        ))}
        <ReceiptRule className="my-1" />
        <ReceiptRow label="Subtotal" value="$15.50" className="text-muted-foreground" />
        <ReceiptRow label="Tax" value="$1.24" className="text-muted-foreground" />
        <ReceiptRow label="Total" value="$16.74" className="font-semibold text-sm" />
        <p className="pt-2 text-center text-muted-foreground">Thank you</p>
      </ReceiptPrinter>
      <Button size="sm" onClick={() => setPrinted((value) => !value)}>
        {printed ? "Take it back" : "Print receipt"}
      </Button>
    </div>
  );
}
