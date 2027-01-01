import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { axe } from "jest-axe";
import { ReceiptBarcode, ReceiptPrinter,ReceiptRow, ReceiptRule } from "@/components/motion/receipt-printer";

afterEach(cleanup);

test("receipt printer names the receipt and offers a button to tear it off", async () => {
  const { container, getByRole } = render(
    <ReceiptPrinter printed stamp="Paid">
      <ReceiptRow label="Flat white" value="$4.50" />
      <ReceiptRule />
      <ReceiptRow label="Total" value="$4.50" />
      <ReceiptBarcode value="0142" />
    </ReceiptPrinter>,
  );

  expect(getByRole("figure", { name: "Receipt" }).textContent).toContain("Flat white");
  expect(getByRole("status").textContent).toBe("Printed");
  expect(getByRole("button", { name: "Tear off" }).getAttribute("aria-disabled")).toBe("false");
  expect((await axe(container)).violations).toEqual([]);
});

test("receipt printer offers Print on the same button while it is empty", async () => {
  const { container, getByRole } = render(
    <ReceiptPrinter printed={false} onPrint={() => {}}>
      <ReceiptRow label="Total" value="$4.50" />
    </ReceiptPrinter>,
  );

  const button = getByRole("button", { name: "Print" });
  button.focus();
  expect(document.activeElement).toBe(button);
  expect(button.getAttribute("aria-disabled")).toBe("false");
  expect((await axe(container)).violations).toEqual([]);
});
