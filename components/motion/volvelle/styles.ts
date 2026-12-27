export const styles = `
.volvelle {
  --v-ring: color-mix(in oklab, var(--foreground) 8%, var(--background));
  --v-text: var(--foreground);
  --v-muted: var(--muted-foreground);
  --v-scale: color-mix(in oklab, var(--foreground) 35%, var(--background));
  --v-active: var(--primary);
  --v-on-active: var(--primary-foreground);
  position: relative;
  width: min(100%, var(--v-size, 520px));
  aspect-ratio: 1;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.volvelle svg { display: block; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.volvelle text { font-family: inherit; }
.volvelle .v-piece { fill: var(--v-ring); }
.volvelle .v-hub { fill: var(--v-ring); stroke: var(--v-text); paint-order: stroke; }
.volvelle .v-ticks { fill: none; stroke: var(--v-scale); stroke-width: 1.25; stroke-linecap: round; }
.volvelle .v-letter { font-weight: 560; text-anchor: middle; }
.volvelle .v-ink { fill: var(--mark, var(--v-text)); }
.volvelle .v-line, .volvelle .v-cut { fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.volvelle .v-line { stroke: var(--mark, var(--v-text)); }
.volvelle .v-cut { stroke: var(--behind, var(--v-ring)); }
.volvelle .v-pill-icon { --mark: var(--v-active); }
.volvelle .v-value { font-weight: 620; letter-spacing: -0.035em; text-anchor: middle; fill: var(--v-active); }
.volvelle .v-note { font-weight: 480; text-anchor: middle; fill: var(--v-muted); }
.volvelle .v-ask { font-size: 21px; font-weight: 560; letter-spacing: -0.015em; text-anchor: middle; fill: var(--v-text); }
.volvelle .v-name { font-size: 16px; font-weight: 560; fill: var(--v-text); }
.volvelle .v-key { fill: none; stroke: color-mix(in oklab, var(--v-text) 20%, transparent); stroke-width: 1.2; }
.volvelle .v-key-text { font-size: 12px; font-weight: 560; text-anchor: middle; fill: var(--v-muted); }
.volvelle .v-button {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
  padding: 0; border: 0; border-radius: 999px; background: none; outline: none; cursor: pointer; touch-action: none;
}
.volvelle .v-button:focus-visible { outline: 2px solid currentColor; outline-offset: 4px; }
.volvelle[data-open] { touch-action: none; cursor: pointer; }
.volvelle[data-open] .v-button { pointer-events: none; }
.volvelle .v-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); outline: none; }
`;
