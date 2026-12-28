import { useId, useRef } from "react";
import { clamp, mix, round as n } from "./math";
/**
 * `shape` is an outline that fills with ink from the bottom when the icon is chosen.
 * `line` and `mark` lie on it, and turn to paper where the ink has reached. `bare` is
 * always ink.
 *
 * `c` counts the times it has been touched. It moves on a spring, so between two whole
 * numbers the icon is at work, and at each it is at rest. `x`, `y` say where the cursor
 * is from its middle, on the same grid, and `near` how close, 0 to 1: it looks that way.
 */
type Drawing = {
  shape: string;
  move?: number;
  line?: string;
  mark?: string;
  bare?: [d: string, alpha: number][];
};

const part = (c: number) => c - Math.floor(c);
const there = (c: number) => Math.abs(Math.sin(Math.PI * c)); // and back
type Look = { x: number; y: number; near: number };
const box = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${n(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${n(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${n(2 * r - w)}a${r} ${r} 0 0 1 ${-r} ${-r}v${n(2 * r - h)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const disc = (x: number, y: number, r: number) =>
  `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0z`;

const ICONS = {
  // The needle points at the cursor (`c` follows it, see `aim`), and spins right round when touched.
  discover: (c: number): Drawing => {
    const a = Math.PI / 4 + Math.PI * c;
    const at = (r: number, b: number) => `${n(12 + r * Math.sin(a + b))} ${n(12 - r * Math.cos(a + b))}`;
    return {
      shape: disc(12, 12, 9.4),
      mark: `M${at(5.1, 0)}L${at(1.7, Math.PI / 2)}L${at(5.1, Math.PI)}L${at(1.7, -Math.PI / 2)}Z`,
    };
  },
  // The cards behind lean towards the cursor. Touched, each moves one place back and a new one comes up.
  layers: (c: number, { x, near }: Look): Drawing => {
    const slots = [
      [11.6, 6.4],
      [7, 6.2],
      [3.4, 3.4],
      [1.6, 0.6],
    ];
    const t = part(c);
    const lean = near * Math.max(-1, Math.min(1, x / 10));
    return {
      shape: box(3, 10.6, 18, 10.4, 3.2),
      bare: [0, 1, 2].map((i) => {
        const half = mix(slots[i][1], slots[i + 1][1], t);
        return [
          `M${n(12 - half + lean * 2.3 * (i + t))} ${n(mix(slots[i][0], slots[i + 1][0], t))}h${n(2 * half)}`,
          i === 2 ? 1 - t : 1,
        ];
      }),
    };
  },
  // The dots lift under the cursor. Touched, someone is typing.
  messages: (c: number, { x, near }: Look): Drawing => ({
    shape:
      "M8 3.4H16A5.2 5.2 0 0 1 21.2 8.6V12.6A5.2 5.2 0 0 1 16 17.8H12.6L8.5 21.1Q7.2 22 7.2 20.4V17.7A5.2 5.2 0 0 1 2.8 12.6V8.6A5.2 5.2 0 0 1 8 3.4Z",
    mark: [0, 1, 2]
      .map((i) => {
        const up =
          2.2 * near ** 2 * Math.exp(-(((x - 4 * (i - 1)) / 3.6) ** 2)) +
          3 * Math.sin(Math.PI * clamp((part(c) - 0.18 * i) / 0.64));
        return disc(8 + 4 * i, 10.6 - Math.min(3.2, up), 0.85);
      })
      .join(""),
  }),
  // The faders go with the cursor, up and down. Touched, they change places, and stay there.
  studio: (c: number, { y, near }: Look): Drawing => {
    const t = Math.abs(c - 2 * Math.round(c / 2));
    const by = near * Math.max(-1, Math.min(1, y / 10)) * 2.2;
    const at = (rest: number) => Math.max(9, Math.min(15, rest + by));
    return {
      shape: box(3, 3, 18, 18, 5.4),
      line: "M8.6 7.5V16.5M15.4 7.5V16.5",
      mark: disc(8.6, at(mix(13.8, 10.2, t)), 1.75) + disc(15.4, at(mix(10.2, 13.8, t)), 1.75),
    };
  },
  // The line is rubbed out and written again, the pen going along with it.
  draft: (c: number): Drawing => {
    const h = part(c);
    const [a, b] = h < 0.4 ? [h / 0.4, 1] : [0, (h - 0.4) / 0.6];
    return {
      shape:
        "M14.6 3.9Q16.1 2.4 17.6 3.9L20.1 6.4Q21.6 7.9 20.1 9.4L9.5 20Q9 20.5 8.3 20.6L4.7 21.2Q2.6 21.5 2.8 19.3L3.4 15.7Q3.5 15 4 14.5Z",
      line: "M12.6 5.9L18.1 11.4",
      move: 1.4 * there(c),
      bare: [[`M${n(mix(14.4, 20.6, a))} 20.4H${n(mix(14.4, 20.6, b))}`, clamp((b - a) * 6)]],
    };
  },
  // The shutter closes and opens.
  capture: (c: number): Drawing => ({
    shape:
      "M8.2 5.7L9 4.4Q9.7 3.3 11 3.3H13Q14.3 3.3 15 4.4L15.8 5.7H17.4A4 4 0 0 1 21.4 9.7V16.3A4 4 0 0 1 17.4 20.3H6.6A4 4 0 0 1 2.6 16.3V9.7A4 4 0 0 1 6.6 5.7Z",
    line: disc(12, 12.9, 3.5 - 2.3 * there(c)),
  }),
  // The cradle folds down to the stem and opens again.
  voice: (c: number): Drawing => {
    const a = (Math.PI / 2) * (1 - 0.86 * there(c));
    const [x, y] = [7 * Math.sin(a), 11.2 + 7 * Math.cos(a)];
    return {
      shape: box(8.2, 2.4, 7.6, 12.4, 3.8),
      bare: [[`M${n(12 - x)} ${n(y)}A7 7 0 0 0 ${n(12 + x)} ${n(y)}M12 18.4V21.4`, 1]],
    };
  },
};
export type IconId = keyof typeof ICONS;
const AWAY: Look = { x: 0, y: 0, near: 0 };

/** The ink's front goes from under the icon to clear of its top. */
const front = (fill: number) => n(mix(25, -13, fill));

export function Icon({ id, selected = false }: { id: IconId; selected?: boolean }) {
  // Render the first ink position on the server. The spring owns subsequent changes.
  const initial = useRef(selected).current;
  const position = `translate(0 ${front(initial ? 1 : 0)})`;
  const d: Drawing = ICONS[id](0, AWAY);
  const k = useId();
  const ink = `url(#${k}-ink)`;
  return (
    <svg
      data-icon={id}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <clipPath id={`${k}-in`}>
        <path data-p="shape" d={d.shape} />
      </clipPath>
      {/* Blue where the ink is just arriving, black behind. */}
      <linearGradient
        id={`${k}-ink`}
        data-p="front"
        gradientUnits="userSpaceOnUse"
        x1="0"
        y1="0"
        x2="0"
        y2="15"
        gradientTransform={position}
      >
        <stop style={{ stopColor: "var(--arc-lit)" }} />
        <stop offset="1" style={{ stopColor: "var(--arc-ink-on)" }} />
      </linearGradient>
      <linearGradient id={`${k}-soft`} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#fff" stopOpacity="0" />
        <stop offset=".16" stopColor="#fff" />
      </linearGradient>
      <mask id={`${k}-up`} maskUnits="userSpaceOnUse" x="-2" y="-2" width="28" height="28">
        <rect
          data-p="front"
          x="-2"
          width="28"
          height="44"
          stroke="none"
          fill={`url(#${k}-soft)`}
          transform={position}
        />
      </mask>
      {d.bare?.map(([line], i) => <path key={line} data-p={`bare${i}`} d={line} />)}
      <g data-p="move">
        <path data-p="line" d={d.line ?? ""} clipPath={`url(#${k}-in)`} />
        <path data-p="mark" d={d.mark ?? ""} fill="currentColor" strokeWidth="1" />
        <path
          data-p="shape"
          d={d.shape}
          strokeWidth="4"
          strokeLinejoin="miter"
          clipPath={`url(#${k}-in)`}
        />
      </g>
      <g mask={`url(#${k}-up)`}>
        {d.bare?.map(([line], i) => <path key={line} data-p={`bare${i}`} d={line} stroke={ink} />)}
        <g data-p="move">
          <path data-p="shape" d={d.shape} fill={ink} stroke="none" />
          <g stroke="var(--arc-paper)" clipPath={`url(#${k}-in)`}>
            <path data-p="line" d={d.line ?? ""} />
            <path data-p="mark" d={d.mark ?? ""} fill="var(--arc-paper)" strokeWidth="1" />
          </g>
        </g>
      </g>
    </svg>
  );
}

/** Moves one icon's parts without React. */
export function puppet(svg: SVGSVGElement) {
  const draw: (c: number, look: Look) => Drawing = ICONS[svg.dataset.icon as IconId];
  const all = (name: string) => [...svg.querySelectorAll<SVGElement>(`[data-p="${name}"]`)];
  const [shape, line, mark, move] = ["shape", "line", "mark", "move"].map(all);
  const bare = [0, 1, 2].map((i) => all(`bare${i}`));
  const [grad, up] = all("front");
  let was = "";
  let at = "";
  return (fill: number, c: number, look: Look) => {
    const to = `translate(0 ${front(fill)})`;
    if (to !== at) {
      at = to;
      grad.setAttribute("gradientTransform", to);
      up.setAttribute("transform", to);
    }
    const now = `${c.toFixed(3)} ${look.near ? `${look.x.toFixed(2)} ${look.y.toFixed(2)} ${look.near.toFixed(3)}` : ""}`;
    if (now === was) return;
    was = now;
    const d = draw(c, look);
    const set = (els: SVGElement[], name: string, to: string) => {
      for (const el of els) el.setAttribute(name, to);
    };
    set(shape, "d", d.shape);
    set(line, "d", d.line ?? "");
    set(mark, "d", d.mark ?? "");
    set(move, "transform", `translate(${n(d.move ?? 0)} 0)`);
    d.bare?.forEach(([path, alpha], i) => {
      set(bare[i], "d", path);
      set(bare[i], "opacity", String(n(alpha)));
    });
  };
}
