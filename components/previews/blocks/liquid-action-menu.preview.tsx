"use client";

import { Link2, ScanLine, SquarePen, Upload } from "lucide-react";
import { Toaster, toast } from "@/components/motion/animated-toast-stack";
import { type LiquidActionItem, LiquidActionMenu } from "@/components/motion/liquid-action-menu";

const actions: LiquidActionItem[] = [
  { id: "upload", label: "Upload file", icon: <Upload />, onSelect: () => toast("Upload started") },
  { id: "note", label: "New note", icon: <SquarePen />, onSelect: () => toast("Note created") },
  { id: "share", label: "Share link", icon: <Link2 />, onSelect: () => toast.success("Link copied") },
  { id: "scan", label: "Scan", icon: <ScanLine />, onSelect: () => toast("Scanner opened") },
];

export function LiquidActionMenuPreview() {
  return (
    <div className="flex min-h-[420px] w-full items-end justify-center pb-16">
      <LiquidActionMenu items={actions} />
      <Toaster position="top-center" />
    </div>
  );
}
