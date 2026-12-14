import { afterEach, expect, test } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { AnimatedToastStack, type AnimatedToast } from "@/components/motion/animated-toast-stack";

afterEach(cleanup);

test("the exiting toast island is inert while its live region stays available", async () => {
  const toast: AnimatedToast = {
    id: "upload",
    title: "File uploaded",
    action: { label: "View", onClick: () => {} },
  };
  const onDismiss = () => {};
  const view = (toasts: AnimatedToast[]) => (
    <main>
      <AnimatedToastStack toasts={toasts} onDismiss={onDismiss} />
    </main>
  );
  const { container, rerender } = render(view([toast]));
  const island = screen.getByRole("region", { name: "Notifications" });
  const liveRegion = container.querySelector('[aria-live="polite"]');

  expect(island.inert).toBe(false);
  expect(screen.getByRole("button", { name: "View" })).toBeDefined();
  expect(liveRegion?.textContent).toBe("File uploaded");

  rerender(view([]));

  expect(island.isConnected).toBe(true);
  expect(island.inert).toBe(true);
  expect(liveRegion?.isConnected).toBe(true);
  expect(liveRegion?.closest("[inert]")).toBeNull();
  expect(liveRegion?.textContent).toBe("");
  expect((await axe(container)).violations).toEqual([]);
});
