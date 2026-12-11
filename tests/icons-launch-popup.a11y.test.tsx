import { afterEach, expect, setSystemTime, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { axe } from "jest-axe";
import { IconsLaunchPopup } from "@/components/app/chrome/icons-launch-popup";
import { ICONS_LAUNCH_SEEN_KEY, ICONS_LAUNCHED_AT } from "@/components/app/icons-launch";
import { withIntl } from "./intl";

afterEach(() => {
  cleanup();
  setSystemTime();
  window.localStorage.removeItem(ICONS_LAUNCH_SEEN_KEY);
});

test("icons launch popup opens as a named modal dialog with a named close button", async () => {
  // Inside the launch window, whatever day the suite runs.
  setSystemTime(new Date(`${ICONS_LAUNCHED_AT}T12:00:00Z`));
  window.localStorage.removeItem(ICONS_LAUNCH_SEEN_KEY);
  const { findByRole, getByRole } = render(withIntl(<IconsLaunchPopup />));

  const dialog = await findByRole("dialog", { name: "beUI Icons is live" }, { timeout: 5000 });
  expect(dialog.getAttribute("aria-modal")).toBe("true");
  expect(dialog.getAttribute("aria-describedby")).toBe("icons-launch-body");
  expect(getByRole("link", { name: /Explore icons/ }).getAttribute("target")).toBe("_blank");
  expect(dialog.querySelectorAll("button[aria-label='Close']")).toHaveLength(1);
  expect((await axe(dialog)).violations).toEqual([]);
}, 8000);
