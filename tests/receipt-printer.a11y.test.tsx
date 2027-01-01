import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { axe } from "jest-axe";
import { ReceiptPrinter, ReceiptRow, ReceiptRule } from "@/components/motion/receipt-printer";

afterEach(cleanup);

test("receipt printer names the receipt and offers a button to tear it off", async () => {
  const { container, getByRole } = render(
    <ReceiptPrinter printed>
      <ReceiptRow label="Flat white" value="$4.50" />
      <ReceiptRule />
      <ReceiptRow label="Total" value="$4.50" />
    </ReceiptPrinter>,
  );

  expect(getByRole("group", { name: "Receipt" }).textContent).toContain("Flat white");
  expect(getByRole("status").textContent).toBe("Printed");
  expect(getByRole("button", { name: "Tear off" }).getAttribute("aria-disabled")).toBe("false");
  expect((await axe(container)).violations).toEqual([]);
});

test("receipt printer keeps the button focusable but disabled before printing", async () => {
  const { container, getByRole } = render(
    <ReceiptPrinter printed={false}>
      <ReceiptRow label="Total" value="$4.50" />
    </ReceiptPrinter>,
  );

  const button = getByRole("button", { name: "Tear off" });
  button.focus();
  expect(document.activeElement).toBe(button);
  expect(button.getAttribute("aria-disabled")).toBe("true");
  expect((await axe(container)).violations).toEqual([]);
});
