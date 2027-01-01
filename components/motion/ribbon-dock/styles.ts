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
  /* Match the original label slide and pixel bloom to the bridge spring. */
  --ribbon-ease: cubic-bezier(0.23, 1, 0.32, 1);
  --slide: 300ms var(--ribbon-ease);
  font-family: "Neue Montreal", ui-sans-serif, system-ui, sans-serif;
  -webkit-tap-highlight-color: transparent;
}
.beui-ribbon[data-tone=surface] {
  color: var(--foreground);
  --surface: var(--background);
  --ink: var(--background);
  --pool: var(--foreground);
}
.beui-ribbon[data-filter="1"] { --beam: color-mix(in srgb, var(--pool) 75%, var(--surface)); --rim-light: var(--pool); }
.beui-ribbon[data-filter="2"] { --accent: var(--pool); --beam: color-mix(in srgb, var(--pool) 65%, var(--surface)); }
.beui-ribbon[data-tone=black] {
  color: #fafafa;
  --surface: #202022;
  --edge: #141416;
  --ink: #12142b;
  --pool: #e4ebff;
  --core: #ffffffed;
  --hover-edge: linear-gradient(125deg, #9adfdc66, #9db7ee36 40%, #b9abff54 72%, #c1e3ff70);
}
.beui-ribbon[data-tone=white] {
  color: #222224;
  --surface: #fff;
  --edge: #dedee2;
  --ink: #fff;
  --pool: #171831;
  --core: #0a102de8;
  --hover-edge: linear-gradient(125deg, #228f9e51, #638cd32e 40%, #8272d446 72%, #3675bc54);
}

/* The lens and its dithered bridge share a palette. */
.beui-ribbon:is([data-tone=black],[data-tone=white])[data-filter="0"] {
  --rim-light: #86a7ff;
  --beam: #72f2df;
  --accent: #9bdfff;
  --hint: #36c8dc;
}
.beui-ribbon:is([data-tone=black],[data-tone=white])[data-filter="1"] {
  --rim-light: #b4a2ff;
  --beam: #94d5ff;
  --accent: #f2b7ff;
  --hint: #ab87ff;
}
.beui-ribbon:is([data-tone=black],[data-tone=white])[data-filter="2"] {
  --rim-light: #ffabbe;
  --beam: #ffc885;
  --accent: #dca6ff;
  --hint: #ff868e;
}
.beui-ribbon[data-tone=white][data-filter="0"] {
  --rim-light: #374dd5;
  --beam: #008f99;
  --accent: #217ef4;
}
.beui-ribbon[data-tone=white][data-filter="1"] {
  --rim-light: #7139d3;
  --beam: #295fef;
  --accent: #d053ba;
}
.beui-ribbon[data-tone=white][data-filter="2"] {
  --rim-light: #c02965;
  --beam: #db5064;
  --accent: #873abe;
}
.beui-rd-underglow {
  fill: var(--hint);
  opacity: .055;
  transition: fill 460ms ease;
}
.beui-rd-root { stroke: var(--beam); stroke-width: 0; }
.beui-rd-root:nth-child(even) { stroke: var(--rim-light); }
@media (prefers-reduced-motion: no-preference) {
  .beui-ribbon[data-open=true] .beui-rd-root { animation: beui-ribbon-root 360ms ease-out both; }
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
  transition-duration: 185ms;
  transition-timing-function: var(--ribbon-ease);
}
@starting-style {
  .beui-ribbon[data-open=true] .beui-rd-bloom { stroke-width: 0; }
}
.beui-rd-shimmer {
  stroke: var(--rim-light);
  transition: stroke 460ms ease;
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
  filter: drop-shadow(0 1px 1px #18193211) drop-shadow(0 4px 5px #1819320e) drop-shadow(0 12px 16px #1819320c);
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
  filter: blur(4px);
  transition: opacity 140ms ease, transform 220ms ease, filter 175ms ease;
}
.beui-rd-bar [data-open=true] .beui-rd-name {
  opacity: 1;
  transform: none;
  filter: none;
  transition: opacity 220ms ease 50ms, transform var(--slide) 40ms, filter var(--slide) 40ms;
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

.beui-rd-paint { padding: inherit; }
.beui-rd-options {
  font-size: 3.55cqw;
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
  filter: blur(2px);
  transform: translateX(.12em);
}
.beui-rd-options[data-ready=true] .beui-rd-line > span {
  opacity: 1;
  filter: none;
  transform: none;
  transition: transform 280ms var(--ribbon-ease), filter 230ms ease-out, opacity 210ms ease;
}
@starting-style {
  .beui-rd-options[data-ready=true] .beui-rd-line > span {
    opacity: 0;
    filter: blur(2px);
    transform: translateX(.12em);
  }
}
.beui-rd-highlight {
  opacity: 0;
  transition: opacity 120ms ease-out;
}
.beui-rd-options[data-ready=true] .beui-rd-highlight {
  opacity: 1;
  transition: opacity 290ms ease;
}
.beui-rd-selection { color: var(--ink); }
.beui-rd-lens {
  box-shadow: 0 2px 4px #10102817, 0 0 2cqw -.42cqw color-mix(in srgb, var(--hint) 38%, transparent);
  transition: box-shadow 420ms ease;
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
  filter: blur(2.65cqw);
  transition: background-color 460ms ease;
}
.beui-rd-light:nth-child(2)::before { background: var(--beam); width: 70%; transition-duration: 560ms; }
.beui-rd-light:nth-child(3)::before { background: var(--accent); width: 58%; transition-duration: 620ms; }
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
  font-size: 3.6cqw;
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
.beui-ribbon[data-vertical=true] .beui-rd-shell { filter: drop-shadow(1px 0 1px #18193211) drop-shadow(5px 0 6px #18193210) drop-shadow(12px 0 16px #1819320a); }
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
