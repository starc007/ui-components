import { EASE_OUT_CSS } from "@/lib/ease";

export const styles = `
.beui-ribbon {
  container-type: inline-size;
  width: 100%;
  aspect-ratio: 100 / 35;
  color: var(--primary-foreground);
  --surface: var(--primary);
  --edge: var(--border);
  /* Positions are measured from the left, so the layout keeps one direction. Labels set their own. */
  direction: ltr;
  --ribbon-ease: ${EASE_OUT_CSS};
  /* Follows the foot spring, so labels ride along with the neck. */
  --slide: 300ms cubic-bezier(0.3, 0.55, 0.3, 1);
  /* Labels surface from the side the bar is on. */
  --word-from: translateY(55%) scale(.92);
  font-family: "Neue Montreal", ui-sans-serif, system-ui, sans-serif;
  -webkit-tap-highlight-color: transparent;
}
.beui-ribbon[data-tone=surface] {
  color: var(--foreground);
  --surface: var(--background);
}
.beui-rd-surface {
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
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
.beui-rd-bar button:focus-visible { border-radius: 999px; }
.beui-rd-icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 6.6cqw;
  height: 6.6cqw;
  font-size: 5.6cqw;
  line-height: 1;
  pointer-events: none;
  transition: transform var(--slide), scale 160ms var(--ribbon-ease);
}
.beui-rd-icon > :is(svg, img) { width: 100%; height: 100%; object-fit: contain; overflow: visible; }
.beui-rd-bar button:active .beui-rd-icon { scale: .88; }
.beui-rd-bar .beui-rd-name {
  max-width: 17cqw;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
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
.beui-ribbon[data-open=false] .beui-rd-icon { transform: translateX(2cqw); }
.beui-rd-bubble {
  width: 60%;
  height: 11cqw;
  padding: 1.2cqw;
}

.beui-rd-paint { padding: inherit; }
.beui-rd-options {
  font-size: 3.8cqw;
  font-weight: 500;
  letter-spacing: -.015em;
}
.beui-rd-word {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  padding-inline: 1cqw;
  place-items: center;
  position: relative;
}
.beui-rd-line { grid-area: 1 / 1; max-width: 100%; }
.beui-rd-line > span {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  opacity: 0;
  filter: blur(4px);
  transform: var(--word-from);
  transition: opacity 90ms ease-out, filter 90ms ease-out, transform 160ms ease-out;
}
/* Leave together when the row drains. */
.beui-rd-options[data-ready=false] .beui-rd-line > span { transition-delay: 0ms !important; }
.beui-rd-options[data-ready=true] .beui-rd-line > span {
  opacity: 1;
  filter: none;
  transform: none;
  transition: transform 420ms var(--ribbon-ease), filter 260ms ease-out, opacity 200ms ease-out;
}
@starting-style {
  .beui-rd-options[data-ready=true] .beui-rd-line > span {
    opacity: 0;
    filter: blur(4px);
    transform: var(--word-from);
  }
}
.beui-rd-options button::before {
  content: '';
  position: absolute;
  inset: 0 .4cqw;
  border-radius: inherit;
  opacity: 0;
  background: currentColor;
  transition: opacity 160ms ease-out;
}
@media (hover:hover) and (pointer:fine) {
  .beui-rd-options button[aria-pressed=false]:hover::before { opacity: .08; }
}
.beui-rd-icon {position:relative}
.beui-rd-fill {position:absolute;inset:0;opacity:0;transform:scale(.88);transition:opacity 175ms ease,transform 260ms var(--ribbon-ease)}
[data-open=true]>.beui-rd-icon .beui-rd-fill {opacity:1;transform:none}
.beui-rd-word {opacity:.69;transition:opacity 310ms ease,scale 440ms cubic-bezier(.22,.7,.22,1),font-weight 340ms ease}
.beui-rd-word[data-selected=true] {opacity:1;scale:1.09;font-weight:700}
.beui-rd-indicator {position:absolute;inset:0 auto 0 0;width:33.333333%;pointer-events:none}
.beui-rd-grain {position:absolute;left:50%;top:calc(50% + 3.6cqw);translate:-50% -50%;display:flex;align-items:center;gap:.52cqw}
.beui-ribbon[data-vertical=true] .beui-rd-grain {left:calc(50% + 3.55cqw);top:50%;rotate:-90deg}
.beui-rd-grain i {border-radius:50%;background:currentColor}
@media(prefers-reduced-motion:no-preference){
  .beui-ribbon[data-open=true] .beui-rd-grain i {animation:beui-rd-glint 2.85s ease-in-out infinite}
}
@keyframes beui-rd-glint {0%,100%{opacity:.52}36%{opacity:1}76%{opacity:.52}}
.beui-ribbon[data-vertical=true] {
  width: 100cqw;
  aspect-ratio: 100 / 47;
  transform: rotate(90deg);
  --word-from: translateX(-.7em) scale(.92);
}
.beui-ribbon[data-vertical=true] .beui-rd-bar button { padding: 0; justify-content: center; }
.beui-ribbon[data-vertical=true] .beui-rd-icon { transform: rotate(-90deg); }
.beui-ribbon[data-vertical=true] .beui-rd-bar [data-open=true] .beui-rd-icon { transform: translateX(-2.65cqw) rotate(-90deg); }
.beui-ribbon[data-vertical=true] .beui-rd-bar .beui-rd-name {
  position: absolute;
  margin: 0;
  max-width: 16cqw;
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
}
.beui-ribbon[data-vertical=true] .beui-rd-options button::before { inset: 0 1.5cqw; }
/* Keep the whole row interactive, including the space between highlights. */
.beui-ribbon[data-vertical=true] .beui-rd-options button::after {
  content: '';
  position: absolute;
  inset: -2.5cqw 0;
}
.beui-ribbon[data-vertical=true] .beui-rd-options button:first-child::after { left: -2.5cqw; }
.beui-ribbon[data-vertical=true] .beui-rd-options button:last-child::after { right: -2.5cqw; }
.beui-ribbon[data-vertical=true] .beui-rd-word {
  /* The label runs across the row, so it gets the row's depth rather than its slot. */
  width: 18cqw;
  justify-self: center;
  padding: 0;
  transform: rotate(-90deg);
}
.beui-ribbon[data-vertical=true] .beui-rd-options { font-size: max(11px, 3.7cqw); }
@media (prefers-reduced-motion: reduce) {
  .beui-ribbon *, .beui-ribbon *::before, .beui-ribbon *::after {
    transition-property: opacity !important;
    transition-delay: 0ms !important;
  }
  .beui-rd-line > span { filter: none; transform: none; }
  .beui-rd-bar button:active .beui-rd-icon { scale: none; }
}
`;
