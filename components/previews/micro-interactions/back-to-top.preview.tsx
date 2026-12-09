"use client";

import { useRef } from "react";
import { BackToTop } from "@/components/motion/back-to-top";
import { useAutoplay } from "./autoplay";

const ROWS = Array.from({ length: 16 }, (_, index) => index);

export function BackToTopPreview() {
  const scroller = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const down = useRef(true);

  const stage = useAutoplay(() => {
    const box = scroller.current;
    if (!box) return;
    if (down.current) {
      box.scrollTo({ top: box.scrollHeight, behavior: "smooth" });
    } else {
      frame.current?.querySelector<HTMLButtonElement>("button")?.click();
    }
    down.current = !down.current;
  }, 1800);

  return (
    <div {...stage} className="w-full max-w-[260px]">
      <div ref={frame} className="relative">
        <div
          ref={scroller}
          className="h-[260px] overflow-y-auto overscroll-contain rounded-2xl border border-border p-3 [scrollbar-width:none]"
        >
          <div className="flex flex-col gap-2.5">
            {ROWS.map((row) => (
              <div key={row} className="flex items-center gap-2.5">
                <div className="size-7 shrink-0 rounded-full border border-border" />
                <div className="flex flex-1 flex-col gap-1.5">
                  <div
                    className="h-2 rounded-full bg-muted"
                    style={{ width: `${55 + ((row * 37) % 40)}%` }}
                  />
                  <div className="h-2 w-1/3 rounded-full bg-muted/60" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <BackToTop sound target={scroller} threshold={120} className="absolute right-3 bottom-3" />
      </div>
    </div>
  );
}
