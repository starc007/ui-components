import { afterEach, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { axe } from "jest-axe";
import { StrictMode } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/motion/popover";

afterEach(cleanup);

function renderPopover(content = <button type="button">Edit</button>) {
  const view = render(
    <StrictMode>
      <Popover>
        <PopoverTrigger><button type="button">Options</button></PopoverTrigger>
        <PopoverContent>{content}</PopoverContent>
      </Popover>
    </StrictMode>,
  );
  const trigger = view.getByRole("button", { name: "Options" });
  act(() => trigger.focus());
  return { ...view, trigger };
}

test("Popover moves focus into its labelled panel when opened by keyboard", async () => {
  const { getByText, trigger } = renderPopover();
  fireEvent.click(trigger, { detail: 0 });
  const edit = getByText("Edit");
  expect(document.activeElement).toBe(edit);
  expect(edit.closest("[role=dialog]")?.getAttribute("aria-labelledby")).toBe(trigger.id);
  expect((await axe(document.body, { rules: { region: { enabled: false } } })).violations).toEqual([]);
  fireEvent.keyDown(edit, { key: "Escape" });
  expect(document.activeElement).toBe(trigger);
});

test("Popover focuses the panel when it has no controls", () => {
  const { getByText, trigger } = renderPopover(<p>Details</p>);
  fireEvent.click(trigger, { detail: 0 });
  expect(document.activeElement).toBe(getByText("Details").closest("[role=dialog]"));
});

test("Popover leaves focus on the trigger when opened by pointer", () => {
  const { trigger } = renderPopover();
  fireEvent.click(trigger, { detail: 1 });
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  expect(document.activeElement).toBe(trigger);
});
