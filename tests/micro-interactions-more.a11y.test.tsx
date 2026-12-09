import { afterEach, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { axe } from "jest-axe";
import { useRef } from "react";
import { BackToTop } from "@/components/motion/back-to-top";
import { ClapButton } from "@/components/motion/clap-button";
import { PasswordReveal } from "@/components/motion/password-reveal";
import { PinButton } from "@/components/motion/pin-button";
import { PricingToggle } from "@/components/motion/pricing-toggle";
import { ResendButton } from "@/components/motion/resend-button";
import { TaskCheck } from "@/components/motion/task-check";

afterEach(cleanup);

test("clap button keeps its name current and stops at the cap", async () => {
  const { container, getByRole } = render(<ClapButton defaultCount={10} maxClaps={2} />);
  const button = getByRole("button", { name: "Clap, 10 claps" });
  await act(async () => {
    fireEvent.click(button);
  });
  expect(getByRole("button", { name: "Clap, 11 claps" })).toBeTruthy();
  await act(async () => {
    fireEvent.click(button);
    fireEvent.click(button);
  });
  expect(getByRole("button", { name: "Clap, 12 claps, limit reached" })).toBeTruthy();
  expect((await axe(container)).violations).toEqual([]);
});

test("password reveal keeps a steady toggle name and switches the input type", async () => {
  const { container, getByRole, getByLabelText } = render(<PasswordReveal defaultValue="secret" />);
  const input = getByLabelText("Password") as HTMLInputElement;
  const toggle = getByRole("button", { name: "Show password" });
  expect(input.type).toBe("password");
  expect(toggle.getAttribute("aria-pressed")).toBe("false");
  expect(toggle.getAttribute("aria-controls")).toBe(input.id);
  await act(async () => fireEvent.click(toggle));
  expect(input.type).toBe("text");
  expect(toggle.getAttribute("aria-pressed")).toBe("true");
  expect((await axe(container)).violations).toEqual([]);
});

test("task check is a checkbox named by its text", async () => {
  const { container, getByRole, getByText } = render(<TaskCheck>Write release notes</TaskCheck>);
  const box = getByRole("checkbox", { name: "Write release notes" }) as HTMLInputElement;
  expect(box.checked).toBe(false);
  await act(async () => fireEvent.click(getByText("Write release notes")));
  expect(box.checked).toBe(true);
  expect((await axe(container)).violations).toEqual([]);
});

test("resend button announces the send and stays focusable while cooling", async () => {
  const { container, getByRole, getByText } = render(
    <ResendButton startOnMount={false} onResend={() => {}} />,
  );
  const button = getByRole("button", { name: "Resend code" });
  expect(button.getAttribute("aria-disabled")).toBeNull();
  expect((await axe(container)).violations).toEqual([]);
  await act(async () => fireEvent.click(button));
  // Code sent holds a beat before the cooldown starts.
  expect(button.getAttribute("aria-disabled")).toBe("true");
  expect(getByText("Code sent", { selector: "[aria-live]" })).toBeTruthy();
  expect((await axe(container)).violations).toEqual([]);
  await act(() => new Promise((resolve) => setTimeout(resolve, 1300)));
  expect(button.getAttribute("aria-disabled")).toBe("true");
  expect(button.getAttribute("aria-describedby")).toBeTruthy();
  expect((await axe(container)).violations).toEqual([]);
});

test("pricing toggle switches period and announces the price", async () => {
  const { container, getByRole, getByText } = render(<PricingToggle monthly={24} yearly={19} />);
  const yearly = getByRole("tab", { name: "Yearly" });
  expect(getByRole("tablist", { name: "Billing period" })).toBeTruthy();
  expect(yearly.getAttribute("aria-selected")).toBe("false");
  expect(getByText("$24 per month")).toBeTruthy();
  await act(async () => fireEvent.click(yearly));
  expect(yearly.getAttribute("aria-selected")).toBe("true");
  expect(getByText("$19 per month, billed $228 yearly. Save 21%")).toBeTruthy();
  expect((await axe(container)).violations).toEqual([]);
});

test("pin button keeps a steady name and reports its state", async () => {
  const { container, getByRole } = render(
    <div>
      <PinButton />
      <PinButton showLabel={false} name="Roadmap" defaultPinned />
    </div>,
  );
  const pin = getByRole("button", { name: "Pin" });
  const row = getByRole("button", { name: "Pin Roadmap" });
  expect(pin.getAttribute("aria-pressed")).toBe("false");
  expect(row.getAttribute("aria-pressed")).toBe("true");
  await act(async () => {
    fireEvent.click(pin);
    fireEvent.click(row);
  });
  expect(pin.getAttribute("aria-pressed")).toBe("true");
  expect(row.getAttribute("aria-pressed")).toBe("false");
  expect((await axe(container)).violations).toEqual([]);
});

test("back to top shows past its threshold and is a named button", async () => {
  function Demo() {
    const box = useRef<HTMLDivElement>(null);
    return (
      <div>
        <div ref={box} style={{ height: 100, overflow: "auto" }}>
          <div style={{ height: 1000 }} />
        </div>
        <BackToTop target={box} threshold={-1} />
      </div>
    );
  }
  const { container, findByRole } = render(<Demo />);
  const button = await findByRole("button", { name: "Back to top" });
  expect(button).toBeTruthy();
  expect((await axe(container)).violations).toEqual([]);
});
