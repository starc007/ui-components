"use client";

import { useId, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/motion/select";

const frameworks = [
  { value: "next", label: "Next.js" },
  { value: "remix", label: "Remix" },
  { value: "astro", label: "Astro" },
  { value: "vite", label: "Vite" },
];

export function SelectPreview() {
  const [value, setValue] = useState("next");
  const triggerId = useId();
  const label = frameworks.find((framework) => framework.value === value)?.label ?? "Pick a framework";
  return (
    <div className="grid w-56 gap-1">
      <label htmlFor={triggerId} className="cursor-pointer text-sm">Framework</label>
      <Select sound value={value} onValueChange={setValue}>
        <SelectTrigger id={triggerId} aria-label={`Framework: ${label}`}>
          <SelectValue placeholder="Pick a framework" />
        </SelectTrigger>
        <SelectContent>
          {frameworks.map((framework) => (
            <SelectItem key={framework.value} value={framework.value}>
              {framework.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
