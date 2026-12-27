import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { axe } from "jest-axe";
import { ArcDock } from "@/components/motion/arc-dock";

afterEach(cleanup);

test("Arc Dock exposes each action only when expanded and restores focus", async () => {
  const { container, getByRole, queryByRole } = render(<ArcDock />);
  const button = (name: string) => getByRole("button", { name });
  const plus = button("Create");
  expect(plus.getAttribute("aria-expanded")).toBe("false");
  expect(queryByRole("group")).toBeNull();
  expect(button("Discover").getAttribute("aria-current")).toBe("page");
  expect((await axe(container)).violations).toEqual([]);
  fireEvent.click(plus);
  expect(plus.getAttribute("aria-expanded")).toBe("true");
  const group = getByRole("group", { name: "Create" });
  expect(group.id).toBe(plus.getAttribute("aria-controls") ?? "");
  expect(
    within(group)
      .getAllByRole("button")
      .map((el) => el.getAttribute("aria-label")),
  ).toEqual(["Draft", "Capture", "Voice"]);
  button("Draft").focus();
  fireEvent.keyDown(button("Draft"), { key: "ArrowRight" });
  expect(document.activeElement).toBe(button("Capture"));
  expect((await axe(container)).violations).toEqual([]);
  fireEvent.keyDown(button("Capture"), { key: "Escape" });
  expect(document.activeElement).toBe(plus);
  expect(queryByRole("group")).toBeNull();
});

test("changing labels and the current page keeps the focused action in place", () => {
  const { getByRole, rerender } = render(<ArcDock value="discover" />);
  fireEvent.click(getByRole("button", { name: "Create" }));
  const voice = getByRole("button", { name: "Voice" });
  voice.focus();
  rerender(<ArcDock value="layers" labels={{ voice: "Voz", layers: "Capas" }} />);
  expect(document.activeElement).toBe(voice);
  expect(getByRole("button", { name: "Voz" })).toBe(voice);
  expect(getByRole("button", { name: "Capas" }).getAttribute("aria-current")).toBe("page");
});
