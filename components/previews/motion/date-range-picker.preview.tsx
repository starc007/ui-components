"use client";

import { useEffect, useState } from "react";
import {
  DateRangePicker,
  DateRangePickerCalendar,
  DateRangePickerClear,
  DateRangePickerContent,
  DateRangePickerDropdown,
  DateRangePickerFooter,
  DateRangePickerGrid,
  DateRangePickerHeader,
  DateRangePickerSelection,
  DateRangePickerTrigger,
} from "@/components/motion/date-range-picker";

function dateBefore(daysAgo: number) {
  const day = new Date();
  day.setDate(day.getDate() - daysAgo);
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
}

export function DateRangePickerPreview() {
  // Read after mount: the server can be on another day than the visitor.
  const [period, setPeriod] = useState<{
    today: string;
    weekStart: string;
  } | null>(null);
  useEffect(
    () => setPeriod({ today: dateBefore(0), weekStart: dateBefore(6) }),
    [],
  );
  // Holds the row's height until the dates are in.
  if (!period) return <div className="h-10" />;

  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <DateRangePickerDropdown
        mode="single"
        defaultValue={{ from: period.today }}
        max={period.today}
        closeOnSelect
      />
      <DateRangePicker
        label="Reporting period"
        defaultMonth={period.today}
        defaultValue={{ from: period.weekStart, to: period.today }}
        max={period.today}
      >
        <DateRangePickerTrigger />
        <DateRangePickerContent>
          <DateRangePickerCalendar className="w-full rounded-none border-0">
            <DateRangePickerHeader />
            <DateRangePickerGrid />
            <DateRangePickerFooter>
              <div className="flex items-center justify-between gap-2">
                <DateRangePickerSelection />
                <DateRangePickerClear />
              </div>
            </DateRangePickerFooter>
          </DateRangePickerCalendar>
        </DateRangePickerContent>
      </DateRangePicker>
    </div>
  );
}
