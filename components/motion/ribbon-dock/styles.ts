import { EASE_OUT_CSS } from "@/lib/ease";

export const styles = `
.beui-ribbon {
  container-type: inline-size;
  width: 100%;
  aspect-ratio: 100 / 35;
  color: var(--primary-foreground);
  --surface: var(--primary);
  --edge: var(--border);
  --ink: var(--primary);
  --pool: var(--primary-foreground);
  --core: var(--pool);
  --hint: var(--pool);
  --rim-light: color-mix(in srgb, var(--pool) 65%, var(--surface));
  --beam: var(--pool);
  --accent: color-mix(in srgb, var(--pool) 80%, var(--surface));
  --hover-edge: linear-gradient(125deg, var(--rim-light), transparent 60%, var(--accent));
  --slide: 245ms ${EASE_OUT_CSS};
  -webkit-tap-highlight-color: transparent;
}
.beui-ribbon[data-tone=surface] {
  color: var(--foreground);
  --surface: var(--background);
  --ink: var(--background);
  --pool: var(--foreground);
}
.beui-rd-underglow {
  fill: var(--hint);
  opacity: .055;
}
.beui-rd-root { stroke: var(--beam); stroke-width: 0; }
.beui-rd-root:nth-child(even) { stroke: var(--rim-light); }
@media (prefers-reduced-motion: no-preference) {
  .beui-ribbon[data-open=true] .beui-rd-root { animation: beui-ribbon-root 230ms ease-out both; }
}
@keyframes beui-ribbon-root {
  0%, 100% { stroke-width: 0; }
  32% { stroke-width: 3.8; }
}
.beui-rd-bloom {
  stroke-width: 0;
  transition: stroke-width 150ms ease-out;
}
.beui-ribbon[data-open=false] .beui-rd-bloom { transition-delay: 0ms !important; }
.beui-ribbon[data-open=true] .beui-rd-bloom {
  stroke-width: 4;
  transition-duration: 120ms;
  transition-timing-function: ${EASE_OUT_CSS};
}
@starting-style {
  .beui-ribbon[data-open=true] .beui-rd-bloom { stroke-width: 0; }
}
.beui-rd-shimmer {
  stroke: var(--rim-light);
}
.beui-rd-shimmer:nth-child(3n + 2) { stroke: var(--beam); }
.beui-rd-shimmer:nth-child(3n) { stroke: var(--accent); }
@media (prefers-reduced-motion: no-preference) {
  .beui-ribbon[data-open=true] .beui-rd-shimmer { animation: beui-ribbon-light ease-in-out infinite; }
}
@keyframes beui-ribbon-light {
  0%, 100% { opacity: .42; }
  34% { opacity: 1; }
  67% { opacity: .65; }
  81% { opacity: .85; }
}
.beui-rd-surface {
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}
.beui-rd-shell {
  filter: drop-shadow(0 6px 9px #0002);
}
.beui-rd-bar { height: 18cqw; pointer-events: auto; }
/* Bridge the gap while moving from a trigger to its filters. */
.beui-ribbon[data-open=true] { pointer-events: auto; }
.beui-ribbon button { cursor: pointer; touch-action: manipulation; }
.beui-ribbon button:focus-visible { outline: 2px solid currentColor; outline-offset: -3px; }
.beui-rd-bar button {
  left: 0;
  padding-left: 7.2cqw;
  transition: transform var(--slide);
}
.beui-rd-options button:focus-visible {
  outline-offset: 1px;
}
.beui-rd-options button[aria-pressed=true]:focus-visible { outline-color: var(--pool); }
.beui-rd-bar button:focus-visible { border-radius: 999px; }
.beui-rd-bar svg { width: 6.6cqw; flex: none; overflow: visible; pointer-events: none; }
.beui-rd-bar .beui-rd-name {
  margin-left: 2.5cqw;
  font-size: 4.1cqw;
  font-weight: 500;
  letter-spacing: -.02em;
  pointer-events: none;
  opacity: 0;
  transform: translateY(30%);
  transition: opacity 140ms ease, transform 220ms ease;
}
.beui-rd-bar [data-open=true] .beui-rd-name {
  opacity: 1;
  transform: none;
  transition: opacity 220ms ease 50ms, transform var(--slide) 40ms;
}
.beui-rd-bar svg { transition: transform var(--slide); }
.beui-ribbon[data-open=false] .beui-rd-bar svg { transform: translateX(2cqw); }
.beui-rd-bar svg * { transition: transform var(--slide), opacity 180ms ease; }
.beui-rd-bar .sheet, .beui-rd-bar .door { opacity: 0; }
.beui-rd-bar .cover { fill: var(--surface); transform-origin: 3px 23px; }
.beui-rd-bar [data-open=true] .cover { transform: skewX(-14deg); }
.beui-rd-bar [data-open=true] .sheet { opacity: .5; transform: translateY(-1px); }
.beui-rd-bar [data-open=true] .door { opacity: .7; }
.beui-rd-bar [data-open=true] .upper { transform: translateY(-2px); }
.beui-rd-bar [data-open=true] .lower { transform: translateY(2px); }
.beui-rd-bar [data-open=true] .portrait { transform: translateY(-1.4px); }
.beui-rd-bubble {
  width: 60%;
  height: 11cqw;
  padding: 1.2cqw;
}
.beui-rd-options {
  font-size: max(11px, 3.55cqw);
  font-weight: 500;
  letter-spacing: -.015em;
}
.beui-rd-word {
  display: grid;
  place-items: center;
  position: relative;
}
.beui-rd-line { grid-area: 1 / 1; }
.beui-rd-line > span {
  display: inline-block;
  opacity: 0;
  transform: translateX(.12em);
}
.beui-ribbon[data-open=true] .beui-rd-options .beui-rd-line > span {
  opacity: 1;
  transform: none;
  transition: transform 160ms ${EASE_OUT_CSS}, opacity 140ms ease;
}
@starting-style {
  .beui-ribbon[data-open=true] .beui-rd-options .beui-rd-line > span {
    opacity: 0;
    transform: translateX(.12em);
  }
}
.beui-rd-highlight {
  opacity: 0;
  transition: opacity 120ms ease-out;
}
.beui-ribbon[data-open=true] .beui-rd-options .beui-rd-highlight {
  opacity: 1;
  transition: opacity 150ms ease;
}
.beui-rd-selection { color: var(--ink); }
.beui-rd-lens {
  box-shadow: 0 2px 4px #10102817, 0 0 2cqw -.42cqw color-mix(in srgb, var(--hint) 38%, transparent);
}
.beui-rd-color { background: var(--pool); isolation: isolate; }
.beui-rd-light::before {
  content: '';
  position: absolute;
  width: 72%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--rim-light);
  transform: translate(-50%, -50%);
  filter: blur(min(10px, 2.65cqw));
}
.beui-rd-light:nth-child(2)::before { background: var(--beam); width: 70%; }
.beui-rd-light:nth-child(3)::before { background: var(--accent); width: 58%; }
.beui-rd-color::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background:
    linear-gradient(174deg, #ffffff21, transparent 32%),
    radial-gradient(ellipse 62% 74% at center, var(--core) 6%, transparent 88%);
  box-shadow: inset 0 1px 1px #ffffff52, inset 0 -1px 1px #0001;
}
.beui-rd-options button::before {
  content: '';
  position: absolute;
  inset: .25cqw .65cqw;
  border-radius: inherit;
  opacity: 0;
  background: var(--hover-edge);
  /* Keep the original surface visible under the entire label. */
  mask-image:
    linear-gradient(to right, #000, #0004 10%, transparent 19% 81%, #0004 90%, #000),
    linear-gradient(to bottom, #000, #0004 12%, transparent 27% 73%, #0004 88%, #000);
  transition: opacity 210ms ease;
}
@media (hover:hover) and (pointer:fine) {
  .beui-rd-options [aria-pressed=false]:hover::before { opacity: 1; }
}
.beui-ribbon[data-vertical=true] {
  width: 100cqw;
  aspect-ratio: 100 / 47;
  transform: rotate(90deg);
}
.beui-ribbon[data-vertical=true] .beui-rd-bar button { padding: 0; justify-content: center; }
.beui-ribbon[data-vertical=true] .beui-rd-bar svg { transform: rotate(-90deg); }
.beui-ribbon[data-vertical=true] .beui-rd-bar [data-open=true] svg { transform: translateX(-2.65cqw) rotate(-90deg); }
.beui-ribbon[data-vertical=true] .beui-rd-bar .beui-rd-name {
  position: absolute;
  margin: 0;
  font-size: max(11px, 3.6cqw);
  transform: translateX(5.5cqw) rotate(-90deg);
}
.beui-ribbon[data-vertical=true] .beui-rd-bar [data-open=true] .beui-rd-name {
  transform: translateX(3.8cqw) rotate(-90deg);
}
.beui-ribbon[data-vertical=true] .beui-rd-bubble {
  top: 2.5cqw;
  width: 34%;
  height: 20.5cqw;
  padding: 1.25cqw .5cqw;
  --lens-inset: 1.35cqw;
}
/* Keep the whole row interactive, including the space between highlights. */
.beui-ribbon[data-vertical=true] .beui-rd-options button::after {
  content: '';
  position: absolute;
  inset: -2.5cqw 0;
}
.beui-ribbon[data-vertical=true] .beui-rd-options button:first-child::after { left: -2.5cqw; }
.beui-ribbon[data-vertical=true] .beui-rd-options button:last-child::after { right: -2.5cqw; }
.beui-ribbon[data-vertical=true] .beui-rd-lens { box-shadow: none; }
.beui-ribbon[data-vertical=true] .beui-rd-color {
  inset-inline: var(--lens-inset);
  box-shadow: 0 1px 3px #10102812;
}
.beui-ribbon[data-vertical=true] .beui-rd-options button::before {
  inset: .25cqw 1.5cqw;
  mask-image:
    linear-gradient(to right, #000, #0004 15%, transparent 30% 70%, #0004 85%, #000),
    linear-gradient(to bottom, #000, #0004 10%, transparent 19% 81%, #0004 90%, #000);
}
.beui-ribbon[data-vertical=true] .beui-rd-word { transform: rotate(-90deg); white-space: nowrap; }
.beui-ribbon[data-vertical=true] .beui-rd-shell { filter: drop-shadow(6px 0 9px #0002); }
.beui-ribbon[data-vertical=true] .beui-rd-options { font-size: max(11px, 3.45cqw); }
@media (hover:hover) and (pointer:fine) {
  .beui-ribbon[data-vertical=true] .beui-rd-options [aria-pressed=false]:hover::before { opacity: .7; }
}
.beui-ribbon[data-vertical=true] .beui-rd-light::before { width: 100%; }
.beui-ribbon[data-vertical=true] .beui-rd-color::after {
  background: radial-gradient(ellipse 77% 62% at center, var(--core) 8%, transparent 89%);
}
@media (prefers-reduced-motion: reduce) {
  .beui-rd-shimmer { opacity: .8; }
  .beui-ribbon *, .beui-ribbon *::before, .beui-ribbon *::after { transition: none !important; }
}
`;
