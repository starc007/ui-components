import { cn } from "@/lib/utils";
import styles from "./snowfall.module.css";

/**
 * Fixed flakes, not random ones, so the server and the browser render the
 * same markup. Negative delays start every flake mid-fall, so the strip
 * never opens empty and fills up.
 * [left %, size px, opacity, fall s, delay s, sway s]
 */
const FLAKES: [number, number, number, number, number, number][] = [
  [2, 3, 0.7, 5.2, -1.1, 2.4],
  [6, 2, 0.5, 6.8, -4.3, 3.1],
  [10, 4, 0.8, 4.6, -2.7, 2.2],
  [15, 2, 0.45, 7.4, -0.6, 3.4],
  [19, 3, 0.65, 5.8, -3.9, 2.8],
  [24, 2, 0.5, 6.2, -5.4, 2.6],
  [28, 3, 0.75, 4.9, -1.8, 3.0],
  [33, 2, 0.4, 7.9, -6.2, 2.3],
  [37, 4, 0.7, 5.5, -0.3, 3.3],
  [42, 2, 0.55, 6.6, -2.2, 2.5],
  [46, 3, 0.6, 5.1, -4.8, 2.9],
  [51, 2, 0.45, 7.1, -3.1, 3.2],
  [55, 3, 0.8, 4.7, -1.4, 2.1],
  [60, 2, 0.5, 6.9, -5.9, 2.7],
  [64, 4, 0.65, 5.6, -2.9, 3.5],
  [69, 2, 0.4, 7.6, -0.9, 2.4],
  [73, 3, 0.7, 5.0, -3.6, 3.0],
  [78, 2, 0.55, 6.4, -4.4, 2.6],
  [82, 3, 0.75, 4.8, -2.0, 2.2],
  [87, 2, 0.45, 7.3, -6.7, 3.1],
  [91, 4, 0.7, 5.3, -1.6, 2.8],
  [95, 2, 0.5, 6.1, -3.3, 3.4],
  [98, 3, 0.6, 5.7, -5.1, 2.5],
];

/**
 * Light snow drifting through a strip or panel. Place it inside a
 * `relative overflow-hidden` parent; it fills it, ignores the pointer and is
 * hidden from assistive tech. Reduced motion hides it entirely.
 */
export function Snowfall({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0", className)}>
      {FLAKES.map(([left, size, opacity, fall, delay, sway]) => (
        <span
          key={`${left}-${delay}`}
          className={styles.column}
          style={{
            left: `${left}%`,
            animationDuration: `${fall}s`,
            animationDelay: `${delay}s`,
          }}
        >
          <span
            className={styles.flake}
            style={{
              width: size + 1,
              height: size + 1,
              opacity: Math.min(1, opacity + 0.2),
              animationDuration: `${sway}s`,
              animationDelay: `${delay}s`,
            }}
          />
        </span>
      ))}
    </div>
  );
}
