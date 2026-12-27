import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { axe } from "jest-axe";
import { PAGES_SEEN_KEY, PRO_POPUP_SNOOZE_KEY, ProPopup } from "@/components/app/chrome/pro-popup";
import { withIntl } from "./intl";

afterEach(() => {
  cleanup();
  window.sessionStorage.removeItem(PAGES_SEEN_KEY);
  window.localStorage.removeItem(PRO_POPUP_SNOOZE_KEY);
});

test("pro popup opens as a named modal dialog with a named close button", async () => {
  window.localStorage.removeItem(PRO_POPUP_SNOOZE_KEY);
  // Two pages seen already, so this one is the third.
  window.sessionStorage.setItem(PAGES_SEEN_KEY, "2");
  const { findByRole, getByRole } = render(withIntl(<ProPopup />));

  const dialog = await findByRole("dialog", { name: "Go further with beUI Pro" }, { timeout: 5000 });
  expect(dialog.getAttribute("aria-modal")).toBe("true");
  expect(dialog.getAttribute("aria-describedby")).toBe("pro-popup-body");
  expect(getByRole("link", { name: /Get Pro/ }).getAttribute("target")).toBe("_blank");
  expect(dialog.querySelectorAll("button[aria-label='Close']")).toHaveLength(1);
  expect((await axe(dialog)).violations).toEqual([]);
}, 8000);
