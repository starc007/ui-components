import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { axe } from "jest-axe";
import { ArcDock } from "@/components/motion/arc-dock";
import { ArcDockPreview } from "@/components/previews/motion/arc-dock.preview";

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
  expect(group.querySelector<HTMLElement>("[data-rider]")?.style.visibility).not.toBe("hidden");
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

test("keyboard navigation wraps without activating a destination, and only the selected page is current", () => {
  const { getByRole, getAllByRole, queryByRole } = render(<ArcDock defaultValue="messages" />);
  const button = (name: string) => getByRole("button", { name });
  const discover = button("Discover");
  discover.focus();
  fireEvent.keyDown(discover, { key: "ArrowLeft" });
  expect(document.activeElement).toBe(button("Studio"));
  expect(getByRole("button", { current: "page" })).toBe(button("Messages"));
  fireEvent.click(button("Studio"));
  expect(getAllByRole("button", { current: "page" })).toEqual([button("Studio")]);
  fireEvent.click(button("Create"));
  fireEvent.click(button("Close"));
  expect(queryByRole("group")).toBeNull();
});

test("canceling a touch leaves the current page and the open action group intact", () => {
  const { getByRole, queryByRole } = render(<ArcDock />);
  const button = (name: string) => getByRole("button", { name });
  const page = button("Layers");
  fireEvent.pointerDown(page, { pointerType: "touch" });
  fireEvent.pointerCancel(page, { pointerType: "touch" });
  expect(getByRole("button", { current: "page" })).toBe(button("Discover"));
  fireEvent.click(button("Create"));
  const voice = button("Voice");
  voice.focus();
  fireEvent.pointerDown(voice, { pointerType: "touch" });
  fireEvent.pointerCancel(voice, { pointerType: "touch" });
  expect(document.activeElement).toBe(voice);
  expect(getByRole("group")).toBeTruthy();
  fireEvent.click(voice);
  expect(queryByRole("group")).toBeNull();
  expect(document.activeElement).toBe(button("Create"));
});

test("the preview announces the chosen action and clears it on page selection", () => {
  const { container, getByRole } = render(<ArcDockPreview />);
  const button = (name: string) => getByRole("button", { name });
  const live = container.querySelector('[aria-live="polite"]');
  fireEvent.click(button("Create"));
  const tool = button("Capture");
  fireEvent.pointerOver(tool, { pointerType: "mouse" });
  fireEvent.pointerDown(tool, { pointerType: "mouse" });
  fireEvent.pointerUp(tool, { pointerType: "mouse" });
  fireEvent.click(tool, { detail: 1 });
  fireEvent.pointerOut(tool, { pointerType: "mouse" });
  expect(live?.textContent).toBe("Capture");
  const page = button("Messages");
  fireEvent.pointerMove(page, { pointerType: "mouse" });
  fireEvent.pointerDown(page, { pointerType: "mouse" });
  fireEvent.pointerUp(page, { pointerType: "mouse" });
  fireEvent.click(page, { detail: 1 });
  fireEvent.pointerOut(page, { pointerType: "mouse" });
  expect(live?.textContent).toBe("");
  expect(getByRole("button", { current: "page" })).toBe(page);
});
