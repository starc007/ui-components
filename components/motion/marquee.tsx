import { Children, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface MarqueeProps {
  children: ReactNode;
  /** Direction the content scrolls. Default: "left" */
  direction?: "left" | "right" | "up" | "down";
  /** Seconds for one full loop, so higher is slower. Default: 30 */
  speed?: number;
  /** Pauses scrolling while the pointer is over it. Default: true */
  pauseOnHover?: boolean;
  /** CSS length between items and between the repeated tracks. Default: "1rem" */
  gap?: string;
  /** Classes merged onto the root element. */
  className?: string;
  /** Fades the leading and trailing edges with a mask. Default: true */
  fade?: boolean;
}

export function Marquee({
  children,
  direction = "left",
  speed = 30,
  pauseOnHover = true,
  gap = "1rem",
  className,
  fade = true,
}: MarqueeProps) {
  const vertical = direction === "up" || direction === "down";
  const reverse = direction === "right" || direction === "down";
  const items = Children.toArray(children);

  return (
    <div
      className={cn(
        "group relative flex overflow-hidden",
        // Reduced motion: no scroll animation, so let people scroll to the
        // items past the edge themselves.
        vertical ? "flex-col motion-reduce:overflow-y-auto" : "flex-row motion-reduce:overflow-x-auto",
        fade && !vertical && "[mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]",
        fade && vertical && "[mask-image:linear-gradient(to_bottom,transparent,black_12%,black_88%,transparent)]",
        className,
      )}
      // gap on the wrapper too, so the seam between the two tracks matches the
      // spacing between items and the loop stays even.
      style={{ "--gap": gap, gap } as React.CSSProperties}
    >
      {[0, 1].map((dup) => (
        <div
          key={dup}
          aria-hidden={dup === 1}
          inert={dup === 1}
          style={{
            animationDuration: `${speed}s`,
            animationDirection: reverse ? "reverse" : "normal",
            gap,
          }}
          className={cn(
            "flex shrink-0 items-center",
            vertical ? "flex-col animate-marquee-vertical" : "flex-row animate-marquee",
            pauseOnHover && "group-hover:[animation-play-state:paused]",
            // The copy only exists to close the loop; a still list shows once.
            "motion-reduce:animate-none",
            dup === 1 && "motion-reduce:hidden",
          )}
        >
          {items.map((child, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: Marquee duplicates static child slots; item order is not mutated.
            <div key={i} className="shrink-0">
              {child}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
