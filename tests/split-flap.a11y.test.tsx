import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { axe } from "jest-axe";
import { SplitFlap } from "@/components/motion/split-flap";

afterEach(cleanup);

test("split flap reads its text once and hides the tiles", async () => {
  const { container, getByText } = render(
    <p>
      Next stop <SplitFlap value="Lisbon" length={8} initialValue="" />
    </p>,
  );

  expect(getByText("Lisbon").className).toContain("sr-only");
  const tiles = container.querySelector("[data-slot='split-flap'] [aria-hidden='true']");
  expect(tiles?.querySelectorAll("[data-slot='split-flap-tile']").length).toBe(8);
  expect((await axe(container)).violations).toEqual([]);
});
