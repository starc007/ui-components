"use client";

import { useEffect, useState } from "react";
import { SplitFlap } from "@/components/motion/split-flap";

type Departure = { time: string; to: string; status: string };

const BOARDS: Departure[][] = [
  [
    { time: "08:15", to: "LISBON", status: "BOARDING" },
    { time: "08:40", to: "OSLO", status: "ON TIME" },
    { time: "09:05", to: "KYOTO", status: "DELAYED" },
    { time: "09:30", to: "DENVER", status: "ON TIME" },
  ],
  [
    { time: "08:40", to: "OSLO", status: "BOARDING" },
    { time: "09:05", to: "KYOTO", status: "DELAYED" },
    { time: "09:30", to: "DENVER", status: "ON TIME" },
    { time: "09:55", to: "NAIROBI", status: "ON TIME" },
  ],
  [
    { time: "09:05", to: "KYOTO", status: "GATE 12" },
    { time: "09:30", to: "DENVER", status: "BOARDING" },
    { time: "09:55", to: "NAIROBI", status: "ON TIME" },
    { time: "10:20", to: "SANTIAGO", status: "CANCELED" },
  ],
];

const COLUMNS = [
  { key: "time", label: "Time", length: 5 },
  { key: "to", label: "Destination", length: 8 },
  { key: "status", label: "Status", length: 8 },
] as const;

export function SplitFlapPreview() {
  const [board, setBoard] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setBoard((current) => (current + 1) % BOARDS.length), 4500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="grid grid-cols-[repeat(3,auto)] gap-x-[0.6em] gap-y-[0.3em] text-[13px] sm:text-lg">
      {COLUMNS.map((column) => (
        <span key={column.key} className="pb-1 text-xs font-medium text-muted-foreground">
          {column.label}
        </span>
      ))}
      {BOARDS[board].map((row, index) =>
        COLUMNS.map((column) => (
          <SplitFlap
            // biome-ignore lint/suspicious/noArrayIndexKey: rows are fixed board lines
            key={`${index}-${column.key}`}
            value={row[column.key]}
            length={column.length}
            initialValue=""
            delay={index * 0.12}
          />
        )),
      )}
    </div>
  );
}
