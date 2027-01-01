/**
 * A strip of paper hanging from a slot, as a chain of thin slices. Each slice
 * holds its own tilt, and positions are added up from the slot down, so the
 * paper bends and swings but can never stretch or jitter.
 *
 * Units are px, seconds and radians. x is right, y is down, z is towards the
 * viewer, and the slot is at 0, 0, 0.
 */

/** Height of one slice. A whole number keeps text crisp across the cuts. */
export const SLICE = 12;
/** Paper kept above the slot line, so the cut edge is hidden until it rips. */
export const TAIL = 7;

/** Fixed step. Small enough for the stiffest spring below to stay stable. */
const STEP = 1 / 240;
/** How hard the paper resists bending, and how hard its weight straightens it. Together they set how long its curves are. */
const BEND = 3000;
const WEIGHT = 85;
/** Air drag on the swing, and friction between neighbouring slices, which keeps ripples long and soft. */
const AIR = 2.6;
const FRICTION = 32;
/** The roll's memory: slices at the free end that curl, and by how much each. */
const CURL_SLICES = 11;
const CURL = 0.115;
/** Tilt at which the slot pushes paper out. */
const SLOT_TILT = 0.1;
/** Distance below the slot over which a sideways swing bends in. */
const SWING_BEND = 130;
const MAX_SWING = 0.1;
/** Pull, in px, before the edge starts to rip, and the further pull that rips it across. */
const RIP_FROM = 26;
const RIP_ACROSS = 95;
/** How far the paper swings open around the last corner, at a full rip. */
const RIP_HINGE = 0.15;
const GRAVITY = 1900;
/** Fastest a loose sheet falls. Paper is mostly air drag. */
const FALL_SPEED = 560;
/** When a falling sheet starts to fade, and when it is gone. */
const FADE_FROM = 0.4;
const FALL_TIME = 1;

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const smooth = (value: number) => {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
};

type Mode = "held" | "loose" | "falling";

export class PaperStrip {
  readonly count: number;
  /** Length of paper below the slot line. */
  out = 0;
  mode: Mode = "held";
  /** 0 to 1 across the width. Never goes back. */
  ripped = 0;
  /** -1 rips from the left edge, 1 from the right. */
  ripSide = 1;
  opacity = 1;

  /** Where each slice's top edge is, and how it is turned. */
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly z: Float32Array;
  readonly tilt: Float32Array;
  readonly turn: Float32Array;
  /** Movement of the whole strip, applied after the slices. */
  offsetX = 0;
  offsetY = 0;
  hinge = 0;

  private readonly spin: Float32Array;
  private readonly force: Float32Array;
  private swing = 0;
  private swingSpeed = 0;
  private hingeSpeed = 0;
  /** 0 while the slot holds the top, 1 once the sheet turns as one piece. */
  freed = 0;
  private grab: { slice: number; dx: number; dy: number; from: number; side: number } | null = null;
  /** Loose sheet: the slice it is carried by, and that point's position and speed. */
  private carry = 0;
  private px = 0;
  private py = 0;
  private vx = 0;
  private vy = 0;
  private startX = 0;
  private startY = 0;
  private age = 0;
  private clock = 0;
  private left = 0;

  constructor(
    count: number,
    readonly width: number,
  ) {
    this.count = count;
    this.x = new Float32Array(count);
    this.y = new Float32Array(count);
    this.z = new Float32Array(count);
    this.tilt = new Float32Array(count);
    this.turn = new Float32Array(count);
    this.spin = new Float32Array(count);
    this.force = new Float32Array(count);
  }

  get length() {
    return this.count * SLICE - TAIL;
  }

  /** How far the held point has been moved, or null when nobody holds it. */
  get pulling(): { dx: number; dy: number } | null {
    return this.grab;
  }

  /** Puts it straight to its resting shape, with `out` px showing. */
  rest(out: number) {
    this.out = out;
    for (let i = 0; i < 900; i++) this.step();
    this.place();
  }

  /** Slice under a point `y` px below the slot. */
  sliceAt(y: number) {
    let found = 0;
    for (let i = 0; i < this.count; i++) if (this.y[i] <= y) found = i;
    return found;
  }

  hold(slice: number, side: number) {
    this.grab = { slice, dx: 0, dy: 0, from: this.ripped, side };
  }

  /** Moves the held point, in px from where it was picked up. */
  pull(dx: number, dy: number) {
    const grab = this.grab;
    if (!grab) return;
    grab.dx = dx;
    grab.dy = dy;
    if (this.mode !== "held") return;
    const effort = Math.max(0, dy) + Math.abs(dx) * 0.7 + Math.max(0, -dy) * 0.4;
    const ripped = grab.from + (effort - RIP_FROM) / RIP_ACROSS;
    if (ripped <= this.ripped) return;
    // A sideways pull opens the far edge first; a straight one, the side it is held by.
    if (this.ripped === 0) this.ripSide = Math.abs(dx) > 10 ? -Math.sign(dx) : grab.side;
    this.ripped = Math.min(1, ripped);
    if (this.ripped === 1) this.free(dx, dy);
  }

  /** Lets go. A loose sheet falls; a held one swings back. */
  release() {
    this.grab = null;
    if (this.mode !== "loose") return;
    this.mode = "falling";
    this.age = 0;
    // It now turns around its middle rather than the fingers.
    this.carry = this.count >> 1;
    const [x, y] = this.point(this.carry);
    this.px = x + this.offsetX;
    this.py = y + this.offsetY;
    this.vx = clamp(this.vx, -700, 700);
    this.vy = clamp(this.vy, -700, FALL_SPEED);
  }

  /** A breath of air on the paper around one slice. */
  puff(slice: number, strength: number) {
    for (let i = 0; i < this.count; i++) this.spin[i] += strength * Math.exp(-(((i - slice) / 4) ** 2));
  }

  /** Runs `seconds` of movement and reports whether anything is still moving. */
  advance(seconds: number) {
    this.left += Math.min(seconds, 0.05);
    while (this.left >= STEP) {
      this.step();
      this.left -= STEP;
    }
    this.place();
    if (this.mode !== "held" || this.grab) return true;
    let most = Math.abs(this.swingSpeed) + Math.abs(this.hingeSpeed);
    for (let i = 0; i < this.count; i++) most = Math.max(most, Math.abs(this.spin[i]));
    return most > 0.006;
  }

  /** The slot lets go: from here the strip follows the hand. */
  private free(dx: number, dy: number) {
    const slice = this.grab?.slice ?? this.count >> 1;
    this.mode = "loose";
    this.carry = slice;
    const [x, y] = this.point(slice);
    this.px = x;
    this.py = y;
    this.vx = 0;
    this.vy = 0;
    // The hand is ahead of the paper by now. Where it was picked up is the reference.
    this.startX = x - dx * 0.35;
    this.startY = y - dy * 0.35;
  }

  /** A slice's position with the hinge applied. */
  private point(slice: number): [number, number] {
    const pivot = (-this.ripSide * this.width) / 2;
    const cos = Math.cos(this.hinge);
    const sin = Math.sin(this.hinge);
    const x = this.x[slice] - pivot;
    const y = this.y[slice];
    return [pivot + x * cos - y * sin, x * sin + y * cos];
  }

  private step() {
    const { count, tilt, spin, grab } = this;
    const force = this.force;
    this.clock += STEP;
    const held = this.mode === "held";
    const falling = this.mode === "falling";
    const hidden = count * SLICE - this.out - TAIL;
    const first = held ? Math.max(0, Math.floor((hidden + TAIL) / SLICE)) : 0;
    const tension = held && grab ? clamp(grab.dy + Math.abs(grab.dx) * 0.5, 0, 120) * 7 : 0;
    const push = held && grab ? clamp(-grab.dy, 0, 60) * 5 : 0;

    for (let i = first; i < count; i++) {
      const above = i > first ? tilt[i - 1] : held ? SLOT_TILT : tilt[i];
      const aboveSpin = i > first ? spin[i - 1] : held ? 0 : spin[i];
      const curl = CURL * smooth((i - (count - CURL_SLICES)) / CURL_SLICES + 0.1);
      let a = BEND * (above + (i > first ? curl : 0) - tilt[i]) + FRICTION * (aboveSpin - spin[i]);
      if (i < count - 1) {
        const next = CURL * smooth((i + 1 - (count - CURL_SLICES)) / CURL_SLICES + 0.1);
        a += BEND * (tilt[i + 1] - next - tilt[i]) + FRICTION * (spin[i + 1] - spin[i]);
      }
      if (falling) {
        // Nothing pulls a falling sheet straight. Air rolls a slow wave along it.
        const wave = 0.38 * Math.sin(this.clock * 6.5 - i * 0.2) + 0.15 * Math.sin(this.clock * 3.1);
        a += 70 * (wave - tilt[i]);
      } else if (held || i >= this.carry) {
        a -= (WEIGHT * ((count - i) / count) + (grab && i < grab.slice ? tension : 0)) * Math.sin(tilt[i]);
        if (push && grab) a += i < grab.slice ? push : -push;
        // Moving through air, the part below the hand trails behind it.
        if (!held) a -= clamp(this.vy, -500, 500) * 0.04;
      } else {
        // Above the hand the paper leans over, towards the viewer.
        a += WEIGHT * (-0.45 * (1 - i / (this.carry + 1)) - tilt[i]);
      }
      force[i] = a - AIR * spin[i];
    }
    for (let i = 0; i < first; i++) {
      tilt[i] = SLOT_TILT;
      spin[i] = 0;
    }
    for (let i = first; i < count; i++) {
      spin[i] += force[i] * STEP;
      tilt[i] = clamp(tilt[i] + spin[i] * STEP, -1.1, 1.1);
    }

    // Sideways swing of the strip as a whole.
    let swingTo = 0;
    let stiff = 46;
    let damp = 3.2;
    if (held && grab) {
      swingTo = clamp(-grab.dx / (this.y[grab.slice] + 90), -MAX_SWING, MAX_SWING);
      stiff = 420;
      damp = 30;
    } else if (this.mode === "loose") {
      swingTo = clamp(this.vx * 0.0006, -0.4, 0.4);
      stiff = 90;
      damp = 9;
    } else if (falling) {
      swingTo = 0.28 * Math.sin(this.clock * 4.4);
      stiff = 30;
      damp = 4;
    }
    this.swingSpeed += (stiff * (swingTo - this.swing) - damp * this.swingSpeed) * STEP;
    this.swing += this.swingSpeed * STEP;

    const hingeTo = held ? this.ripSide * this.ripped * RIP_HINGE : 0;
    this.hingeSpeed += ((held ? 320 : 120) * (hingeTo - this.hinge) - (held ? 22 : 14) * this.hingeSpeed) * STEP;
    this.hinge += this.hingeSpeed * STEP;

    if (held) return;
    this.freed = Math.min(1, this.freed + STEP / 0.22);
    if (falling) {
      this.age += STEP;
      this.vy += GRAVITY * (1 - this.vy / FALL_SPEED) * STEP;
      this.vx += (160 * Math.sin(this.clock * 4.4 + 1.4) - this.vx) * 3 * STEP;
      this.opacity = 1 - smooth((this.age - FADE_FROM) / (FALL_TIME - FADE_FROM));
    } else if (grab) {
      this.vx += (380 * (this.startX + grab.dx - this.px) - 34 * this.vx) * STEP;
      this.vy += (380 * (this.startY + grab.dy - this.py) - 34 * this.vy) * STEP;
    }
    this.px += this.vx * STEP;
    this.py += this.vy * STEP;
  }

  /** Adds the tilts up into positions. */
  private place() {
    const hidden = this.count * SLICE - this.out - TAIL;
    let x = 0;
    let y = this.mode === "held" ? -(hidden + TAIL) : -TAIL;
    let z = 0;
    const loose = smooth(this.freed);
    for (let i = 0; i < this.count; i++) {
      this.x[i] = x;
      this.y[i] = y;
      this.z[i] = z;
      // A slice on its way through the slot bends by as much of it as is out.
      const clear = this.mode === "held" ? clamp((y + SLICE) / SLICE, 0, 1) : 1;
      const tilt = this.tilt[i] * (clear + (1 - clear) * loose);
      const turn = this.swing * (loose + (1 - loose) * smooth(y / SWING_BEND));
      this.turn[i] = turn;
      const down = Math.cos(tilt) * SLICE;
      x -= Math.sin(turn) * down;
      y += Math.cos(turn) * down;
      z += Math.sin(tilt) * SLICE;
    }
    if (this.mode === "held") return;
    // Depth is measured from the hand, so the held point stays under it.
    const depth = this.z[this.carry] * loose;
    for (let i = 0; i < this.count; i++) this.z[i] -= depth;
    const [px, py] = this.point(this.carry);
    this.offsetX = this.px - px;
    this.offsetY = this.py - py;
  }
}
