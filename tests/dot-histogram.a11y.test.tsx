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

test("dot histogram exposes a data table, range inputs and a timeline button", async () => {
  const { container, getByRole } = render(
    <DotHistogram data={data} label="Daily moves" unit="days" bins={12} domain={[-6, 6]} />,
  );
  expect(getByRole("table", { name: "Daily moves data" })).toBeTruthy();
  expect(getByRole("slider", { name: "Daily moves: range start" })).toBeTruthy();
  expect(getByRole("slider", { name: "Daily moves: range end" })).toBeTruthy();
  expect(getByRole("button", { name: "Show by year" }).hasAttribute("disabled")).toBe(true);
  expect((await axe(container)).violations).toEqual([]);
});

test("keyboard range selection enables the timeline and announces the result", async () => {
  const { container, getByRole } = render(
    <DotHistogram data={data} label="Daily moves" unit="days" bins={12} domain={[-6, 6]} />,
  );
  const end = getByRole("slider", { name: "Daily moves: range end" });
  await act(async () => fireEvent.change(end, { target: { value: "2" } }));
  expect(end.getAttribute("aria-valuetext")).toBe("-3");
  const button = getByRole("button", { name: "Show by year" });
  expect(button.hasAttribute("disabled")).toBe(false);
  await act(async () => fireEvent.click(button));
  expect(getByRole("button", { name: "Put back" })).toBeTruthy();
  expect(container.querySelector("[aria-live]")?.textContent).toContain("15 days in all");
  expect((await axe(container)).violations).toEqual([]);
});

test("a selection can be cleared from the keyboard, and focus stays in the chart", async () => {
  const { container, getByRole } = render(
    <DotHistogram data={data} label="Daily moves" unit="days" bins={12} domain={[-6, 6]} />,
  );
  const start = getByRole("slider", { name: "Daily moves: range start" });
  await act(async () => fireEvent.change(start, { target: { value: "4" } }));
  expect((await axe(container)).violations).toEqual([]);
  await act(async () => fireEvent.click(getByRole("button", { name: "Clear selection" })));
  expect(getByRole("button", { name: "Show by year" }).hasAttribute("disabled")).toBe(true);
  expect(document.activeElement).toBe(getByRole("slider", { name: "Daily moves: range end" }));
});

test("empty dot histogram shows a readable state", async () => {
  const { container, getByText, queryByRole } = render(<DotHistogram data={[]} />);
  expect(getByText("No data")).toBeTruthy();
  expect(queryByRole("slider")).toBeNull();
  expect((await axe(container)).violations).toEqual([]);
});
