import { round as n } from "./math";
export const TILE = 60;
export const PAD = 10; // round every raised thing: tiles, button, cone
export const GAP = 6; // between two raised things
export const CORNER = 20; // a raised thing's corner
export const ROUND = CORNER + PAD; // the bar's own corners
export const PLUS = TILE / 2; // the button's radius: as wide as a tile
export const COLLAR = PLUS + PAD; // the bar rises round the button by the same margin
export const DROP = PAD / 2; // C is this far under the bar's top edge
export const BAR = { w: 4 * TILE + 2 * GAP + 2 * COLLAR + 2 * PAD, h: TILE + 2 * PAD }; // 352 by 80
export const ARC = BAR.h + DROP; // so the arc stands exactly as high above the bar as the bar is tall
export const HEIGHT = BAR.h + ARC - DROP;
export const CONE = ARC - PAD;
export const THIRD = Math.PI / 3;
/** A tool sits at the middle of its cone's weight, not half way along it. */
export const ORBIT =
  ((2 / 3) * (CONE ** 3 - PLUS ** 3) * Math.sin(THIRD / 2)) / ((CONE ** 2 - PLUS ** 2) * (THIRD / 2));
/** The sheets turn this far past level, so the last degrees are not a crawl. */
export const PAST = 0.3;
/** How far through its turn a sheet meets the bar on the far side. */
export const EDGE = Math.PI / (Math.PI + PAST);
export const TABS = [
  { id: "discover" },
  { id: "layers" },
  { id: "messages" },
  { id: "studio" },
] as const;
/** From left to right; `at` is the middle of its third, anticlockwise from the right. */
export const TOOLS = [
  { id: "draft", at: 2.5 * THIRD },
  { id: "capture", at: 1.5 * THIRD },
  { id: "voice", at: 0.5 * THIRD },
] as const;

const spot = (r: number, a: number) => `${n(ARC + r * Math.cos(a))} ${n(ARC - r * Math.sin(a))}`;
/** A tool answers anywhere in its third, not only on its icon. */
export const third = (at: number) =>
  `path("M${spot(0, 0)}L${spot(ARC, at + THIRD / 2)}A${ARC} ${ARC} 0 0 1 ${spot(ARC, at - THIRD / 2)}Z")`;
