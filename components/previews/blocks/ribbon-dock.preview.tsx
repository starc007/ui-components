"use client";

import { useState } from "react";
import { RibbonDock } from "@/components/motion/ribbon-dock";

export function RibbonDockPreview() {
  const [vertical, setVertical] = useState(false);
  const [original, setOriginal] = useState(false);
  const size = vertical ? "w-[89cqw]" : "w-[90%]";

  return (
    <div className="flex w-full flex-col items-center gap-6 overflow-x-clip py-3">
      <div className="flex items-center gap-2">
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
        <button
          type="button"
          aria-label="Original colors"
          title="Original colors"
          aria-pressed={original}
          className="grid size-8 place-items-center rounded-full border aria-pressed:border-foreground"
          onClick={() => setOriginal(!original)}
        >
          <span className="size-4 rounded-full bg-linear-to-br from-[#72f2df] via-[#b4a2ff] to-[#ffabbe]" />
        </button>
      </div>
      <div
        className={
          vertical
            ? "grid w-full grid-cols-[repeat(2,min(48%,245px))] justify-center justify-items-center [container-type:inline-size]"
            : "flex w-full flex-col items-center gap-9"
        }
      >
        <RibbonDock
          className={size}
          labels={{ dock: "Primary navigation" }}
          vertical={vertical}
          tone={original ? "black" : "primary"}
        />
        <RibbonDock
          className={size}
          labels={{ dock: "Secondary navigation" }}
          vertical={vertical}
          tone={original ? "white" : "surface"}
        />
      </div>
    </div>
  );
}
