import { afterEach, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { axe } from "jest-axe";
import { RibbonDock } from "@/components/motion/ribbon-dock";

afterEach(cleanup);

test("Ribbon Dock exposes the selected filter and returns focus on Escape", async () => {
  const { container, getByRole } = render(<RibbonDock />);
  const home = getByRole("button", { name: "Home" });
  expect(home.getAttribute("aria-expanded")).toBe("false");
  expect((await axe(container)).violations).toEqual([]);
  fireEvent.click(home);
  const filters = getByRole("group", { name: "Home filters" });
  expect(filters.id).toBe(home.getAttribute("aria-controls") ?? "");
  const feed = getByRole("button", { name: "Feed" });
  expect(feed.getAttribute("aria-pressed")).toBe("true");
  expect(document.activeElement).toBe(feed);
  expect((await axe(container)).violations).toEqual([]);
  fireEvent.keyDown(feed, { key: "Escape" });
  expect(document.activeElement).toBe(home);
  expect(filters.hasAttribute("inert")).toBe(true);
});

test("Ribbon Dock stays open when the window loses focus", () => {
  const { getByRole } = render(<RibbonDock />);
  const home = getByRole("button", { name: "Home" });
  act(() => home.focus());
  const filters = getByRole("group", { name: "Home filters", hidden: true });
  expect(filters.hasAttribute("inert")).toBe(false);
  // A window blur reaches the button without moving document.activeElement.
  fireEvent.focusOut(home, { relatedTarget: null });
  expect(document.activeElement).toBe(home);
  expect(filters.hasAttribute("inert")).toBe(false);
});

test("Ribbon Dock keeps focus when section and filter names change", async () => {
  const { container, getByRole, rerender } = render(<RibbonDock vertical />);
  const home = getByRole("button", { name: "Home" });
  act(() => home.focus());
  rerender(<RibbonDock vertical labels={{ home: "Start" }} />);
  expect(document.activeElement).toBe(getByRole("button", { name: "Start" }));
  fireEvent.click(home);
  rerender(<RibbonDock vertical labels={{ home: "Start", feed: "News" }} />);
  expect(document.activeElement).toBe(getByRole("button", { name: "News" }));
  expect(getByRole("group", { name: "Start filters" }).contains(document.activeElement)).toBe(true);
  expect((await axe(container)).violations).toEqual([]);
});
