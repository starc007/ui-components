import {
  at,
  bell,
  blob,
  clamp,
  fisheye,
  mix,
  piece,
  pill,
  smooth,
  Spring,
  TAU,
  wrap,
  type Fn,
} from "./geometry";
import type { Icon } from "./icons";

import type { VolvelleItem as Item, VolvelleAction as Action, volvelleMessages } from "../volvelle";
type Peek = Pick<Action, "value" | "note">;
type Choice = { item: number; action: number };
type WheelOptions = {
  items: readonly Item[];
  value: number;
  controlled: boolean;
  reduced: boolean;
  hover: boolean;
  t: (key: keyof typeof volvelleMessages, values?: Record<string, string>) => string;
  onOpen: (open: boolean) => void;
  onChoose: (item: Item, action: Action | null) => void;
};

// Every size comes from GAP: 6.
const GAP = 6;
const HUB = 13 * GAP; // the window
const RING = 9 * GAP; // how thick the ring is at rest
const SWELL = 3 * GAP; // how far it leans towards you
const BAND = 7 * GAP; // the outer ring of actions: 42
const CORNER = 2 * GAP;
const PILL_H = 4 * GAP;
const REACH = HUB + GAP + RING + SWELL + GAP + BAND + 5 * GAP;
const FISH = 1.15; // the piece you point at gets 86 of 360 degrees, the one opposite 21
const GRIP = 0.16; // about 9 degrees
const LABEL = 15;
const ICON = 28;

const NS = "http://www.w3.org/2000/svg";
const el = <K extends keyof SVGElementTagNameMap>(
  tag: K,
  parent: Element,
  attrs: Record<string, string | number> = {},
) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, String(attrs[k]));
  parent.append(n);
  return n;
};

/** Colours a fixed step apart in hue and equal in lightness, so ink reads the same on every one. */
const hue = (i: number, n: number): [number, number, number] => {
  const [L, C, h] = [0.825, 0.115, ((38 + (360 / n) * i) * Math.PI) / 180];
  const [a, b] = [C * Math.cos(h), C * Math.sin(h)];
  const [l, m, s] = [
    (L + 0.3963377774 * a + 0.2158037573 * b) ** 3,
    (L - 0.1055613458 * a - 0.0638541728 * b) ** 3,
    (L - 0.0894841775 * a - 1.291485548 * b) ** 3,
  ];
  const g = (v: number) => 255 * clamp(v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
  return [
    g(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    g(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    g(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
};
/**
 * Colour washes across a piece from the side you came from and drains out of the side you leave by.
 * It never fades, so there is no muddy half-way colour.
 */
class Wash {
  lo = new Spring(0.5);
  hi = new Spring(0.5);
  constructor(
    readonly base: SVGPathElement,
    readonly tint: SVGPathElement,
    readonly clip: SVGPathElement,
    private clipRef: string,
  ) {}
  in(dir: number) {
    if (this.hi.x - this.lo.x < 0.02) {
      const from = dir > 0 ? 0 : dir < 0 ? 1 : 0.5;
      this.lo.set(from);
      this.hi.set(from);
    }
    this.lo.to(0, 0.24);
    this.hi.to(1, 0.24);
  }
  out(dir: number) {
    this.lo.to(dir > 0 ? 1 : dir < 0 ? 0 : 0.5, 0.24);
    this.hi.to(dir > 0 ? 1 : dir < 0 ? 0 : 0.5, 0.24);
  }
  has = (u: number) => this.hi.x - this.lo.x > 0.01 && u >= this.lo.x && u <= this.hi.x;
  paint(a0: number, a1: number, inner: Fn, outer: Fn) {
    const d = piece(a0, a1, inner, outer, GAP, CORNER);
    const [lo, hi] = [clamp(this.lo.x), clamp(this.hi.x)];
    const none = !d || hi - lo < 0.01;
    const full = !none && lo < 0.004 && hi > 0.996;
    this.base.setAttribute("d", full ? "" : d);
    this.clip.setAttribute("d", none || full ? "" : d);
    this.tint.setAttribute(
      "d",
      none
        ? ""
        : full
          ? d
          : piece(
              mix(a0, a1, lo) - 1e-3,
              mix(a0, a1, hi) + 1e-3,
              (a) => inner(a) - 2,
              (a) => outer(a) + 2,
              0,
              0,
            ),
    );
    if (full) this.tint.removeAttribute("clip-path");
    else this.tint.setAttribute("clip-path", this.clipRef);
  }
}
const rgb = (c: number[]) => `rgb(${c.map((v) => Math.round(v)).join(" ")})`;

type Word = { letters: SVGTextElement[]; x: number[]; width: number };
type Cell = { wash: Wash; word: Word };
type Piece = {
  wash: Wash;
  icon: SVGGElement;
  layers: SVGPathElement[];
  word: Word;
  cells: Cell[];
  band: Spring;
  lit: Spring;
  play: Spring;
  posed: number;
};
type Card = { g: SVGGElement; pos: number };

export class Wheel {
  open = false;
  aim: Choice = { item: -1, action: -1 };
  value: number;
  readonly n: number;
  readonly reach = REACH;

  private svg: SVGSVGElement;
  private ticks: SVGPathElement;
  private hub: SVGPathElement;
  private mask: SVGPathElement;
  private disc: SVGGElement;
  private pieces: Piece[] = [];
  private cards: Card[] = [];
  private button = document.createElement("button");
  private menu = document.createElement("div");
  private status = document.createElement("div");
  private pen = document.createElement("canvas").getContext("2d");
  private family = "sans-serif";
  private off = new AbortController();

  private colours: [number, number, number][];
  private raf = 0;
  private last = 0;
  private held = { at: 0, by: "", moved: false };
  private pillW = 60;

  // These springs share one clock so SVG paths and their pointer hit areas stay aligned.
  private s = {
    fold: new Spring(0), // 0 shut, 1 a full turn
    thick: new Spring(0),
    round: new Spring(0), // pill to window
    width: new Spring(60),
    focus: new Spring(0.4),
    power: new Spring(0), // how strongly the ring gives way
    press: new Spring(0),
    turn: new Spring(0), // the disc behind the window
    ring: new Spring(0), // keyboard focus
  };

  constructor(
    readonly root: HTMLElement,
    readonly opts: WheelOptions,
  ) {
    this.n = opts.items.length;
    this.value = opts.value;
    this.colours = opts.items.map((_, i) => hue(i, this.n));
    const id = `v${Math.random().toString(36).slice(2, 8)}`;

    this.svg = el("svg", root, {
      viewBox: `${-REACH} ${-REACH} ${REACH * 2} ${REACH * 2}`,
      "aria-hidden": "true",
    });
    this.family = getComputedStyle(root).fontFamily;
    this.ticks = el("path", this.svg, { class: "v-ticks" });
    const bands = el("g", this.svg);
    const ring = el("g", this.svg);
    const defs = el("defs", this.svg);
    let made = 0;
    const wash = (parent: Element, tone: string) => {
      const ref = `${id}-c${made++}`;
      const clip = el("path", el("clipPath", defs, { id: ref }));
      return new Wash(
        el("path", parent, { class: "v-piece" }),
        el("path", parent, { fill: tone }),
        clip,
        `url(#${ref})`,
      );
    };
    const clip = el("clipPath", defs, { id });
    this.mask = el("path", clip);
    this.hub = el("path", this.svg, { class: "v-hub" });
    this.disc = el("g", el("g", this.svg, { "clip-path": `url(#${id})` }));
    this.pieces = opts.items.map((item, i) => {
      const tone = rgb(this.colours[i]);
      const w = wash(ring, tone);
      const g = el("g", ring);
      const word = this.word(g, item.name);
      const icon = el("g", g);
      return {
        wash: w,
        word,
        icon,
        layers: this.stamp(icon, item.icon),
        posed: 0,
        band: new Spring(0),
        lit: new Spring(0),
        play: new Spring(0),
        cells: item.actions.map((a) => {
          const g = el("g", bands);
          return { wash: wash(g, tone), word: this.word(g, a.name) };
        }),
      };
    });

    this.button.type = "button";
    this.button.className = "v-button";
    this.button.setAttribute("aria-haspopup", "menu");
    this.menu.className = "v-sr";
    this.menu.setAttribute("role", "menu");
    this.menu.tabIndex = -1;
    this.menu.setAttribute("aria-label", opts.t("menu"));
    const instructions = document.createElement("span");
    instructions.id = `${id}-instructions`;
    instructions.hidden = true;
    instructions.textContent = opts.t("instructions");
    root.append(instructions);
    this.menu.setAttribute("aria-describedby", instructions.id);
    this.menu.id = `${id}-menu`;
    this.button.setAttribute("aria-controls", this.menu.id);
    opts.items.forEach((it, i) => {
      const o = document.createElement("div");
      o.id = `${id}-${i}`;
      o.setAttribute("role", "menuitem");
      o.textContent = `${it.name}. ${it.value} ${it.note}. ${it.actions.map((a) => a.name).join(", ")}`;
      o.addEventListener("click", () => this.hide({ item: i, action: -1 }));
      this.menu.append(o);
    });
    this.status.className = "v-sr";
    this.status.setAttribute("role", "status");
    root.append(this.button, this.menu, this.status);

    this.show_pill(true);
    this.s.width.set(this.pillW);
    this.listen();
    this.describe();
    this.draw();
  }

  select(index: number) {
    if (this.value === index) return;
    this.value = index;
    if (!this.open) {
      this.show_pill();
      this.s.width.to(this.pillW, 0.34, 0.9);
      this.wake();
    }
    this.describe();
  }

  // ————— making things —————

  private measure(text: string, size: number, weight: number) {
    if (!this.pen) return text.length * size * 0.55;
    this.pen.font = `${weight} ${size}px ${this.family}`;
    return this.pen.measureText(text).width;
  }
  /** Letters are separate, because each one has its own place on the curve. */
  private word(parent: Element, text: string): Word {
    const chars = [...text];
    const letters = chars.map((ch) => {
      const t = el("text", parent, { class: "v-letter", "font-size": LABEL });
      t.textContent = ch;
      return t;
    });
    const x = letters.map((_, i) => {
      const upTo = this.measure(chars.slice(0, i + 1).join(""), LABEL, 560);
      return upTo - this.measure(chars[i], LABEL, 560) / 2;
    });
    return { letters, x, width: this.measure(text, LABEL, 560) };
  }
  private stamp(g: Element, icon: Icon) {
    return icon(0).map(([kind, d]) => el("path", g, { class: `v-${kind}`, d }));
  }

  /** A card on the disc behind the window. It goes on where the disc is about to be. */
  private card(dir: number, fill: (g: SVGGElement) => void, still = false) {
    let pos = this.s.turn.goal + (still ? 0 : dir);
    // Turned back the other way, there may be a card in that place already. Out of sight it is
    // taken off. Still in the window, it is let through and the new one goes on behind it.
    const seen = (c: Card) => Math.abs(c.pos - this.s.turn.x) < 0.9;
    while (this.cards.some((c) => c.pos === pos && seen(c))) pos += dir;
    this.cards = this.cards.filter((c) => {
      if (c.pos !== pos) return true;
      c.g.remove();
      return false;
    });
    const g = el("g", this.disc);
    fill(g);
    this.cards.push({ g, pos });
    if (!still) this.s.turn.to(pos, 0.42, 0.9);
  }
  private peek(p: Peek, tone: string, dir: number) {
    const long = this.measure(p.value, 44, 620);
    const size = Math.min(44, (44 * (HUB * 2 - 40)) / long);
    this.card(dir, (g) => {
      const v = el("text", g, { class: "v-value", y: size * 0.36 - 9, "font-size": size, fill: tone });
      v.textContent = p.value;
      const t = el("text", g, { class: "v-note", y: 33 });
      t.textContent = p.note;
    });
  }
  private ask(dir: number) {
    this.card(dir, (g) => {
      const t = el("text", g, { class: "v-ask", y: 7 });
      t.textContent = this.opts.t("question");
    });
  }
  /** The closed pill: icon, where you are, and the key that opens it. All insets come from its height. */
  private show_pill(still = false) {
    const it = this.opts.items[this.value];
    const name = this.measure(it.name, 16, 560);
    const cap = this.measure(this.opts.t("space"), 12, 560) + 18;
    const inset = PILL_H - ICON / 2 + 3;
    const total = inset + ICON + 9 + name + 14 + cap + PILL_H - 13;
    this.pillW = total / 2;
    this.card(
      -1,
      (g) => {
        const left = -total / 2 + inset;
        const icon = el("g", g, {
          transform: `translate(${left} ${-ICON / 2}) scale(${ICON / 24})`,
          class: "v-pill-icon",
        });
        icon.style.setProperty("--tone", rgb(this.colours[this.value]));
        this.stamp(icon, it.icon);
        const t = el("text", g, { class: "v-name", x: left + ICON + 9, y: 5.6 });
        t.textContent = it.name;

        const x = total / 2 - (PILL_H - 13) - cap;
        el("rect", g, { class: "v-key", x, y: -13, width: cap, height: 26, rx: 13 });
        const k = el("text", g, { class: "v-key-text", x: x + cap / 2, y: 4.3 });
        k.textContent = this.opts.t("space");
      },
      still,
    );
  }

  // ————— state —————

  show(keyboard = false) {
    if (this.open) return;
    this.open = true;
    const { s } = this;
    this.aim = { item: -1, action: -1 };
    s.power.set(0);
    s.fold.to(1, 0.46, 1);
    s.thick.to(1, 0.3, 0.86);
    s.round.to(1, 0.34, 0.84);
    this.ask(1);
    this.describe();
    if (keyboard) this.point({ item: this.value, action: -1 }, null);
    this.menu.focus({ preventScroll: true });
    this.opts.onOpen(true);
    this.wake();
  }

  hide(choice: Choice | null) {
    if (!this.open) return;
    this.open = false;
    this.held.by = "";
    this.opts.onOpen(false);
    if (document.activeElement === this.menu) this.button.focus({ preventScroll: true });
    const { s } = this;
    this.release();
    this.aim = { item: -1, action: -1 };
    if (choice && !this.opts.controlled) this.value = choice.item;
    s.press.to(0, 0.16);
    s.power.to(0, 0.24);
    s.fold.to(0, 0.34, 1);
    s.thick.to(0, 0.26, 1, 0.1);
    s.round.to(0, 0.34, 0.9, 0.09);
    this.show_pill();
    s.width.to(this.pillW, 0.34, 0.9);
    this.describe();
    this.wake();
    if (choice) {
      const it = this.opts.items[choice.item];
      this.opts.onChoose(it, choice.action < 0 ? null : it.actions[choice.action]);
    }
  }

  private release(dir = 0) {
    const p = this.pieces[this.aim.item];
    if (!p) return;
    p.band.to(0, 0.2);
    p.lit.to(0, 0.2);
    p.play.to(0, 0.34);
    p.wash.out(dir);
    for (const c of p.cells) c.wash.out(0);
  }

  point(next: Choice, angle: number | null) {
    const was = this.aim;
    const { s } = this;
    if (was.item !== next.item || was.action !== next.action) {
      const items = this.opts.items;
      const sideways = was.item >= 0 && next.item >= 0 && was.item !== next.item;
      const dir = sideways
        ? Math.sign(wrap(((next.item - was.item) * TAU) / this.n)) || 1
        : next.action > was.action
          ? 1
          : next.item < 0
            ? -1
            : next.action < was.action
              ? -1
              : 1;
      if (was.item !== next.item) this.release(sideways ? dir : 0);
      this.aim = next;
      if (next.item >= 0) {
        const p = this.pieces[next.item];
        p.lit.to(1, 0.17);
        if (was.item !== next.item) {
          p.play.set(0);
          p.wash.in(sideways ? dir : 0);
        }
        p.play.to(1, 0.95);
        p.band.to(next.action >= 0 ? 1 : 0, next.action >= 0 ? 0.32 : 0.2, next.action >= 0 ? 0.84 : 1);
        const way = Math.cos(this.middle(next.item)) < 0 ? -1 : 1;
        const along =
          was.item === next.item && was.action >= 0 && next.action >= 0
            ? Math.sign(next.action - was.action) * way
            : 0;
        p.cells.forEach((c, i) => {
          if (i === next.action) c.wash.in(along);
          else c.wash.out(along);
        });
        const it = items[next.item];
        this.peek(next.action < 0 ? it : it.actions[next.action], rgb(this.colours[next.item]), dir);
      } else this.ask(-1);
      s.power.to(next.item >= 0 ? 1 : 0, 0.34, 0.9);
      this.describe();
    }
    if (next.item >= 0) {
      const mid = this.middle(next.item);
      const aim = mid + (angle === null ? 0 : clamp(wrap(angle - mid), -0.7, 0.7) * 0.16);
      if (s.power.x < 0.02) s.focus.set(aim);
      s.focus.to(s.focus.x + wrap(aim - s.focus.x), 0.32, 0.88);
    }
    this.wake();
  }

  private middle = (i: number) => ((i + 0.5) / this.n) * TAU;

  // ————— input —————

  private locate(e: { clientX: number; clientY: number }) {
    const r = this.svg.getBoundingClientRect();
    const k = (REACH * 2) / r.width;
    const [x, y] = [(e.clientX - r.left - r.width / 2) * k, (e.clientY - r.top - r.height / 2) * k];
    return { r: Math.hypot(x, y), a: (Math.atan2(x, -y) + TAU) % TAU };
  }

  /**
   * A piece is chosen by the eighth it rests in, not by how wide it is drawn, or a widened piece would
   * cover its neighbour and catch a hand on its way there. The grip lets you aim at where an icon has
   * moved to as well. Either way the piece you get is always drawn under the pointer.
   */
  private pointAt(e: { clientX: number; clientY: number }) {
    const { r, a } = this.locate(e);
    if (r < HUB * 0.72) {
      this.point({ item: -1, action: -1 }, null);
      return r;
    }
    const view = this.view(true);
    const cur = this.aim.item;
    if (cur >= 0) {
      const fan = this.fan(cur, view);
      const d = wrap(a - fan.mid);
      const edge = view.outer(a) + (this.aim.action >= 0 ? -GAP : GAP / 2);
      if (fan.cells.length && r > edge && Math.abs(d) < fan.half + 0.12) {
        const off = fan.cells.map((c) => Math.abs(wrap(a - (c.a0 + c.a1) / 2)) - (c.a1 - c.a0) / 2);
        this.point({ item: cur, action: off.indexOf(Math.min(...off)) }, a);
        return r;
      }
    }
    let item = Math.floor((a / TAU) * this.n) % this.n;
    if (cur >= 0 && Math.abs(wrap(a - this.middle(cur))) < TAU / this.n / 2 + GRIP) item = cur;
    this.point({ item, action: -1 }, a);
    return r;
  }

  private listen() {
    const { signal } = this.off;
    const on = <K extends keyof WindowEventMap>(
      t: EventTarget,
      k: K,
      f: (e: WindowEventMap[K]) => void,
    ) => t.addEventListener(k, f as EventListener, { signal });
    on(this.button, "click", (e) => {
      if (e.detail !== 0 || this.open) return;
      this.button.focus({ preventScroll: true }); // pressed by a screen reader
      this.show(true);
    });
    on(this.button, "focus", () => {
      this.s.ring.to(this.button.matches(":focus-visible") ? 1 : 0, 0.12);
      this.wake();
    });
    on(this.button, "blur", () => {
      this.s.ring.to(0, 0.12);
      this.wake();
    });
    on(this.button, "pointerenter", (e) => {
      if (this.opts.hover && e.pointerType === "mouse" && !this.open) {
        this.s.press.to(-1, 0.2, 0.8);
        this.wake();
      }
    });
    on(this.button, "pointerleave", () => {
      if (!this.open) {
        this.s.press.to(0, 0.2);
        this.wake();
      }
    });
    on(this.root, "pointerdown", (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      if (!this.open && e.target !== this.button) return;
      e.preventDefault();
      this.s.ring.to(0, 0.1);
      if (!this.open) {
        this.held = { at: performance.now(), by: "pointer", moved: false };
        this.root.setPointerCapture(e.pointerId);
        this.s.press.set(1);
        this.s.press.to(0, 0.3);
        return this.show();
      }
      const { r } = this.locate(e);
      if (r > REACH) return this.hide(null);
      this.pointAt(e);
      this.held = { at: performance.now(), by: "pointer", moved: true };
      this.root.setPointerCapture(e.pointerId);
      this.s.press.to(1, 0.12);
      this.wake();
    });
    on(this.root, "pointermove", (e) => {
      if (this.open && e.isPrimary && this.pointAt(e) > HUB * 0.72) this.held.moved = true;
    });
    on(this.root, "pointerup", (e) => {
      if (this.held.by !== "pointer" || !e.isPrimary) return;
      const quick = !this.held.moved && performance.now() - this.held.at < 300;
      this.held.by = "";
      if (this.open && !quick) this.commit();
    });
    on(this.root, "pointercancel", () => {
      if (this.held.by === "pointer") this.hide(null);
      this.held.by = "";
    });
    on(this.root, "keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;

      if (!this.open) {
        const space = e.code === "Space";
        if (space || e.key === "Enter") {
          e.preventDefault();
          if (e.repeat) return;
          this.held = { at: performance.now(), by: e.code === "Space" ? "Space" : "", moved: false };
          this.show(true);
        }
        return;
      }

      // Tab can leave the document without firing focusin on another element.
      if (e.key === "Tab") return this.hide(null);
      const { item, action } = this.aim;
      const go = (c: Choice) => {
        e.preventDefault();
        this.held.moved = true;
        this.point(c, null);
      };
      const last = item < 0 ? -1 : this.opts.items[item].actions.length - 1;

      if (e.key === "Enter" || e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) this.commit();
        return;
      }
      if (e.key === "ArrowRight")
        return go({ item: item < 0 ? this.value : (item + 1) % this.n, action: -1 });
      if (e.key === "ArrowLeft")
        return go({ item: item < 0 ? this.value : (item + this.n - 1) % this.n, action: -1 });
      if (e.key === "ArrowDown")
        return go(
          item < 0 ? { item: this.value, action: -1 } : { item, action: Math.min(last, action + 1) },
        );
      if (e.key === "ArrowUp")
        return go(
          item < 0 ? { item: this.value, action: -1 } : { item, action: Math.max(-1, action - 1) },
        );
      const i = this.opts.items.findIndex((x) => x.key.toLowerCase() === e.key.toLowerCase());
      if (i >= 0) {
        e.preventDefault();
        this.hide({ item: i, action: -1 });
      }
    });
    on(this.root, "keyup", (e) => {
      if (e.code !== "Space" || this.held.by !== "Space") return;
      const quick = !this.held.moved && performance.now() - this.held.at < 300;
      this.held.by = "";
      if (this.open && !quick) this.commit();
    });
    on(window, "blur", () => {
      if (this.held.by === "Space") this.hide(null); // a key let go in another window never reaches us
      this.held.by = "";
    });
  }

  private commit() {
    this.hide(this.aim.item < 0 ? null : { ...this.aim });
  }

  private describe() {
    const it = this.opts.items[this.value];
    this.button.setAttribute("aria-label", this.opts.t("trigger", { name: it.name }));
    this.button.setAttribute("aria-expanded", String(this.open));
    this.menu.hidden = !this.open;
    this.root.toggleAttribute("data-open", this.open);
    const { item, action } = this.aim;
    if (item >= 0) this.menu.setAttribute("aria-activedescendant", this.menu.children[item].id);
    else this.menu.removeAttribute("aria-activedescendant");
    const a = this.opts.items[item]?.actions[action];
    this.status.textContent = a ? `${a.name}. ${a.value} ${a.note}` : "";
  }

  // ————— drawing —————

  /** Where everything is. With `goal` set, where it will be when it has settled, which is what a pointer should hit. */
  private view(goal = false) {
    const { s } = this;
    const get = (k: Spring) => (goal ? k.goal : k.x);
    const focus = get(s.focus);
    const power = get(s.power);
    const press = Math.max(-0.6, s.press.x);
    const fold = get(s.fold);
    const thick = Math.max(0, get(s.thick));
    const round = get(s.round);
    const swell = power * (1 - 0.45 * Math.max(0, press));
    // From pill to window by its own width and height, so it is round at the ends all the way.
    const more = 2 * Math.max(0, -press);
    const high = mix(PILL_H + more, HUB, round);
    const shape = pill(Math.max(high, mix(get(s.width) + more, HUB, round)), high);
    const turn = (rest: number) =>
      focus +
      fisheye(
        rest - focus > Math.PI
          ? rest - focus - TAU
          : rest - focus < -Math.PI
            ? rest - focus + TAU
            : rest - focus,
        FISH * power,
      );
    const hub: Fn = (a) => shape(a) + 0.42 * SWELL * swell * bell(wrap(a - focus), 0.6);
    const inner: Fn = (a) => hub(a) + GAP;
    const outer: Fn = (a) =>
      inner(a) + thick * (RING + 0.58 * SWELL * swell * bell(wrap(a - focus), 0.85));
    const span = (i: number): [number, number] => {
      const half = (TAU / this.n / 2) * fold;
      const mid = (i + 0.5) * 2 * half;
      const d = wrap(mid - focus);
      return [focus + fisheye(d - half, FISH * power), focus + fisheye(d + half, FISH * power)];
    };
    return { hub, inner, outer, span, turn, fold, thick };
  }

  /** The actions of one item: as wide as their words, with the same room either side of each. */
  private fan(i: number, view: ReturnType<Wheel["view"]>) {
    const p = this.pieces[i];
    const [a0, a1] = view.span(i);
    const mid = (a0 + a1) / 2;
    const r = view.outer(mid) + GAP + BAND / 2;
    const wide = p.cells.map((c) => (c.word.width + 2 * 17 + GAP) / r);
    const half = wide.reduce((x, y) => x + y, 0) / 2;
    // Below the middle the words run the other way, so the order does too: first is always on the left.
    const way = Math.cos(mid) < 0 ? -1 : 1;
    let a = mid - way * half;
    const cells = wide.map((w) => {
      const b = a + way * w;
      const cell = { a0: Math.min(a, b), a1: Math.max(a, b) };
      a = b;
      return cell;
    });
    return { mid, half, cells };
  }

  /** Lay a word along the curve. Below the middle it runs the other way, so it is never upside down. */
  private lay(
    word: Word,
    r: Fn,
    mid: number,
    start: number,
    spread: number,
    alpha: number,
    colour: (a: number) => string,
  ) {
    const under = Math.cos(mid) < 0;
    const way = under ? -1 : 1;
    word.letters.forEach((t, j) => {
      const on = alpha * smooth(j * 0.05, 0.55 + j * 0.05, spread);
      if (on < 0.01) {
        t.style.display = "none";
        return;
      }
      const rad = r(mid);
      const a = mid + (way * (start + word.x[j] * spread)) / rad;
      const [x, y] = at(r(a) + (under ? 1 : -1) * LABEL * 0.355, a);
      t.style.display = "";
      t.setAttribute(
        "transform",
        `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(((a + (under ? Math.PI : 0)) * 180) / Math.PI).toFixed(2)})`,
      );
      t.setAttribute("fill", colour(a));
      t.setAttribute("opacity", on.toFixed(3));
    });
  }

  private wake() {
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    const dt = clamp((now - this.last) / 1000, 0, 0.05);
    this.last = now;
    const calm = this.opts.reduced;
    let busy = false;
    for (const k of Object.values(this.s)) if (k.step(dt, calm)) busy = true;
    for (const p of this.pieces) {
      for (const k of [
        p.band,
        p.lit,
        p.play,
        p.wash.lo,
        p.wash.hi,
        ...p.cells.flatMap((c) => [c.wash.lo, c.wash.hi]),
      ])
        if (k.step(dt, calm)) busy = true;
    }
    this.draw();
    this.raf = busy ? requestAnimationFrame(this.frame) : 0;
  };

  private draw() {
    const view = this.view();
    const { hub, inner, outer, span } = view;
    const { s } = this;
    const [ink, pale, dark] = ["var(--v-ring)", "var(--v-text)", "#141518"];
    const pushes: { mid: number; half: number; by: number }[] = [];

    this.pieces.forEach((p, i) => {
      const [a0, a1] = span(i);
      const mid = (a0 + a1) / 2;
      const wide = (a1 - a0) * ((inner(mid) + outer(mid)) / 2);
      const lit = p.lit.x;
      const shown = view.thick > 0.04 && wide > GAP + 2;
      if (shown) p.wash.paint(a0, a1, inner, outer);
      else for (const e of [p.wash.base, p.wash.tint, p.wash.clip]) e.setAttribute("d", "");
      const mark = (a: number) => (p.wash.has((a - a0) / (a1 - a0)) ? dark : pale);
      // The name comes out from behind its icon exactly as fast as there is room for it.
      const spread = clamp((wide - 124) / 34) * smooth(0, 0.4, lit);
      const total = ICON + spread * (9 + p.word.width);
      const lane: Fn = (a) => (inner(a) + outer(a)) / 2;
      const way = Math.cos(mid) < 0 ? -1 : 1;
      const ia = mid + (way * (ICON - total)) / 2 / lane(mid);
      const [x, y] = at(lane(ia), ia);
      const grow = smooth(0.35, 0.95, view.thick) * smooth(20, 40, wide);
      const k = (ICON / 24) * mix(0.7, 1, grow);
      p.icon.setAttribute(
        "transform",
        `translate(${(x - 12 * k).toFixed(2)} ${(y - 12 * k).toFixed(2)}) scale(${k.toFixed(4)})`,
      );
      p.icon.setAttribute("opacity", grow.toFixed(3));
      const over = p.wash.has((ia - a0) / (a1 - a0));
      p.icon.style.setProperty("--mark", over ? dark : pale);
      p.icon.style.setProperty("--behind", over ? rgb(this.colours[i]) : ink);
      if (Math.abs(p.posed - p.play.x) > 1e-3) {
        p.posed = p.play.x;
        this.opts.items[i].icon(clamp(p.play.x)).forEach(([, d], j) => {
          p.layers[j].setAttribute("d", d);
        });
      }
      this.lay(p.word, lane, mid, ICON / 2 + 9 * spread - (total - ICON) / 2, spread, 1, mark);

      const band = Math.max(0, p.band.x);
      const live = band > 0.02;
      const fan = live ? this.fan(i, view) : null;
      if (fan) pushes.push({ mid, half: fan.half, by: band * (BAND + GAP) });
      p.cells.forEach((c, j) => {
        if (!fan) {
          if (c.wash.base.getAttribute("d") || c.wash.tint.getAttribute("d"))
            for (const e of [c.wash.base, c.wash.tint, c.wash.clip]) e.setAttribute("d", "");
          c.word.letters.forEach((t) => {
            t.style.display = "none";
          });
          return;
        }
        // They fan out from the middle of their own piece.
        const open = mix(0.55, 1, Math.min(band, 1.04));
        const [b0, b1] = [mid + (fan.cells[j].a0 - mid) * open, mid + (fan.cells[j].a1 - mid) * open];
        const from: Fn = (a) => outer(a) + GAP * Math.min(1, band * 2);
        const to: Fn = (a) => from(a) + BAND * band;
        c.wash.paint(b0, b1, from, to);
        const m = (b0 + b1) / 2;
        const sp = smooth(0.3, 1, band);
        this.lay(
          c.word,
          (a) => (from(a) + to(a)) / 2,
          m,
          (-c.word.width / 2) * sp,
          sp,
          smooth(0.35, 0.9, band),
          (a) => (c.wash.has((a - b0) / (b1 - b0)) ? dark : pale),
        );
      });
    });

    const shape = blob(hub);
    this.hub.setAttribute("d", shape);
    this.hub.setAttribute("stroke-width", (3 * s.ring.x * (this.open ? 0 : 1)).toFixed(2));
    this.mask.setAttribute("d", shape);
    this.cards = this.cards.filter((c) => {
      const d = c.pos - s.turn.x;
      if (Math.abs(d) > 1.6 && Math.abs(c.pos - s.turn.goal) > 0.5) {
        c.g.remove();
        return false;
      }
      // The disc is pinned well below the window, so what is on it swings through.
      c.g.setAttribute("transform", `rotate(${(d * 46).toFixed(2)} 0 ${HUB * 2.6})`);
      return true;
    });

    // The scale round the outside is bent by the same rule as the ring, and moves out of the way of the actions.
    let d = "";
    const show = view.thick;
    if (show > 0.05) {
      const marks = this.n * 9;
      for (let k = 0; k <= marks; k++) {
        const rest = (k / marks) * TAU * view.fold;
        if (k === marks && view.fold > 0.999) continue;
        const a = view.turn(rest);
        const near = bell(wrap(a - s.focus.x), 0.5) * s.power.x;
        let push = 0;
        for (const q of pushes)
          push = Math.max(
            push,
            q.by * (1 - smooth(q.half - 0.02, q.half + 0.2, Math.abs(wrap(a - q.mid)))),
          );
        const r = outer(a) + 9 + push;
        const long = (k % 9 ? 3.5 : 7) + 4 * near;
        const [x0, y0] = at(r, a);
        const [x1, y1] = at(r + long * show, a);
        d += `M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}`;
      }
    }
    this.ticks.setAttribute("d", d);
    this.ticks.setAttribute("opacity", smooth(0.3, 1, show).toFixed(3));

    // The real button lies exactly on the pill.
    const w = s.width.x;
    this.button.style.cssText = `width:${((w / REACH) * 100).toFixed(2)}%;height:${((PILL_H / REACH) * 100).toFixed(2)}%`;
  }

  destroy() {
    this.off.abort();
    cancelAnimationFrame(this.raf);
    this.root.replaceChildren();
    this.root.removeAttribute("data-open");
  }
}
