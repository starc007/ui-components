"use client";
import { useState } from "react";
import { ArcDock } from "@/components/motion/arc-dock";
const actionLabels: Record<string, string> = { draft: "Draft", capture: "Capture", voice: "Voice" };
export function ArcDockPreview() {
  const [action, setAction] = useState<string | null>(null);
  return (
    <div className="w-full min-w-0">
      <ArcDock className="mx-auto" onAction={setAction} onChange={() => setAction(null)} />
      <p aria-live="polite" className="mt-6 h-5 text-center text-sm text-muted-foreground">
        {action && actionLabels[action]}
      </p>
    </div>
  );
}
