"use client";

import { useEffect, useRef, useState } from "react";
import { ClapButton } from "@/components/motion/clap-button";
import { useAutoplay } from "./autoplay";

const MAX = 12;
// Claps per autoplay step and the gap between them, in ms, so the streak
// bubble counts up within one step.
const BURST = 3;
const GAP = 140;

export function ClapButtonPreview() {
  const button = useRef<HTMLButtonElement>(null);
  const timers = useRef<number[]>([]);
  const [claps, setClaps] = useState(0);
  const [count, setCount] = useState(128);
  const clapsRef = useRef(claps);
  useEffect(() => {
    clapsRef.current = claps;
  });
  useEffect(
    () => () => {
      for (const id of timers.current) window.clearTimeout(id);
    },
    [],
  );

  const stage = useAutoplay(() => {
    if (clapsRef.current >= MAX) {
      // One press at the cap shows the shake, then the demo starts over.
      button.current?.click();
      timers.current.push(
        window.setTimeout(() => {
          setCount((value) => value - clapsRef.current);
          setClaps(0);
        }, 1200),
      );
      return;
    }
    for (let index = 0; index < BURST; index++) {
      timers.current.push(window.setTimeout(() => button.current?.click(), index * GAP));
    }
  }, 2000);

  return (
    <div {...stage} className="pt-10">
      <ClapButton
        ref={button}
        sound
        maxClaps={MAX}
        count={count}
        onCountChange={setCount}
        claps={claps}
        onClapsChange={setClaps}
      />
    </div>
  );
}
