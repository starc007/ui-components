import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { axe } from "jest-axe";
import { ArcDock, type ArcDockActions, type ArcDockItems } from "@/components/motion/arc-dock";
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

const items = ["Home", "Inbox", "Saved", "Profile"].map((label, index) => ({
  id: label.toLowerCase(),
  label,
  icon: <span>{index}</span>,
  href: index === 1 ? "#inbox" : undefined,
})) as unknown as ArcDockItems;
const actions = ["Photo", "Note", "Audio"].map((label) => ({
  id: label.toLowerCase(),
  label,
  icon: <span>{label}</span>,
})) as unknown as ArcDockActions;

test("custom links keep native navigation and share focus with page buttons", async () => {
  const changes: string[] = [];
  const { container, getByRole } = render(
    <ArcDock items={items} actions={actions} defaultValue="inbox" onChange={(id) => changes.push(id)} />,
  );
  const link = getByRole("link", { name: "Inbox", current: "page" });
  expect(link.getAttribute("href")).toBe("#inbox");
  fireEvent.click(link, { ctrlKey: true });
  expect(changes).toEqual([]);
  fireEvent.keyDown(link, { key: "ArrowRight" });
  expect(document.activeElement).toBe(getByRole("button", { name: "Saved" }));
  fireEvent.click(getByRole("button", { name: "Saved" }));
  expect(changes).toEqual(["saved"]);
  expect(getByRole("button", { current: "page" }).getAttribute("aria-label")).toBe("Saved");
  expect((await axe(container)).violations).toEqual([]);
});

test("a router link keeps its name, current state and arrow keys", async () => {
  const { container, getByRole } = render(
    <ArcDock
      items={items}
      defaultValue="inbox"
      renderLink={({ children, ...props }) => (
        <a data-router="" {...props}>
          {children}
        </a>
      )}
    />,
  );
  const link = getByRole("link", { name: "Inbox", current: "page" });
  expect(link.hasAttribute("data-router")).toBe(true);
  fireEvent.keyDown(link, { key: "ArrowRight" });
  expect(document.activeElement).toBe(getByRole("button", { name: "Saved" }));
  expect((await axe(container)).violations).toEqual([]);
});

test("an open custom action keeps focus when its label or current destination changes", () => {
  const chosen: string[] = [];
  const props = { items, actions, onAction: (id: string) => chosen.push(id) };
  const { getByRole, queryByRole, rerender } = render(<ArcDock {...props} value="missing" />);
  expect(queryByRole("button", { current: "page" })).toBeNull();
  expect(queryByRole("link", { current: "page" })).toBeNull();
  const trigger = getByRole("button", { name: "Create" });
  fireEvent.click(trigger);
  const note = getByRole("button", { name: "Note" });
  note.focus();
  rerender(
    <ArcDock {...props} value="inbox" actions={actions.map((a) => ({ ...a, label: `${a.label}!` })) as unknown as ArcDockActions} />,
  );
  expect(document.activeElement).toBe(getByRole("button", { name: "Note!" }));
  rerender(
    <ArcDock {...props} items={items.map((item) => ({ ...item, href: undefined })) as unknown as ArcDockItems} value="inbox" />,
  );
  expect(document.activeElement === note).toBe(true);
  expect(getByRole("button", { name: "Inbox" }).getAttribute("aria-current")).toBe("page");
  fireEvent.click(note);
  expect(chosen).toEqual(["note"]);
  expect(document.activeElement).toBe(trigger);
  expect(getByRole("button", { current: "page" }).getAttribute("aria-label")).toBe("Inbox");
});

test("incomplete or duplicate slots never expose misleading navigation", () => {
  const { queryByRole, rerender } = render(<ArcDock items={[] as unknown as ArcDockItems} />);
  expect(!!queryByRole("navigation")).toBe(false);
  rerender(<ArcDock actions={[actions[0], actions[0], actions[1]]} />);
  expect(!!queryByRole("navigation")).toBe(false);
  rerender(<ArcDock items={items} actions={actions} />);
  expect(queryByRole("navigation")).toBeTruthy();
});

test("switching to reduced motion keeps the current page filled and the tools accessible", () => {
  const { getByRole } = render(<ArcDock />);
  const page = getByRole("button", { name: "Layers" });
  fireEvent.pointerMove(page, { pointerType: "mouse", clientX: 1, clientY: 1 });
  fireEvent.click(page);
  const trigger = getByRole("button", { name: "Create" });
  fireEvent.click(trigger);
  const { device } = (
    window as typeof window & { happyDOM: { settings: { device: { prefersReducedMotion: string } } } }
  ).happyDOM.settings;
  const previous = device.prefersReducedMotion;
  try {
    device.prefersReducedMotion = "reduce";
    fireEvent(window, new Event("resize"));
    expect(page.getAttribute("aria-current")).toBe("page");
    expect(page.querySelector("mask rect")?.getAttribute("transform")).toBe("translate(0 -13)");
    const tool = getByRole("button", { name: "Voice" });
    tool.focus();
    fireEvent.keyDown(tool, { key: "Escape" });
    expect(document.activeElement === trigger).toBe(true);
  } finally {
    device.prefersReducedMotion = previous;
    fireEvent(window, new Event("resize"));
  }
});

test("reordering actions preserves focus by ID and removing one returns focus to Create", () => {
  const chosen: string[] = [];
  const props = { items, actions, onAction: (id: string) => chosen.push(id) };
  const { getByRole, rerender } = render(<ArcDock {...props} />);
  const trigger = getByRole("button", { name: "Create" });
  fireEvent.click(trigger);
  getByRole("button", { name: "Note" }).focus();
  rerender(<ArcDock {...props} actions={[actions[1], actions[2], actions[0]]} />);
  expect(document.activeElement?.getAttribute("aria-label")).toBe("Note");
  rerender(
    <ArcDock
      {...props}
      actions={[actions[0], { ...actions[1], id: "archive", label: "Archive" }, actions[2]]}
    />,
  );
  expect(document.activeElement === trigger).toBe(true);
  expect(chosen).toEqual([]);
});

test("uncontrolled selection follows an item across reorders and forgets removed pages", () => {
  const { getByRole, rerender } = render(<ArcDock items={items} />);
  const current = () => getByRole("button", { current: "page" }).getAttribute("aria-label");
  rerender(<ArcDock items={[...items].reverse() as unknown as ArcDockItems} />);
  expect(current()).toBe("Home");
  fireEvent.click(getByRole("button", { name: "Saved" }));
  rerender(
    <ArcDock
      items={[items[0], items[1], { ...items[2], id: "calendar", label: "Calendar" }, items[3]]}
    />,
  );
  expect(current()).toBe("Home");
  rerender(<ArcDock items={items} />);
  expect(current()).toBe("Home");
});
