// Drawn by hand for Volvelle, on a 24 grid. Cut from solid ink, like stamps:
// 'ink' is a filled shape, 'line' a stroke, 'cut' a stroke in the colour behind it.
// Each is a function of h, 0 at rest to 1 when its small job is done, so it can turn round at any point.
import { clamp, mix, TAU } from "./geometry";

export type Layer = ["ink" | "line" | "cut", string];
export type Icon = (h: number) => Layer[];

const seg = (h: number, a: number, b: number) => clamp((h - a) / (b - a));
const io = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const out = (t: number) => 1 - (1 - t) ** 3;
const back = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
const n = (v: number) => +v.toFixed(2);
const box = (x: number, y: number, w: number, h: number, r: number) => {
  const q = Math.min(r, w / 2, h / 2);
  return `M${n(x + q)} ${n(y)}h${n(w - 2 * q)}a${n(q)} ${n(q)} 0 0 1 ${n(q)} ${n(q)}v${n(h - 2 * q)}a${n(q)} ${n(q)} 0 0 1 ${n(-q)} ${n(q)}h${n(2 * q - w)}a${n(q)} ${n(q)} 0 0 1 ${n(-q)} ${n(-q)}v${n(2 * q - h)}a${n(q)} ${n(q)} 0 0 1 ${n(q)} ${n(-q)}z`;
};
const disc = (x: number, y: number, r: number) =>
  `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0z`;
const dot = (x: number, y: number) => `M${n(x)} ${n(y)}h.01`;
/** A line that runs out of its far end, then is drawn again from the start. */
const again = (h: number): [number, number] =>
  h <= 0 || h >= 1 ? [0, 1] : h < 0.38 ? [io(h / 0.38), 1] : [0, io((h - 0.38) / 0.62)];
const run = (x0: number, y: number, x1: number, [a, b]: [number, number]) =>
  b - a < 0.03 ? "" : `M${n(mix(x0, x1, a))} ${y}H${n(mix(x0, x1, b))}`;

// The flap swings up and the letter inside is written.
const mail: Icon = (h) => {
  const apex = mix(13.6, 1.9, io(seg(h, 0, 0.55)));
  const lip = 6.9;
  return [
    ["ink", box(2.8, 6, 18.4, 13.6, 3)],
    [
      "ink",
      apex < lip ? `M4.6 ${lip}L11 ${n(apex + 0.9)}Q12 ${n(apex)} 13 ${n(apex + 0.9)}L19.4 ${lip}z` : "",
    ],
    ["cut", apex >= lip ? `M4.4 7.9L12 ${n(apex)}L19.6 7.9` : ""],
    [
      "cut",
      run(7.4, 11, 16.6, [0, io(seg(h, 0.45, 0.8))]) + run(7.4, 14.8, 13, [0, io(seg(h, 0.62, 1))]),
    ],
  ];
};

// The day hops along the week and leaves the days it has been through behind.
const calendar: Icon = (h) => {
  const t = io(seg(h, 0.05, 0.95)) * 2;
  const hop = Math.abs(Math.sin(Math.PI * t));
  const x = 7.8 + 4.2 * t;
  return [
    ["ink", box(3.2, 4.6, 17.6, 16, 3.4)],
    ["line", "M8 2.9v2.4M16 2.9v2.4"],
    ["cut", "M3.4 9.5H20.6"],
    [
      "cut",
      dot(x, 15.6 - 2.6 * hop) + (t > 0.55 ? dot(7.8, 15.6) : "") + (t > 1.55 ? dot(12, 15.6) : ""),
    ],
  ];
};

// The box rounds itself off as the tick is made again.
const tasks: Icon = (h) => {
  const k = Math.sin(Math.PI * io(h));
  const half = 8.7 - 0.7 * k;
  const [a, b] = again(h);
  const pt = (t: number) =>
    t < 0.36
      ? [7.9 + (t / 0.36) * 2.9, 12.3 + (t / 0.36) * 2.9]
      : [10.8 + ((t - 0.36) / 0.64) * 5.4, 15.2 - ((t - 0.36) / 0.64) * 6.2];
  let d = "";
  if (b - a > 0.03)
    for (let i = 0; i <= 16; i++)
      d += `${i ? "L" : "M"}${pt(mix(a, b, i / 16))
        .map(n)
        .join(" ")}`;
  return [
    ["ink", box(12 - half, 12 - half, half * 2, half * 2, mix(4.6, half, io(h)))],
    ["cut", d],
  ];
};

// Three lines, rubbed out and written again, one after another.
const notes: Icon = (h) => [
  ["ink", box(4.2, 2.9, 15.6, 18.2, 3.2)],
  [
    "cut",
    run(8, 8, 16, again(seg(h, 0, 0.7))) +
      run(8, 12, 16, again(seg(h, 0.12, 0.85))) +
      run(8, 16, 12.6, again(seg(h, 0.26, 1))),
  ],
];

// The front leans out and a sheet comes up from inside.
const files: Icon = (h) => {
  const t = back(seg(h, 0, 0.7));
  const up = back(seg(h, 0.18, 1));
  const top = mix(10, 12.2, t);
  const lean = 1.9 * t;
  const front = `M${n(3 + lean)} ${n(top + 1.6)}Q${n(3.2 + lean)} ${n(top)} ${n(4.8 + lean)} ${n(top)}H${n(19.4 + lean * 0.8)}Q${n(21.4 + lean * 0.8)} ${n(top)} ${n(21 + lean * 0.7)} ${n(top + 1.7)}L19.9 18.2Q19.4 20.2 17.4 20.2H5.2Q3 20.2 3 18z`;
  return [
    ["ink", "M3 7Q3 4.4 5.6 4.4H8.8Q9.9 4.4 10.6 5.2L11.6 6.4H17.4Q20 6.4 20 9V17H3z"],
    ["cut", box(6.6, 9.2 - 5.4 * up, 10, 9, 1.4)],
    ["ink", box(6.6, 9.2 - 5.4 * up, 10, 9, 1.4)],
    ["cut", front],
    ["ink", front],
  ];
};

const body = (x: number, y: number) =>
  `M${n(x - 5.6)} ${n(y + 7.4)}C${n(x - 5.6)} ${n(y - 0.6)} ${n(x + 5.6)} ${n(y - 0.6)} ${n(x + 5.6)} ${n(y + 7.4)}Q${n(x + 5.6)} ${n(y + 8.4)} ${n(x + 4.6)} ${n(y + 8.4)}H${n(x - 4.6)}Q${n(x - 5.6)} ${n(y + 8.4)} ${n(x - 5.6)} ${n(y + 7.4)}z`;
// One nods, the other steps out from behind and nods back.
const people: Icon = (h) => {
  const step = io(seg(h, 0.2, 0.75));
  const nod = (a: number, b: number) => 1.5 * Math.sin(Math.PI * seg(h, a, b));
  const [fx, bx] = [mix(9.4, 7.8, step), mix(14.8, 16.6, step)];
  const front = disc(fx + nod(0, 0.35) * 0.4, 7.6 + nod(0, 0.35), 3.5) + body(fx, 11.4);
  return [
    ["ink", disc(bx - nod(0.65, 1) * 0.4, 8.2 + nod(0.65, 1), 3.1) + body(bx, 11.4)],
    ["cut", front],
    ["ink", front],
  ];
};

// Pressed, wound right up, and running down again.
const focus: Icon = (h) => {
  const press = Math.sin(Math.PI * seg(h, 0, 0.28));
  const full =
    h < 0.55 ? mix(0.26, 0.998, io(seg(h, 0.1, 0.55))) : mix(0.998, 0.62, out(seg(h, 0.55, 1)));
  const a = full * TAU;
  const [x, y] = [12 + 5.4 * Math.sin(a), 13.2 - 5.4 * Math.cos(a)];
  return [
    ["line", disc(12, 13.2, 7.9)],
    ["line", `M10 ${n(2.4 + 1.1 * press)}H14`],
    ["ink", `M12 13.2V7.8A5.4 5.4 0 ${full > 0.5 ? 1 : 0} 1 ${n(x)} ${n(y)}z`],
  ];
};

// The glass goes looking, and what it finds gets bigger.
const search: Icon = (h) => {
  const a = TAU * io(h);
  const r = 1.7 * Math.sin(Math.PI * h);
  const [x, y] = [10.4 + r * Math.sin(a), 10.4 - r * Math.cos(a)];
  const g = 2 + 1.5 * back(seg(h, 0.5, 1));
  return [
    ["line", disc(x, y, 6.9)],
    ["line", `M${n(x + 5.1)} ${n(y + 5.1)}L${n(20.4 + (x - 10.4) * 0.6)} ${n(20.4 + (y - 10.4) * 0.6)}`],
    ["ink", disc(x - r * 0.9 * Math.sin(a), y + r * 0.9 * Math.cos(a), g)],
  ];
};

export const ICONS = { mail, calendar, tasks, notes, files, people, focus, search };
