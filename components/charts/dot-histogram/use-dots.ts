"use client";

import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef } from "react";
import type { DotHistogramModel, DotLayout } from "./model";
import { paint } from "./paint";
import {
  type BrushBox,
  createSimulation,
  type DotSimulation,
  finish,
  pour,
  rain,
  type Scene,
  settle,
  step,
} from "./simulation";

interface DotsOptions {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  plotRef: RefObject<HTMLElement | null>;
  model: DotHistogramModel;
  width: number;
  height: number;
  /** The pile. */
  home: DotLayout | null;
  /** The timeline. */
  timeline: DotLayout | null;
  released: boolean;
  selection: { mask: Uint8Array; rank: Float32Array };
  hasRange: boolean;
  hover: number | null;
  box: BrushBox | null;
  color: string;
  timelineBase: number;
  reduce: boolean;
  /** Runs after every painted frame, to move DOM labels along with the canvas. */
  onFrame: (sim: DotSimulation) => void;
}

/** Runs the dots outside React: a render only sets targets, and the loop sleeps once they rest. */
export function useDots(options: DotsOptions) {
  const { plotRef, model, width, height, home, timeline, released, reduce } = options;
  const latest = useRef(options);
  const sim = useRef<DotSimulation | null>(null);
  const scene = useRef<Scene | null>(null);
  const frame = useRef(0);
  const last = useRef(0);
  const visible = useRef(false);
  const placed = useRef({ model, width: 0, height: 0, released: false });

  const render = useCallback(() => {
    const { canvasRef: canvas, model: current, ...rest } = latest.current;
    if (!canvas.current || !sim.current?.started) return;
    paint(canvas.current, sim.current, { ...rest, years: current.years });
    rest.onFrame(sim.current);
  }, []);

  const wake = useCallback(() => {
    if (!sim.current?.started || !scene.current) return;
    if (latest.current.reduce) {
      finish(sim.current, scene.current);
      render();
      return;
    }
    if (frame.current) return;
    last.current = 0;
    const tick = (now: number) => {
      if (!sim.current || !scene.current) return;
      // A dropped frame slows the motion down a little rather than skipping ahead.
      const dt = last.current ? Math.min((now - last.current) / 1000, 1 / 30) : 1 / 60;
      last.current = now;
      const active = step(sim.current, scene.current, dt);
      if (!active) finish(sim.current, scene.current);
      render();
      frame.current = active ? requestAnimationFrame(tick) : 0;
    };
    frame.current = requestAnimationFrame(tick);
  }, [render]);

  const start = useCallback(() => {
    const { home: pile, height: plotHeight, reduce: still, selection } = latest.current;
    if (!sim.current || sim.current.started || !visible.current || !pile) return;
    sim.current.started = true;
    if (still) settle(sim.current, pile);
    else rain(sim.current, pile, plotHeight);
    // Released before the pile first came into view: go on to the timeline.
    if (latest.current.released && latest.current.timeline)
      pour(sim.current, latest.current.timeline, true, selection.mask, selection.rank);
    wake();
  }, [wake]);

  useLayoutEffect(() => {
    latest.current = options;
    if (!home || !width) return;
    const { selection, hasRange, hover, box } = options;
    const before = placed.current;
    const fresh = !sim.current || before.model !== model;
    if (fresh) sim.current = createSimulation(model.points.length);
    const dots = sim.current;
    if (!dots) return;
    scene.current = {
      mask: selection.mask,
      bins:
        fresh || !scene.current
          ? Uint16Array.from(model.points, (point) => point.bin)
          : scene.current.bins,
      hover: hover ?? -1,
      hasRange,
      box,
      height,
    };
    placed.current = { model, width, height, released };
    if (!dots.started) {
      start();
      return;
    }
    const layout = released && timeline ? timeline : home;
    if (before.width !== width || before.height !== height) {
      dots.away = released;
      dots.target = layout;
      finish(dots, scene.current);
      render();
    } else if (before.released !== released)
      pour(dots, layout, released, selection.mask, selection.rank);
    wake();
  });

  const hasPoints = model.points.length > 0;
  useEffect(() => {
    const node = plotRef.current;
    if (!hasPoints || !node) return;
    if (reduce || typeof IntersectionObserver === "undefined") {
      visible.current = true;
      start();
      wake();
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        visible.current = true;
        start();
      },
      { threshold: 0.2 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [plotRef, hasPoints, reduce, start, wake]);

  // A parent that finishes scaling changes how many pixels the canvas needs.
  useEffect(() => {
    const onEnd = (event: TransitionEvent) => {
      const canvas = latest.current.canvasRef.current;
      if (event.propertyName !== "transform" && event.propertyName !== "scale") return;
      if (canvas && event.target instanceof Node && event.target.contains(canvas)) render();
    };
    document.addEventListener("transitionend", onEnd);
    return () => document.removeEventListener("transitionend", onEnd);
  }, [render]);

  // Theme switches change the ink without a render.
  useEffect(() => {
    const observer = new MutationObserver(render);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style", "data-theme"],
    });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [render]);
}
