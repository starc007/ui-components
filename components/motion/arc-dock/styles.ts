import { EASE_OUT_CSS } from "@/lib/ease";
import { ARC, BAR, CORNER, DROP, GAP, HEIGHT, PAD, PLUS, TILE } from "./geometry";
export const styles = `
@layer components {
.arc {
  container-type:inline-size; pointer-events:none; position: relative;
  overflow: clip; overflow-clip-margin: 10px;
  --arc-ink: var(--muted-foreground);
  --arc-ink-on: var(--foreground);
  --arc-lit: var(--primary);
  --arc-paper: var(--background);
  --arc-focus: var(--foreground);
  --arc-base: color-mix(in oklab, var(--primary) 9%, var(--background));
  --arc-rim: color-mix(in oklab, var(--primary) 21%, var(--background));
  --arc-glint: color-mix(in oklab, var(--background) 88%, white);
  --arc-glass: color-mix(in oklab, var(--primary) 6%, var(--arc-glint));
  --arc-ice: color-mix(in oklab, var(--primary) 40%, var(--background));
  --arc-shadow: color-mix(in oklab, var(--primary) 18%, transparent);
  --arc-glow: radial-gradient(64% 100% at 50% 100%, color-mix(in oklab,var(--primary) 75%,transparent),var(--arc-shadow) 65%,transparent);
  --arc-sunk: inset 0 5px 9px -1px var(--arc-shadow), inset 0 0 0 .5px var(--arc-rim);
  --arc-dent: radial-gradient(closest-side,var(--arc-shadow), transparent);
  --arc-tile: linear-gradient(var(--arc-glint),var(--background) 35%,var(--arc-base));
  --arc-tile-edge: inset 0 0 5px 2px var(--arc-glint);
  --arc-drop: 0 5px 8px -2px var(--arc-shadow), 0 1px 2px var(--arc-shadow);
  --arc-plus-drop: 0 6px 10px -2px var(--arc-shadow), 0 1px 2px var(--arc-shadow);
  min-width: 0; width: 100%; max-width: ${BAR.w}px; aspect-ratio: ${BAR.w}/${HEIGHT};
  display:grid;grid-template-columns:100%;align-items:end;justify-items:center;
  user-select:none;-webkit-tap-highlight-color:transparent;
}
.dark .arc {
  --arc-glass: color-mix(in oklab,var(--primary) 23%,var(--card));
  --arc-ice: color-mix(in oklab,var(--primary) 67%,var(--card));
  --arc-base: color-mix(in oklab,var(--primary) 5%,var(--card));
  --arc-rim: color-mix(in oklab,var(--primary) 16%,var(--card));
  --arc-glint: color-mix(in oklab,var(--foreground) 22%,var(--card));
  --arc-shadow: rgb(0 0 0 / .48);
  --arc-tile: linear-gradient(var(--arc-rim),var(--arc-base) 70%);
  --arc-tile-edge: inset 0 1px 0 var(--arc-glint), inset 0 0 5px 1px var(--border);
}
.arc button, .arc .arc-tile { text-decoration:none; padding: 0; border: 0; background: none; color: inherit; cursor: pointer; outline: none; touch-action: manipulation; }
.arc svg { display: block; overflow: visible; }

.arc-dock {
  pointer-events:auto; position: relative; box-sizing: border-box; flex: none;
  width: ${BAR.w}px; height: ${BAR.h}px; padding: ${PAD}px;
  display: flex; justify-content: space-between;
  transform-origin:center bottom;
  /* atan2 gives the same ratio in browsers without length division. */
  transform:scale(min(1,tan(atan2(100cqi,${BAR.w}px))));
  transform:scale(min(1,calc(100cqi / ${BAR.w}px)));
}
.arc-body {position:absolute;left:0;bottom:0;width:100%;height:${HEIGHT}px;pointer-events:none;filter:drop-shadow(0 3px 3px var(--arc-shadow));}
.arc-side { display: flex; gap: ${GAP}px; }

.arc .arc-tile {
  position: relative; display: grid; place-items: center;
  width: ${TILE}px; height: ${TILE}px; border-radius: ${CORNER}px;
  color: var(--arc-ink); background: var(--arc-tile); isolation: isolate;
  transition: color 150ms ${EASE_OUT_CSS};
}
/* On its own, so that it can close up under a finger. */
.arc-drop { position: absolute; inset: 0; z-index: -1; border-radius: inherit; box-shadow: var(--arc-drop); }
/* Pressed, it lies level with the tray, whose edge now shades it from above. */
.arc-sunk { position: absolute; inset: 0; border-radius: inherit; box-shadow: var(--arc-sunk); opacity: 0; }
/* Where the finger is, it gives way most. */
.arc-dent { position: absolute; left: 50%; top: 50%; width: 76px; height: 76px; margin: -38px; border-radius: 50%; background: var(--arc-dent); opacity: 0; }
/* Light from below, kept inside the tile. Its edge is laid over the light. */
.arc-light { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; }
.arc-light i { position: absolute; inset: 0 -30%; background: var(--arc-glow); transform: translateY(100%); }
.arc-light::after { content: ''; position: absolute; inset: 0; border-radius: inherit; box-shadow: var(--arc-tile-edge); }
.arc-tile svg { position: relative; width: 30px; height: 30px; }
.arc-tools [data-rider] svg { width: 26px; height: 26px; }

.arc .arc-plus {
  position: absolute; z-index: 2; left: calc(50% - ${PLUS}px); top: ${DROP - PLUS}px; overflow: hidden;
  display: grid; place-items: center;
  width: ${2 * PLUS}px; height: ${2 * PLUS}px; border-radius: 50%; color: var(--primary-foreground);
  background: linear-gradient(color-mix(in oklab, var(--primary), white 23%),var(--primary) 88%);
  box-shadow: inset 0 0 5px 2px rgb(255 255 255 / .26), var(--arc-plus-drop);
}
.arc .arc-plus::before { content: ''; position: absolute; inset: 0; background: linear-gradient(transparent, rgb(255 255 255 / .22) 45%, rgb(255 255 255 / .6)); transform: translateY(100%); transition: transform 240ms ${EASE_OUT_CSS}; }
.arc .arc-plus:active::before { transform: none; transition-duration: 160ms; }
.arc-plus svg { position: relative; width: 28px; height: 28px; }

.arc .arc-tile:focus-visible, .arc .arc-plus:focus-visible { outline: 2px solid var(--arc-focus); outline-offset: 2px; }

/* Cut off along the bar's top edge, where the sheet goes under. */
.arc-tools { pointer-events:none; padding:0; margin:0; border:0; min-width:0; position: absolute; left: calc(50% - ${ARC}px); top: -${ARC - DROP}px; width: ${2 * ARC}px; height: ${ARC - DROP}px; overflow: hidden; }
.arc-tools[aria-hidden="false"] .arc-tool {pointer-events:auto}
.arc-tools[aria-hidden="true"] [data-rider] {opacity:0; scale:.92; transition-duration:90ms}
.arc .arc-custom {position:relative;display:grid;place-items:center}
.arc .arc-tile[aria-current] {color:var(--arc-ink-on)}
.arc .arc-tool:focus-visible + [data-rider] {transition:none}
.arc .arc-tool { position: absolute; left: 0; top: 0; width: ${2 * ARC}px; height: ${ARC}px; }
@media (hover: hover) and (pointer: fine) {
  .arc .arc-tile:hover { color: var(--arc-ink-on); }
}
.arc-tools [data-rider] { display:grid;place-items:center;width:26px;height:26px;transition:opacity 140ms ${EASE_OUT_CSS}, scale 140ms ${EASE_OUT_CSS};
  position: absolute; left: ${ARC - 13}px; top: ${ARC - 13}px; pointer-events: none; color: var(--arc-ink); }
.arc-tool:focus-visible + [data-rider] { outline: 2px solid var(--arc-focus); outline-offset: 3px; border-radius: 50%; }

@media (prefers-reduced-motion: reduce) {
 .arc .arc-plus::before {display:none}
 .arc .arc-tile, .arc .arc-tools [data-rider] {transition:none}
}
}
`;
