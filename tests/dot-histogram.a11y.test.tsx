import { afterEach, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { axe } from "jest-axe";
import { DotHistogram, type DotHistogramPoint } from "@/components/charts/dot-histogram";

afterEach(cleanup);

const data: DotHistogramPoint[] = Array.from({ length: 60 }, (_, i) => ({
  id: `day-${i}`,
  value: (i % 12) - 6,
  date: Date.UTC(2020 + (i % 3), 0, 1 + i),
}));

test("dot histogram exposes a data table, a threshold input and a timeline button", async () => {
  const { container, getByRole, getAllByRole, rerender } = render(
    <DotHistogram data={data} label="Daily moves" unit="days" bins={12} domain={[-6, 6]} />,
  );
  expect(getByRole("table", { name: "Daily moves data" })).toBeTruthy();
  expect(getAllByRole("slider")).toHaveLength(1);
  expect(getByRole("slider", { name: "Daily moves: threshold" })).toBeTruthy();
  expect(getByRole("button", { name: "Show by year" }).hasAttribute("disabled")).toBe(true);
  expect((await axe(container)).violations).toEqual([]);
  rerender(
    <DotHistogram
      data={data}
      label="Daily moves"
      unit="days"
      bins={12}
      domain={[-6, 6]}
      brush="range"
    />,
  );
  expect(getByRole("slider", { name: "Daily moves: range start" })).toBeTruthy();
  expect(getByRole("slider", { name: "Daily moves: range end" })).toBeTruthy();
  expect((await axe(container)).violations).toEqual([]);
});

test("keyboard range selection enables the timeline and announces the result", async () => {
  const { container, getByRole } = render(
    <DotHistogram data={data} label="Daily moves" unit="days" bins={12} domain={[-6, 6]} />,
  );
  const end = getByRole("slider", { name: "Daily moves: threshold" });
  await act(async () => fireEvent.change(end, { target: { value: "2" } }));
  expect(end.getAttribute("aria-valuetext")).toBe("-3");
  const button = getByRole("button", { name: "Show by year" });
  expect(button.hasAttribute("disabled")).toBe(false);
  await act(async () => fireEvent.click(button));
  expect(getByRole("button", { name: "Put back" })).toBeTruthy();
  expect(container.querySelector("[aria-live]")?.textContent).toContain("15 days in all");
  expect((await axe(container)).violations).toEqual([]);
});

test("empty dot histogram shows a readable state", async () => {
  const { container, getByText, queryByRole } = render(<DotHistogram data={[]} />);
  expect(getByText("No data")).toBeTruthy();
  expect(queryByRole("slider")).toBeNull();
  expect((await axe(container)).violations).toEqual([]);
});
