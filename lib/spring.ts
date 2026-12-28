/** One spring, solved exactly for whatever time has gone by, so it can be sent somewhere new at any moment. */
export class Spring {
  v = 0;
  goal: number;
  private w = 20;
  private z = 1;
  private wait = 0;
  constructor(public x: number) {
    this.goal = x;
  }
  to(goal: number, time = 0.3, damp = 1, wait = 0) {
    this.goal = goal;
    this.w = 5.2 / time;
    this.z = damp;
    this.wait = wait;
  }
  set(x: number) {
    this.x = this.goal = x;
    this.v = this.wait = 0;
  }
  step(dt: number, snap: boolean): boolean {
    const w = this.w;
    const z = this.z;
    const d = this.x - this.goal;
    if (snap || (Math.abs(d) < 4e-4 && Math.abs(this.v) < 4e-3)) {
      this.set(this.goal);
      return false;
    }
    if (this.wait > 0) {
      this.wait -= dt;
      return true;
    }
    const e = Math.exp(-z * w * dt);
    if (z >= 1) {
      const c = this.v + w * d;
      this.x = this.goal + (d + c * dt) * e;
      this.v = (this.v - c * w * dt) * e;
    } else {
      const q = w * Math.sqrt(1 - z * z);
      const c = (this.v + z * w * d) / q;
      const [cos, sin] = [Math.cos(q * dt), Math.sin(q * dt)];
      this.x = this.goal + e * (d * cos + c * sin);
      this.v = e * ((c * q - z * w * d) * cos - (d * q + z * w * c) * sin);
    }
    return true;
  }
}
