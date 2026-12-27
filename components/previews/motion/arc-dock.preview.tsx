"use client";
import { useState } from "react";
import { ArcDock, type ArcDockAction } from "@/components/motion/arc-dock";
export function ArcDockPreview() {
  const [action, setAction] = useState<ArcDockAction | null>(null);
  return (
    <div className="w-full min-w-0">
      <ArcDock className="mx-auto" onAction={setAction} onChange={() => setAction(null)} />
      <p aria-live="polite" className="mt-6 h-5 text-center text-sm text-muted-foreground">
        {action && { draft: "Draft", capture: "Capture", voice: "Voice" }[action]}
      </p>
    </div>
  );
}
