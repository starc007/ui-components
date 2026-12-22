import { labelStride } from "../xy/scale";
import { type DotSimulation, noise } from "./simulation";

const NICE_YEAR_STEPS = [1, 2, 5, 10, 20, 50, 100];
/** Opacity steps per color. Dots sharing a step are filled as one path. */
const SHADES = 12;

function isLight(color: string) {
  const parts = color.match(/[\d.]+/g)?.map(Number) ?? [];
  // rgb() channels run to 255; oklch(), oklab() and lab() lead with lightness.
  if (color.startsWith("rgb")) return (parts[0] + parts[1] + parts[2]) / 3 > 128;
  return (parts[0] ?? 0) > (color.startsWith("lab") || color.startsWith("lch") ? 50 : 0.5);
}

export function paint(
  canvas: HTMLCanvasElement,
  sim: DotSimulation,
  {
    width,
    height,
    color,
    years,
    timelineBase,
  }: {
    width: number;
    height: number;
    color: string;
    years: { from: number; to: number };
    timelineBase: number;
  },
) {
  const context = canvas.getContext("2d");
  if (!context || !width) return;
  // Match the pixels the canvas covers on screen, so dots stay crisp and even in a scaled parent.
  const zoom = canvas.getBoundingClientRect().width / width || 1;
  const dpr = Math.min((window.devicePixelRatio || 1) * zoom, 2);
  const pixelWidth = Math.round(width * dpr);
  const pixelHeight = Math.round(height * dpr);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  context.clearRect(0, 0, width, height);
  const style = getComputedStyle(canvas);
  const ink = style.color;

  const plain: (Path2D | undefined)[] = [];
  const picked: (Path2D | undefined)[] = [];
  const add = (paths: (Path2D | undefined)[], alpha: number, i: number) => {
    const shade = Math.round(alpha * SHADES);
    if (shade <= 0) return;
    let path = paths[shade];
    if (!path) {
      path = new Path2D();
      paths[shade] = path;
    }
    const x = sim.x[i];
    const y = sim.y[i];
    const r = sim.r[i];
    if (r < 1.1) path.rect(x - r, y - r, r * 2, r * 2);
    else {
      path.moveTo(x + r, y);
      path.arc(x, y, r, 0, Math.PI * 2);
    }
  };
  for (let i = 0; i < sim.count; i += 1) {
    if (sim.y[i] < -4) continue;
    const heat = sim.heat[i];
    const base = 0.5 - 0.32 * sim.dim;
    add(plain, (base + (0.92 - base) * sim.lit[i]) * (1 - heat), i);
    // Two tones keep the loose dots lively; they even out once the timeline has landed.
    const loose = sim.away && sim.stream[i] ? sim.travel[i] : 1;
    add(picked, heat * (noise(i + 0.5) < 0.35 ? 1 - 0.42 * loose : 1), i);
  }
  const fill = (paths: (Path2D | undefined)[], paintColor: string) => {
    context.fillStyle = paintColor;
    paths.forEach((path, shade) => {
      if (!path) return;
      context.globalAlpha = shade / SHADES;
      context.fill(path);
    });
  };
  fill(plain, ink);
  fill(picked, color);

  // Light adds up where the stream is dense, so the thick of it glows on dark themes.
  if (isLight(ink)) {
    context.globalCompositeOperation = "lighter";
    context.fillStyle = color;
    for (let i = 0; i < sim.count; i += 1) {
      const glow = sim.travel[i] * sim.heat[i];
      if (glow < 0.05) continue;
      const r = sim.r[i] * 1.5;
      context.globalAlpha = glow * 0.4;
      context.fillRect(sim.x[i] - r, sim.y[i] - r, r * 2, r * 2);
    }
    context.globalCompositeOperation = "source-over";
  }

  if (sim.axis > 0.01) {
    const count = years.to - years.from + 1;
    const stride = labelStride(count, width, 44);
    const every = NICE_YEAR_STEPS.find((s) => s >= stride) ?? stride;
    context.fillStyle = ink;
    context.globalAlpha = sim.axis * 0.12;
    context.fillRect(0, timelineBase + 1, width, 1);
    context.globalAlpha = sim.axis * 0.6;
    context.font = `11px ${style.fontFamily}`;
    context.textAlign = "center";
    context.textBaseline = "top";
    for (let year = years.from; year <= years.to; year += 1) {
      if (year % every !== 0 && count > every) continue;
      const text = String(year);
      const half = context.measureText(text).width / 2;
      const x = ((year - years.from + 0.5) * width) / count;
      context.fillText(text, Math.min(width - half, Math.max(half, x)), timelineBase + 6);
    }
  }

  const { box } = sim;
  if (box.alpha > 0.01) {
    const left = Math.max(0.75, box.left);
    const right = Math.min(width - 0.75, box.right);
    const top = Math.max(0.75, box.top);
    const bottom = height - 0.75;
    context.globalAlpha = box.alpha * 0.04;
    context.fillStyle = ink;
    context.fillRect(left, top, right - left, bottom - top);
    const arm = Math.min(8, (right - left) / 2, (bottom - top) / 2);
    context.globalAlpha = box.alpha * 0.75;
    context.strokeStyle = ink;
    context.lineWidth = 1.5;
    context.beginPath();
    for (const [x, sx] of [
      [left, 1],
      [right, -1],
    ])
      for (const [y, sy] of [
        [top, 1],
        [bottom, -1],
      ]) {
        context.moveTo(x + arm * sx, y);
        context.lineTo(x, y);
        context.lineTo(x, y + arm * sy);
      }
    context.stroke();
    // A grip on each side shows that the edges move.
    const grip = Math.min(18, bottom - top - arm * 2 - 6);
    if (grip >= 6 && right - left > 10) {
      const middle = (top + bottom) / 2;
      context.lineWidth = 3;
      context.lineCap = "round";
      context.beginPath();
      for (const x of [Math.max(1.5, left), Math.min(width - 1.5, right)]) {
        context.moveTo(x, middle - grip / 2);
        context.lineTo(x, middle + grip / 2);
      }
      context.stroke();
      context.lineCap = "butt";
    }
  }
  context.globalAlpha = 1;
}
