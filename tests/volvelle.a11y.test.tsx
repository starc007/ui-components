import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { axe } from "jest-axe";
import { Volvelle, volvelleIcons } from "@/components/motion/volvelle";
import { VolvellePreview } from "@/components/previews/motion/volvelle.preview";

afterEach(cleanup);

test("Volvelle names the trigger, announces actions and returns focus on Escape", async () => {
  const { container, getByRole, queryByRole } = render(<VolvellePreview />);
  const trigger = getByRole("button", { name: "Mail. Open the wheel" });
  expect(queryByRole("menu")).toBeNull();
  expect((await axe(container)).violations).toEqual([]);

  trigger.focus();
  fireEvent.keyDown(trigger, { key: "Enter" });
  const menu = getByRole("menu", { name: "Choose a destination" });
  expect(document.activeElement).toBe(menu);
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  const mail = getByRole("menuitem", { name: /^Mail\./ });
  expect(menu.getAttribute("aria-activedescendant")).toBe(mail.id);
  fireEvent.keyDown(menu, { key: "ArrowDown" });
  expect(getByRole("status").textContent).toContain("Compose");
  expect((await axe(container)).violations).toEqual([]);

  fireEvent.keyDown(menu, { key: "Escape" });
  expect(queryByRole("menu")).toBeNull();
  expect(document.activeElement).toBe(trigger);
});

test("Volvelle exposes translated names and removes empty controls", () => {
  const items = [
    {
      id: "mail",
      name: "Correo",
      key: "C",
      icon: volvelleIcons.mail,
      value: "2",
      note: "sin leer",
      actions: [],
    },
    {
      id: "notes",
      name: "Notas",
      key: "N",
      icon: volvelleIcons.notes,
      value: "1",
      note: "nueva",
      actions: [],
    },
  ];
  const { getByRole, queryByRole, rerender } = render(
    <Volvelle items={items} labels={{ trigger: "Abrir {name}", menu: "Destino" }} />,
  );
  const trigger = getByRole("button", { name: "Abrir Correo" });
  fireEvent.click(trigger);
  const menu = getByRole("menu", { name: "Destino" });
  fireEvent.keyDown(menu, { key: "ArrowRight" });
  fireEvent.keyDown(menu, { key: "Enter" });
  expect(document.activeElement).toBe(getByRole("button", { name: "Abrir Notas" }));
  rerender(<Volvelle items={[]} />);
  expect(queryByRole("button")).toBeNull();
  expect(queryByRole("menu")).toBeNull();
});
