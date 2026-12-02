"use client";

import { useState } from "react";
import {
  FlightSeatMap,
  type SeatMapLayout,
  type SeatPassenger,
  type SeatSelection,
} from "@/components/motion/flight-seat-map";

const layout: SeatMapLayout = {
  columns: ["A", "B", "C", "", "D", "E", "F"],
  sections: [
    { from: 1, to: 2, type: "premium", price: 89 },
    { from: 3, to: 4, type: "extra-legroom", price: 39 },
    { from: 5, to: 12, type: "standard" },
  ],
  exitRows: [4],
};

const passengers: SeatPassenger[] = [
  { id: "p1", name: "Maya Chen" },
  { id: "p2", name: "Leo Park" },
];

const taken = ["1A", "2E", "3C", "4F", "5A", "5B", "6E", "7C", "7D", "8F", "9B", "10A", "10E", "11C", "12D", "12F"];

export function FlightSeatMapPreview() {
  const [seats, setSeats] = useState<SeatSelection>({ p1: "3B", p2: null });

  return (
    <div className="w-full max-w-4xl">
      <FlightSeatMap
        layout={layout}
        passengers={passengers}
        taken={taken}
        value={seats}
        onChange={setSeats}
        sound
      />
    </div>
  );
}
