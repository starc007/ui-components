"use client";

import { Link2, ScanLine, SquarePen, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { type LiquidActionItem, LiquidActionMenu } from "@/components/motion/liquid-action-menu";

export function LiquidActionMenuPreview() {
  const [status, setStatus] = useState("Pick an action");

  const actions = useMemo<LiquidActionItem[]>(
    () => [
      { id: "upload", label: "Upload file", icon: <Upload />, onSelect: () => setStatus("Upload started") },
      { id: "note", label: "New note", icon: <SquarePen />, onSelect: () => setStatus("Note created") },
      { id: "share", label: "Share link", icon: <Link2 />, onSelect: () => setStatus("Link copied") },
      { id: "scan", label: "Scan", icon: <ScanLine />, onSelect: () => setStatus("Scanner opened") },
    ],
    [],
  );

  return (
    <div className="relative flex min-h-[420px] w-full items-end justify-center pb-16">
      <p aria-live="polite" className="absolute inset-x-0 top-6 text-center text-sm text-muted-foreground">
        {status}
      </p>
      <LiquidActionMenu items={actions} />
    </div>
  );
}
