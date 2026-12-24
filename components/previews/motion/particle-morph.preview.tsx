"use client";

import { useState } from "react";
import { ParticleMorph, type ParticleShape } from "@/components/motion/particle-morph";
import { Tabs, TabsList, TabsTrigger } from "@/components/motion/tabs";

const SHAPES: { value: string; label: string; shape: ParticleShape }[] = [
  { value: "word", label: "Word", shape: "hello" },
  {
    value: "heart",
    label: "Heart",
    shape: {
      label: "Heart",
      path: "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z",
    },
  },
  {
    value: "bolt",
    label: "Bolt",
    shape: {
      label: "Bolt",
      path: "M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z",
    },
  },
  { value: "check", label: "Check", shape: { label: "Check", path: "M20 6 9 17l-5-5", strokeWidth: 3 } },
];

export function ParticleMorphPreview() {
  const [value, setValue] = useState("word");
  const { shape } = SHAPES.find((item) => item.value === value) ?? SHAPES[0];

  return (
    <div className="flex w-full max-w-lg flex-col items-center gap-4">
      <ParticleMorph shape={shape} className="h-52" />
      <Tabs value={value} onValueChange={setValue} variant="pill">
        <TabsList aria-label="Shape" wrapperClassName="w-auto">
          {SHAPES.map((item) => (
            <TabsTrigger key={item.value} value={item.value} className="text-xs">
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
  );
}
