import { Spring } from "@/lib/spring";
import { ARC, COLLAR, PAST, PLUS, TILE, TOOLS } from "./geometry";
import { puppet } from "./icons";
import { clamp, mix, round } from "./math";
import { surface } from "./surface";

type Point = { x: number; y: number };
// The trailing sheets follow the preceding sheet's live position. Short individual
// responses keep the whole sweep below 300ms and allow reversals at any time.
const OPEN = 0.075;
const CLOSE = 0.05;
const RIPPLE = 0.24;

function bindIcon(element: HTMLElement) {
  const svg = element.querySelector<SVGSVGElement>(":scope > svg[data-icon]");
  return {
    pose: svg ? puppet(svg) : null,
    fill: new Spring(0),
    turns: new Spring(0),
    x: new Spring(0),
    y: new Spring(0),
    near: new Spring(0),
    held: new Spring(0),
    tip: { x: 0, y: 0 },
    light: element.querySelector<HTMLElement>(".arc-light i"),
    dent: element.querySelector<HTMLElement>(".arc-dent"),
    sunk: element.querySelector<HTMLElement>(".arc-sunk"),
    drop: element.querySelector<HTMLElement>(".arc-drop"),
  };
}

type IconState = ReturnType<typeof bindIcon>;

function paintIcon(icon: IconState) {
  const { fill, turns, x, y, near, light, dent, sunk, drop, tip } = icon;
  icon.pose?.(fill.x, turns.x, { x: x.x, y: y.x, near: near.x });
  if (!light || !dent || !sunk || !drop) return;
  const up = fill.x;
  const depth = icon.held.x;
  light.style.transform = `translate(${round(tip.x * 0.5 * (1 - up))}px, ${round((1 - Math.max(up, 0.42 * depth)) * 100)}%)`;
  light.style.opacity = Math.min(1, 0.5 + 2 * up * (1 - up) + 0.45 * depth).toFixed(3);
  dent.style.transform = `translate(${tip.x.toFixed(1)}px, ${tip.y.toFixed(1)}px)`;
  dent.style.opacity = sunk.style.opacity = depth.toFixed(3);
  drop.style.opacity = (1 - depth).toFixed(3);
}

function aim(icon: IconState, pointer: Point | null, compass: boolean) {
  const rect = pointer && icon.drop?.getBoundingClientRect();
  const unit = rect ? (Math.max(1, rect.width) / TILE) * (30 / 24) : 1;
  const x = rect && pointer ? (pointer.x - rect.left - rect.width / 2) / unit : 0;
  const y = rect && pointer ? (pointer.y - rect.top - rect.height / 2) / unit : 0;
  const distance = Math.hypot(x, y);
  const proximity = rect ? clamp(1.5 - distance / 74) : 0;
  icon.near.to(proximity, 0.14);
  if (proximity) {
    icon.x.to(x, 0.14);
    icon.y.to(y, 0.14);
  }
  if (!compass) return;
  // The needle is symmetric. Take the shorter turn and keep still over its center.
  if (proximity < 0.15) icon.turns.to(Math.round(icon.turns.goal), 0.15);
  else if (distance > 3.5) {
    const delta = Math.atan2(x, -y) / Math.PI - 0.25 - icon.turns.goal;
    icon.turns.to(icon.turns.goal + delta - Math.round(delta), 0.15);
  }
}

export function machine(dock: HTMLElement, initiallyOpen: boolean) {
  const draw = surface(dock);
  const plus = dock.querySelector(".arc-plus path");
  const tabs = Array.from(dock.querySelectorAll<HTMLElement>(".arc-side > .arc-tile"), bindIcon);
  const tools = Array.from(dock.querySelectorAll<HTMLElement>(".arc-tools > [data-rider]"), bindIcon);
  const icons = [...tabs, ...tools];
  const sheets = TOOLS.map(() => new Spring(initiallyOpen ? 1 : 0));
  const angle = new Spring(TOOLS[1].at);
  const highlight = new Spring(0);
  const press = new Spring(0);
  const springs = [
    angle,
    highlight,
    press,
    ...icons.flatMap((icon) => [icon.fill, icon.held, icon.turns, icon.x, icon.y, icon.near]),
  ];
  let open = initiallyOpen;
  let reduced = false;
  let hot = -1;
  let ripple = 1;
  let frame = 0;
  let before = 0;

  function sweep(dt: number) {
    let busy = false;
    let target = open ? 1 : 0;
    for (const index of open ? [0, 1, 2] : [2, 1, 0]) {
      const sheet = sheets[index];
      sheet.to(target, open ? OPEN : CLOSE);
      if (sheet.step(dt, reduced)) busy = true;
      target = sheet.x;
    }
    ripple = Math.min(1, ripple + dt / RIPPLE);
    const turn = sheets.map((sheet) => sheet.x * (Math.PI + PAST));
    const out = sheets.map((sheet, index) =>
      mix(COLLAR - 8, ARC - 5 * (2 - index), 1 - (1 - clamp(sheet.x / 0.5)) ** 3),
    );
    plus?.setAttribute("transform", `rotate(${round(sheets[1].x * 135)} 12 12)`);
    draw({
      turn,
      out,
      angle: angle.x,
      amount: highlight.x,
      press: press.x,
      lit: mix(PLUS - 6, ARC + 60, 1 - (1 - ripple) ** 2),
      power: Math.min(1, ripple * 9) * (1 - ripple) ** 0.7,
    });
    return busy || ripple < 1;
  }
  function tick(now: number) {
    frame = 0;
    const dt = clamp((now - before) / 1000, 0, 0.05);
    before = now;
    let busy = false;
    for (const spring of springs) if (spring.step(dt, reduced)) busy = true;
    for (const icon of icons) paintIcon(icon);
    if (sweep(dt) || busy) frame = requestAnimationFrame(tick);
  }
  function start() {
    if (frame) return;
    before = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function flush() {
    cancelAnimationFrame(frame);
    tick(performance.now());
  }
  function touch(icon: IconState) {
    icon.turns.to(icon.turns.goal + (icon === tabs[0] ? 2 : 1), 0.2, 0.68);
    start();
  }
  return {
    open(to: boolean, calm: boolean) {
      ripple = to && !open && !calm ? 0 : 1;
      open = to;
      reduced = calm;
      if (reduced) {
        for (const icon of icons) icon.near.set(0);
        const needle = tabs[0].turns;
        needle.set(Math.round(needle.goal));
        flush();
      } else start();
    },
    point(index: number, keys = false) {
      if (index >= 0) {
        if (index !== hot && !keys && !reduced) touch(tools[index]);
        const target = TOOLS[index].at;
        if (highlight.x < 0.02) angle.set(target);
        angle.to(target, 0.13);
      }
      hot = index;
      highlight.to(index < 0 ? 0 : 1, 0.12);
      tools.forEach((tool, i) => {
        tool.fill.to(i === index ? 1 : 0, 0.16);
      });
      if (keys && sheets[2].x < 1) {
        for (const sheet of sheets) sheet.set(1);
        ripple = 1;
        flush();
      } else start();
    },
    look(pointer: Point | null) {
      if (reduced) return;
      tabs.forEach((icon, i) => {
        aim(icon, pointer, i === 0);
      });
      start();
    },
    press(on: boolean) {
      press.to(on ? 1 : 0, 0.12);
      start();
    },
    hold(index: number, pointer?: Point) {
      const tab = tabs[index];
      if (pointer && tab.drop) {
        const rect = tab.drop.getBoundingClientRect();
        const scale = Math.max(1, rect.width) / TILE;
        tab.tip = {
          x: (pointer.x - rect.left) / scale - TILE / 2,
          y: (pointer.y - rect.top) / scale - TILE / 2,
        };
      }
      tab.held.to(pointer ? 1 : 0, pointer ? 0.08 : 0.15);
      start();
    },
    touch(index: number) {
      touch(tabs[index]);
    },
    choose(index: number, now: boolean) {
      tabs.forEach((tab, i) => {
        const fill = i === index ? 1 : 0;
        if (now) tab.fill.set(fill);
        else tab.fill.to(fill, 0.17);
      });
      if (now) flush();
      else start();
    },
    free() {
      cancelAnimationFrame(frame);
    },
  };
}
