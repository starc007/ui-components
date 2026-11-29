import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { axe } from "jest-axe";
import { ContextMeter } from "@/components/agents/context-meter";

afterEach(cleanup);

const segments = [
  { key: "system", label: "System prompt", tokens: 6_000 },
  { key: "messages", label: "Messages", tokens: 166_000 },
];

test("ContextMeter names its pill and has no violations closed or open near the limit", async () => {
  const { getByRole } = render(
    <ContextMeter segments={segments} limit={200_000} onCompact={() => {}} />,
  );
  const pill = getByRole("button", { name: /Context window: 86% used/ });
  expect(pill.getAttribute("aria-expanded")).toBe("false");
  expect((await axe(document.body, { rules: { region: { enabled: false } } })).violations).toEqual([]);

  // A keyboard press opens it at once and moves focus to the panel's header.
  fireEvent.keyDown(pill, { key: "Enter" });
  fireEvent.click(pill, { detail: 0 });
  const header = await waitFor(() => getByRole("button", { name: "Hide context breakdown" }));
  await waitFor(() => expect(document.activeElement).toBe(header));
  expect(getByRole("button", { name: "Compact" })).toBeTruthy();
  expect((await axe(document.body, { rules: { region: { enabled: false } } })).violations).toEqual([]);
});
