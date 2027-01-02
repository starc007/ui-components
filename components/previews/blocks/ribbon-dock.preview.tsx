"use client";

import { useState } from "react";
import { RibbonDock } from "@/components/motion/ribbon-dock";

export function RibbonDockPreview() {
  const [vertical, setVertical] = useState(false);

  return (
    <div className="flex w-full flex-col items-center gap-4 py-3">
      <div className="flex rounded-full bg-card p-0.5 text-muted-foreground">
        {["Horizontal", "Vertical"].map((label, i) => (
          <button
            key={label}
            type="button"
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-sm"
            aria-pressed={vertical === Boolean(i)}
            onClick={() => setVertical(Boolean(i))}
          >
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              style={{ rotate: i ? "90deg" : "0deg" }}
            >
              <rect x="1" y="4.5" width="14" height="7" rx="3.5" />
              <path d="M5 8h.1M8 8h.1M11 8h.1" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            {label}
          </button>
        ))}
      </div>
      <RibbonDock vertical={vertical} />
    </div>
  );
}
