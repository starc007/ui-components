"use client";
import { useState } from "react";
import { RibbonDock } from "@/components/motion/ribbon-dock";

export function RibbonDockPreview() {
  const [vertical, setVertical] = useState(false);
  const [surface, setSurface] = useState(false);
  return (
    <div className="flex w-full flex-col items-center gap-6">
      <div className="flex gap-2">
        {["Vertical", "Surface"].map((label, i) => (
          <button
            key={label}
            type="button"
            className="rounded-full border px-3 py-1 text-sm aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            aria-pressed={i ? surface : vertical}
            onClick={() => (i ? setSurface(!surface) : setVertical(!vertical))}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="grid min-h-50 w-full place-items-center">
        <RibbonDock vertical={vertical} tone={surface ? "surface" : "primary"} />
      </div>
    </div>
  );
}
