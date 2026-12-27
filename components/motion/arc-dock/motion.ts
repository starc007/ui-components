import { ARC, COLLAR, EDGE, ORBIT, PAST, PLUS, TABS, THIRD, TILE, TOOLS } from "./geometry";
import { clamp, type IconId, mix, n, puppet } from "./icons";
import { surface } from "./surface";

// The sheets, riders and icon fills share a clock. Each sheet follows the previous
// one's live position so a second press can reverse the entire fan mid-turn.
class Glide {
  v = 0;
  x: number;
  to: number;
  constructor(x = 0) {
    this.x = this.to = x;
  }
  step(dt: number, response: number, damp = 1) {
    const w = (2 * Math.PI) / response;
    const off = this.x - this.to;
    const e = Math.exp(-damp * w * dt);
    if (damp < 1) {
      const wd = w * Math.sqrt(1 - damp * damp);
      const b = (this.v + damp * w * off) / wd;
      const [c, s] = [Math.cos(wd * dt), Math.sin(wd * dt)];
      const x = e * (off * c + b * s);
      this.v = e * wd * (b * c - off * s) - damp * w * x;
      this.x = this.to + x;
    } else {
      const j = this.v + w * off;
      this.x = this.to + (off + j * dt) * e;
      this.v = (this.v - j * w * dt) * e;
    }
    if (Math.abs(this.x - this.to) < 0.0004 && Math.abs(this.v) < 0.004) this.snap(this.to);
  }
  snap(x: number) {
    this.x = this.to = x;
    this.v = 0;
  }
  get still() {
    return this.x === this.to && this.v === 0;
  }
}

const SWELL = 0.7;

export function machine(dock: HTMLElement) {
  let calm = false;
  const draw = surface(dock);
  const plus = dock.querySelector(".arc-plus path");
  const sheets = [new Glide(), new Glide(), new Glide()];
  const cone = { at: new Glide(TOOLS[1].at), out: new Glide(), press: new Glide() };
  const icons = [...dock.querySelectorAll<SVGSVGElement>("svg[data-icon]")].map((svg) => ({
    id: svg.dataset.icon as IconId,
    pose: puppet(svg),
    fill: new Glide(),
    held: new Glide(),
    /** Times touched, on its spring. */
    count: new Glide(),
    /** Swinging from a touch, and not only following the cursor. */
    loose: false,
    x: new Glide(),
    y: new Glide(),
    near: new Glide(),
    /** Where on the tile the finger is, from its middle. */
    tip: [0, 0],
    light: svg.parentElement?.querySelector<HTMLElement>(".arc-light i"),
    dent: svg.parentElement?.querySelector<HTMLElement>(".arc-dent"),
    sunk: svg.parentElement?.querySelector<HTMLElement>(".arc-sunk"),
    drop: svg.parentElement?.querySelector<HTMLElement>(".arc-drop"),
    rider: svg.closest<HTMLElement>("[data-rider]"),
  }));
  let open = false;
  let hot = -1;
  let swell = -1;
  let frame = 0;
  let before = 0;

  function tick(now: number) {
    frame = 0;
    // Reduced motion resolves the linked springs in one tick.
    const dt = calm ? 9 : Math.max(0, Math.min(0.034, (now - before) / 1000));
    before = now;

    // Opening, each sheet is pulled by the one before it. Closing, the order turns round.
    const order = open ? [0, 1, 2] : [2, 1, 0];
    const was = sheets[2].x;
    order.forEach((i, k) => {
      sheets[i].to = k ? sheets[order[k - 1]].x : open ? 1 : 0;
      sheets[i].step(dt, open ? 0.56 : 0.32);
    });
    if (calm) for (const s of sheets) s.snap(open ? 1 : 0);
    // The last sheet meets the bar, and that sets off the light.
    // Keep the final hit areas inactive until the tools arrive.
    dock.toggleAttribute("data-ready", open && sheets[2].x >= EDGE);
    if (open && !calm && was < EDGE && sheets[2].x >= EDGE) swell = 0;
    if (swell >= 0) swell = !open || swell >= 1 ? -1 : Math.min(1, swell + dt / SWELL);

    const turn = sheets.map((s) => s.x * (Math.PI + PAST));
    const out = sheets.map((s, i) =>
      mix(COLLAR - 8, ARC - 5 * (2 - i), 1 - (1 - clamp(s.x / 0.5)) ** 3),
    );
    // Whatever lies on the last sheet turns with it, and is upright when it lands.
    const lag = turn[2] - (Math.PI + PAST);
    const run = swell < 0 ? 0 : 1 - (1 - swell) ** 2;
    const lit = mix(PLUS - 6, ARC + 60, run);
    const power = swell < 0 ? 0 : Math.min(1, swell * 9) * (1 - swell) ** 0.7;

    // The cone waits until the sheet it lies on is there.
    const visible = hot >= 0 && open && turn[2] > Math.PI - TOOLS[hot].at + THIRD / 2;
    cone.out.to = visible ? 1 : 0;
    if (hot >= 0) {
      if (cone.out.x < 0.02) cone.at.snap(TOOLS[hot].at);
      cone.at.to = TOOLS[hot].at;
    }
    cone.out.step(dt, visible ? 0.34 : 0.26);
    cone.at.step(dt, 0.3);
    cone.press.step(dt, cone.press.to ? 0.3 : 0.4);

    let busy =
      swell >= 0 ||
      !sheets.every((s) => s.still) ||
      !cone.out.still ||
      !cone.at.still ||
      !cone.press.still;
    for (const it of icons) {
      it.fill.step(dt, it.fill.to ? 0.5 : 0.34);
      it.held.step(dt, it.held.to ? 0.12 : 0.5);
      it.count.step(dt, it.loose ? 0.7 : 0.45, it.loose && !calm ? 0.58 : 1);
      if (it.count.still) it.loose = false;
      for (const g of [it.x, it.y, it.near]) g.step(dt, 0.3);
      it.pose(it.fill.x, it.count.x, { x: it.x.x, y: it.y.x, near: it.near.x });
      busy ||= ![it.fill, it.held, it.count, it.x, it.y, it.near].every((g) => g.still);
      if (it.light && it.dent && it.sunk && it.drop) {
        // The light is the ink's own front, further down: strong on its way up, quiet once it is there.
        // It starts from under the finger and spreads.
        const up = it.fill.x;
        const [tx, ty] = it.tip;
        it.light.style.transform = `translate(${(tx * 0.5 * (1 - up)).toFixed(2)}px, ${((1 - Math.max(up, 0.42 * it.held.x)) * 100).toFixed(2)}%)`;
        it.light.style.opacity = Math.min(1, 0.5 + 2 * up * (1 - up) + 0.45 * it.held.x).toFixed(3);
        it.dent.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px)`;
        it.dent.style.opacity = it.sunk.style.opacity = it.held.x.toFixed(3);
        it.drop.style.opacity = (1 - it.held.x).toFixed(3);
      }
      if (!it.rider) continue;
      const a = Number(it.rider.dataset.rider) - lag;
      const r = (ORBIT * out[2]) / ARC;
      it.rider.style.visibility = a < Math.PI + 0.5 ? "" : "hidden"; // still under the bar
      it.rider.style.transform = `translate(${(r * Math.cos(a)).toFixed(2)}px, ${(-r * Math.sin(a)).toFixed(2)}px) rotate(${lag.toFixed(4)}rad)`;
    }
    plus?.setAttribute("transform", `rotate(${n(sheets[1].x * 135)} 12 12)`);

    draw(turn, out, cone.at.x - lag, cone.out.x, cone.press.x, lit, power);
    if (busy) wake();
  }
  function wake() {
    if (frame) return;
    frame = requestAnimationFrame(tick);
  }
  const start = () => {
    if (!frame) before = performance.now();
    wake();
  };
  const byId = Object.fromEntries(icons.map((it) => [it.id, it]));
  /** It does its job once more. Touched again part way through, it carries on. */
  const touch = (id: IconId) => {
    const it = byId[id];
    it.count.to += id === "discover" ? 2 : 1; // for the needle, once right round
    it.loose = true;
    start();
  };
  return {
    open(to: boolean, reduced: boolean) {
      calm = reduced;
      if (reduced) {
        swell = -1;
        for (const it of icons) it.near.snap(0);
        const needle = byId.discover.count;
        needle.snap(Math.round(needle.to));
      }
      open = to;
      start();
    },
    /** `at` is a tool, or −1 for none. */
    point(at: number, keys = false) {
      if (at >= 0 && at !== hot && !keys) touch(TOOLS[at].id);
      hot = at;
      TOOLS.forEach((t, i) => {
        byId[t.id].fill.to = i === at ? 1 : 0;
      });
      // Tab can reach a tool before the opening sweep has finished.
      if (keys && sheets[2].x < EDGE) {
        for (const s of sheets) s.snap(1);
        cancelAnimationFrame(frame);
        tick(performance.now());
      } else start();
    },
    /** The cursor is over the bar, here on the screen, or has left it. */
    look(to: { x: number; y: number } | null) {
      if (calm) return;
      for (const { id } of TABS) {
        const it = byId[id];
        const r = to && it.drop?.getBoundingClientRect();
        const unit = r ? (Math.max(1, r.width) / TILE) * (30 / 24) : 1;
        const [x, y] =
          r && to
            ? [(to.x - r.left - r.width / 2) / unit, (to.y - r.top - r.height / 2) / unit]
            : [0, 0];
        const far = Math.hypot(x, y);
        const near = r ? clamp(1.5 - far / 74) : 0;
        it.near.to = near;
        if (near) [it.x.to, it.y.to] = [x, y];
        if (id !== "discover") continue;
        // The needle has no front, so it turns the shorter way. Right on top of it, it stays as it is.
        if (near < 0.15) it.count.to = Math.round(it.count.to);
        else if (far > 3.5) {
          const want = Math.atan2(x, -y) / Math.PI - 0.25;
          it.count.to += want - it.count.to - Math.round(want - it.count.to);
        }
      }
      start();
    },
    press(on: boolean) {
      cone.press.to = on ? 1 : 0;
      start();
    },
    /** A finger down on a tab: it gives way there, and the light gathers. */
    hold(id: IconId, at?: { x: number; y: number }) {
      const it = byId[id];
      if (at && it.drop) {
        const r = it.drop.getBoundingClientRect();
        const k = Math.max(1, r.width) / TILE;
        it.tip = [(at.x - r.left) / k - TILE / 2, (at.y - r.top) / k - TILE / 2];
      }
      it.held.to = at ? 1 : 0;
      start();
    },
    touch,
    choose(id: IconId, now: boolean) {
      for (const t of TABS) {
        const f = byId[t.id].fill;
        f.to = t.id === id ? 1 : 0;
        if (now) f.snap(f.to);
      }
      if (now) {
        cancelAnimationFrame(frame);
        tick(performance.now());
      } else start();
    },
    free() {
      cancelAnimationFrame(frame);
    },
  };
}
