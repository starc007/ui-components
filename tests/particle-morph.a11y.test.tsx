import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { axe } from "jest-axe";
import { ParticleMorph } from "@/components/motion/particle-morph";

afterEach(cleanup);

test("particle morph is an image named after its current shape", async () => {
  const { container, getByRole, rerender } = render(<ParticleMorph shape="hello" />);
  expect(getByRole("img", { name: "hello" })).toBeTruthy();

  rerender(<ParticleMorph shape={{ label: "Done", path: "M20 6 9 17l-5-5", strokeWidth: 3 }} />);
  expect(getByRole("img", { name: "Done" })).toBeTruthy();
  expect((await axe(container)).violations).toEqual([]);
});
