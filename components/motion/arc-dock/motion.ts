import { Spring } from "@/lib/spring";
import { ARC, BAR, COLLAR, DROP, EDGE, ORBIT, PAST, PLUS, THIRD, TILE, TOOLS } from "./geometry";
import { puppet } from "./icons";
import { clamp, mix, round } from "./math";
import { surface } from "./surface";

type Point = { x: number; y: number };

/** A spring's period in seconds, as the time `Spring.to` takes. */
const period = (seconds: number) => (seconds * 5.2) / (2 * Math.PI);

// The sweep is slower than a plain menu on purpose: three sheets unfold one after
// another, and at a menu's speed they blur into one. Tools take taps throughout.
const OPEN = period(0.56);
const CLOSE = period(0.32);
const RIPPLE = 0.7;
const FILL = period(0.5);
const DRAIN = period(0.34);
const FOLLOW = period(0.3);
const SPIN = { time: period(0.7), damp: 0.58 };
const NEEDLE = period(0.45);

function bindIcon(element: HTMLElement) {
  const svg = element.querySelector<SVGSVGElement>(":scope > svg[data-icon]");
  return {
    element,
    pose: svg ? puppet(svg) : null,
    fill: new Spring(0),
    turns: new Spring(0),
    /** Swinging from a touch, and not only following the cursor. */
    spinning: false,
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

/** A tool lies on the last sheet: it turns with it, and is upright when it lands. */
function ride({ element }: IconState, at: number, radius: number, lag: number) {
  const angle = at - lag;
  const x = radius * Math.cos(angle);
  const y = -radius * Math.sin(angle);
  element.style.visibility = angle < Math.PI + 0.5 ? "" : "hidden"; // still under the bar
  element.style.transform = `translate(${round(x)}px, ${round(y)}px) rotate(${lag.toFixed(4)}rad)`;
}

function aim(icon: IconState, pointer: Point | null, compass: boolean) {
  const rect = pointer && icon.drop?.getBoundingClientRect();
  const unit = rect ? (Math.max(1, rect.width) / TILE) * (30 / 24) : 1;
  const x = rect && pointer ? (pointer.x - rect.left - rect.width / 2) / unit : 0;
  const y = rect && pointer ? (pointer.y - rect.top - rect.height / 2) / unit : 0;
  const distance = Math.hypot(x, y);
  const proximity = rect ? clamp(1.5 - distance / 74) : 0;
  icon.near.to(proximity, FOLLOW);
  if (proximity) {
    icon.x.to(x, FOLLOW);
    icon.y.to(y, FOLLOW);
  }
  if (!compass) return;
  const { turns } = icon;
  if (turns.x === turns.goal && turns.v === 0) icon.spinning = false;
  // A spin from a touch keeps its bounce while the cursor moves on.
  const turnTo = (goal: number) =>
    icon.spinning ? turns.to(goal, SPIN.time, SPIN.damp) : turns.to(goal, NEEDLE);
  // The needle is symmetric. Take the shorter turn and keep still over its center.
  if (proximity < 0.15) turnTo(Math.round(turns.goal));
  else if (distance > 3.5) {
    const delta = Math.atan2(x, -y) / Math.PI - 0.25 - turns.goal;
    turnTo(turns.goal + delta - Math.round(delta));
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

  const turned = (sheet: Spring) => sheet.x * (Math.PI + PAST);
  /** How far the last sheet still has to turn. Zero once the tools have landed. */
  const behind = () => turned(sheets[2]) - (Math.PI + PAST);

  /** Opening, each sheet is pulled by the one before it. Closing, the order turns round. */
  function sweep(dt: number) {
    const was = sheets[2].x;
    let busy = false;
    let target = open ? 1 : 0;
    for (const index of open ? [0, 1, 2] : [2, 1, 0]) {
      const sheet = sheets[index];
      sheet.to(target, open ? OPEN : CLOSE);
      if (sheet.step(dt, reduced)) busy = true;
      target = sheet.x;
    }
    ripple = Math.min(1, ripple + dt / RIPPLE);
    // The last sheet meets the bar, and that sets off the light.
    if (open && !reduced && was < EDGE && sheets[2].x >= EDGE) ripple = 0;
    // The highlight waits until the sheet it lies on is there.
    const covered = hot >= 0 && open && turned(sheets[2]) > Math.PI - TOOLS[hot].at + THIRD / 2;
    highlight.to(covered ? 1 : 0, period(covered ? 0.34 : 0.26));
    return busy || ripple < 1;
  }
  function paint() {
    const lag = behind();
    const out = sheets.map((sheet, index) =>
      mix(COLLAR - 8, ARC - 5 * (2 - index), 1 - (1 - clamp(sheet.x / 0.5)) ** 3),
    );
    for (const icon of icons) paintIcon(icon);
    tools.forEach((tool, index) => {
      ride(tool, TOOLS[index].at, (ORBIT * out[2]) / ARC, lag);
    });
    plus?.setAttribute("transform", `rotate(${round(sheets[1].x * 135)} 12 12)`);
    draw({
      turn: sheets.map(turned),
      out,
      angle: angle.x - lag,
      amount: highlight.x,
      press: press.x,
      lit: mix(PLUS - 6, ARC + 60, 1 - (1 - ripple) ** 2),
      power: Math.min(1, ripple * 9) * (1 - ripple) ** 0.7,
    });
  }
  function tick(now: number) {
    frame = 0;
    const dt = clamp((now - before) / 1000, 0, 0.034);
    before = now;
    let busy = sweep(dt);
    for (const spring of springs) if (spring.step(dt, reduced)) busy = true;
    paint();
    if (busy) frame = requestAnimationFrame(tick);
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
    icon.spinning = true;
    icon.turns.to(icon.turns.goal + (icon === tabs[0] ? 2 : 1), SPIN.time, SPIN.damp);
    start();
  }
  return {
    open(to: boolean, calm: boolean) {
      ripple = 1;
      open = to;
      reduced = calm;
      if (reduced) {
        for (const icon of icons) icon.near.set(0);
        const needle = tabs[0].turns;
        needle.set(Math.round(needle.goal));
        flush();
      } else start();
    },
    /**
     * The tool under a press. While the arc opens, a tool passes over its
     * neighbors' places, so go by where it is drawn. Where the last sheet has not
     * reached yet, the press means the tool that will land there.
     */
    toolAt(pointer: Point, landing: number) {
      const rect = dock.getBoundingClientRect();
      const unit = Math.max(1, rect.width) / BAR.w;
      const x = (pointer.x - rect.left) / unit - BAR.w / 2;
      const y = DROP - (pointer.y - rect.top) / unit;
      const at = Math.atan2(y, x) + behind();
      return at < 0 ? landing : clamp(2 - Math.floor(at / THIRD), 0, 2);
    },
    point(index: number, keys = false) {
      if (index >= 0) {
        if (index !== hot && !keys && !reduced) touch(tools[index]);
        const target = TOOLS[index].at;
        if (highlight.x < 0.02) angle.set(target);
        angle.to(target, FOLLOW);
      }
      hot = index;
      tools.forEach((tool, i) => {
        tool.fill.to(i === index ? 1 : 0, i === index ? FILL : DRAIN);
      });
      // Tab can reach a tool before the opening sweep has finished.
      if (keys && sheets[2].x < 1) {
        for (const sheet of sheets) sheet.set(1);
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
      press.to(on ? 1 : 0, period(on ? 0.3 : 0.4));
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
      tab.held.to(pointer ? 1 : 0, period(pointer ? 0.12 : 0.5));
      start();
    },
    touch(index: number) {
      touch(tabs[index]);
    },
    choose(index: number, now: boolean) {
      tabs.forEach((tab, i) => {
        const fill = i === index ? 1 : 0;
        if (now) tab.fill.set(fill);
        else tab.fill.to(fill, fill ? FILL : DRAIN);
      });
      if (now) flush();
      else start();
    },
    free() {
      cancelAnimationFrame(frame);
    },
  };
}
