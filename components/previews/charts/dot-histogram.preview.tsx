"use client";

import { DotHistogram, type DotHistogramPoint } from "@/components/charts/dot-histogram";

// Demo data: one made-up daily move per weekday from 2000 to 2026, with calm and
// stormy years, drawn from a seeded generator so every render shows the same pile.
const STORMY: Record<number, number> = {
  2000: 1.3, 2001: 1.4, 2002: 1.6, 2003: 1.1, 2008: 2.6, 2009: 1.7, 2010: 1.1,
  2011: 1.4, 2015: 1, 2018: 1.1, 2020: 2.1, 2022: 1.5,
};

function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mix = Math.imul(state ^ (state >>> 15), 1 | state);
    mix = (mix + Math.imul(mix ^ (mix >>> 7), 61 | mix)) ^ mix;
    return ((mix ^ (mix >>> 14)) >>> 0) / 4294967296;
  };
}

function demoDays(): DotHistogramPoint[] {
  const random = seeded(7);
  const days: DotHistogramPoint[] = [];
  for (let time = Date.UTC(2000, 0, 3); time <= Date.UTC(2026, 11, 18); time += 86_400_000) {
    const date = new Date(time);
    if (date.getUTCDay() === 0 || date.getUTCDay() === 6) continue;
    const normal = Math.sqrt(-2 * Math.log(random() || 1e-9)) * Math.cos(2 * Math.PI * random());
    const shock = random() < 0.04 ? 2.4 : 1;
    const sigma = (STORMY[date.getUTCFullYear()] ?? 0.8) * shock;
    days.push({ id: date.toISOString().slice(0, 10), value: 0.04 + normal * sigma, date: time });
  }
  return days;
}

const days = demoDays();
const percent = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});
const formatValue = (value: number) => `${percent.format(value)}%`;

export function DotHistogramPreview() {
  return (
    <div className="w-full max-w-xl min-w-0 py-2">
      <DotHistogram
        data={days}
        title="A stock index, day by day"
        label="Daily index moves"
        unit="days"
        formatValue={formatValue}
        domain={[-5, 5]}
        plotClassName="h-64 sm:h-72"
      />
    </div>
  );
}
