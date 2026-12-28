import { useId } from "react";
import { ARC, BAR, COLLAR, CONE, CORNER, DROP, HEIGHT, PLUS, ROUND } from "./geometry";
import { round as n } from "./math";

// All paths share the center of the plus button. The two concave shoulders
// are tangent to both the circular crown and the horizontal edge of the tray.
function tray(radius: number) {
  const shoulder = COLLAR;
  const dy = shoulder + DROP;
  const dx = Math.sqrt((radius + shoulder) ** 2 - dy ** 2);
  const x = n((dx * radius) / (radius + shoulder)),
    y = n((-dy * radius) / (radius + shoulder));
  const w = BAR.w / 2,
    h = BAR.h - DROP;
  const corner = `A${ROUND} ${ROUND} 0 0 1`;
  return `M${-w + ROUND} -${DROP}H${-n(dx)}A${shoulder} ${shoulder} 0 0 0 ${-x} ${y}A${radius} ${radius} 0 0 1 ${x} ${y}A${shoulder} ${shoulder} 0 0 0 ${n(dx)} ${-DROP}H${w - ROUND}${corner} ${w} ${ROUND - DROP}V${h - ROUND}${corner} ${w - ROUND} ${h}H${-w + ROUND}${corner} ${-w} ${h - ROUND}V${ROUND - DROP}${corner} ${-w + ROUND} ${-DROP}Z`;
}
const closedTray = tray(COLLAR);
const expanded = tray(ARC);

// The leading corner rolls around the pivot as each sheet clears the button.
function sweep(turn: number, r: number) {
  if (turn <= 0) return "";
  const angle = Math.min(Math.PI, turn);
  const corner = Math.min(CORNER, (r * angle) / 3);
  const a = angle - Math.asin(corner / (r - corner));
  const edge = Math.sqrt(r * (r - 2 * corner));
  const point = (radius: number, t: number) => `${n(-radius * Math.cos(t))} ${n(-radius * Math.sin(t))}`;
  return `M0 0H${-r}A${r} ${r} 0 0 1 ${point(r, a)}A${corner} ${corner} 0 0 1 ${point(edge, angle)}Z`;
}

export function Surface() {
  const id = useId();
  const url = (key: string) => `url(#${id}-${key})`;
  return (
    <svg className="arc-body" aria-hidden="true" viewBox={`${-BAR.w / 2} ${-ARC} ${BAR.w} ${HEIGHT}`}>
      <defs>
        <linearGradient
          id={`${id}-tray`}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1={-ARC}
          x2="0"
          y2={BAR.h - DROP}
        >
          <stop stopColor="var(--arc-rim)" />
          <stop offset=".125" stopColor="var(--arc-base)" />
          <stop offset="1" stopColor="var(--arc-base)" />
        </linearGradient>
        <linearGradient id={`${id}-sheet`} x1="0" y1="0" x2="1" y2="0.4">
          <stop stopColor="var(--arc-base)" />
          <stop offset=".8" stopColor="var(--primary)" />
          <stop offset="1" stopColor="var(--arc-glint)" />
        </linearGradient>
        <radialGradient id={`${id}-ice`} data-ice="" cx=".5" cy=".96" r="1.05">
          <stop stopColor="var(--primary)" />
          <stop offset=".55" stopColor="var(--arc-ice)" />
          <stop offset=".93" stopColor="var(--arc-glass)" />
          <stop offset="1" stopColor="var(--arc-glint)" />
        </radialGradient>
        <linearGradient id={`${id}-lip`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="var(--arc-glint)" />
          <stop offset="1" stopColor="var(--primary)" stopOpacity=".35" />
        </linearGradient>
        <radialGradient id={`${id}-wave`}>
          <stop offset=".65" stopColor="var(--primary)" stopOpacity="0" />
          <stop offset=".94" stopColor="var(--primary)" stopOpacity=".65" />
          <stop offset=".97" stopColor="var(--arc-glint)" />
          <stop offset="1" stopColor="var(--arc-glint)" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-reveal`}>
          <path data-sweep="" />
        </clipPath>
        <clipPath id={`${id}-top`}>
          <rect x={-BAR.w / 2} y={-ARC} width={BAR.w} height={ARC - DROP} />
        </clipPath>
        <clipPath id={`${id}-outline`}>
          <path d={expanded} />
        </clipPath>
      </defs>
      <g clipPath={url("top")} stroke="var(--arc-glint)" strokeWidth=".8">
        <path data-sheet="" fill={url("sheet")} opacity=".53" />
        <path data-sheet="" fill={url("sheet")} />
      </g>
      <path d={closedTray} fill="var(--arc-base)" stroke="var(--arc-rim)" strokeWidth="1" />
      <g clipPath={url("reveal")}>
        <path d={expanded} fill={url("tray")} stroke="var(--arc-rim)" strokeWidth="1" />
      </g>
      <g clipPath={url("outline")}>
        <circle data-wave="" fill={url("wave")} opacity="0" />
        <g clipPath={url("top")}>
          <path
            data-cone=""
            opacity="0"
            d={`M0 -7L-26 -52Q-36 -71 -13 -74A${CONE} ${CONE} 0 0 1 13 -74Q36 -71 26 -52Z`}
            fill={url("ice")}
            stroke={url("lip")}
            strokeWidth="1.3"
          />
        </g>
      </g>
    </svg>
  );
}

export function surface(root: HTMLElement) {
  const sheets = root.querySelectorAll<SVGPathElement>("[data-sheet]");
  const reveal = root.querySelector("[data-sweep]");
  const cone = root.querySelector<SVGPathElement>("[data-cone]");
  const wave = root.querySelector("[data-wave]");
  const ice = root.querySelector("[data-ice]");
  return ({
    turn,
    out,
    angle,
    amount,
    press,
    lit,
    power,
  }: {
    turn: number[];
    out: number[];
    angle: number;
    amount: number;
    press: number;
    lit: number;
    power: number;
  }) => {
    sheets.forEach((path, i) => {
      path.setAttribute("d", sweep(turn[i], out[i]));
    });
    // The reveal reaches past the shoulders so the open bar has one continuous edge.
    reveal?.setAttribute("d", sweep(turn[2], out[2] * 1.6));
    const scale = (PLUS - 8 + (CONE - PLUS + 8) * amount) / CONE;
    cone?.setAttribute("transform", `rotate(${n(90 - (angle * 180) / Math.PI)}) scale(${n(scale)})`);
    cone?.setAttribute("opacity", String(n(amount)));
    ice?.setAttribute("r", String(n(1.05 + press * 0.6)));
    wave?.setAttribute("r", String(n(lit)));
    wave?.setAttribute("opacity", String(n(power * 0.4)));
  };
}
