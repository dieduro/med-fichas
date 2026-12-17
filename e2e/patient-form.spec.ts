import {test, expect} from "@playwright/test";

import {mockSupabase, patient, signIn} from "./support";

test.beforeEach(async ({page, context}) => {
  await mockSupabase(context, {list: () => [patient], save: () => {}});
  await signIn(page, context);
});

test("validation errors show on the field and take focus", async ({page}) => {
  await page.goto("/patient/new");
  const name = page.getByLabel("Nombre", {exact: true});
  const email = page.getByLabel("Email", {exact: true});
  const save = page.getByRole("button", {name: "Guardar", exact: true});

  await save.click();
  await expect(name).toHaveAttribute("aria-invalid", "true");
  await expect(name).toBeFocused();
  await expect(page.locator("#full_name-error")).toHaveText("Ingresá el nombre del paciente");
  await expect(name).toHaveAttribute("aria-describedby", "full_name-error");

  await name.fill("Paciente nuevo");
  await expect(name).not.toHaveAttribute("aria-invalid", "true");
  await email.fill("sin-arroba");
  await save.click();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(email).toBeFocused();
  await expect(page.locator("#email-error")).toHaveText("Email inválido");
});

test("unsaved edits ask before leaving and the save state is announced", async ({page}) => {
  await page.getByRole("link", {name: patient.full_name, exact: true}).click();
  const state = page.getByRole("status").filter({hasText: /guardado|sin guardar/i});

  await expect(state).toHaveText("Guardado en este dispositivo");
  await page.getByLabel("Historia clínica").fill("Nueva consulta");
  await expect(state).toHaveText("Cambios sin guardar");

  page.once("dialog", (dialog) => void dialog.dismiss());
  await page.getByRole("link", {name: "Volver", exact: true}).click();
  await expect(page).toHaveURL(/\/patient\//);
  await expect(page.getByLabel("Historia clínica")).toHaveValue("Nueva consulta");

  await page.getByRole("button", {name: "Guardar", exact: true}).click();
  await expect(state).toHaveText("Guardado en este dispositivo");
  await page.getByRole("link", {name: "Pacientes", exact: true}).click();
  await expect(page).toHaveURL(/\/$/);
});

test("date of birth shows the age and cannot be in the future", async ({page}) => {
  await page.goto("/patient/new");
  const dob = page.getByLabel("Fecha de nacimiento");
  const year = new Date().getFullYear() - 30;

  await expect(dob).toHaveAttribute("max", /^\d{4}-\d{2}-\d{2}$/);
  await dob.fill(`${year}-01-01`);
  await expect(page.locator("#dob-age")).toHaveText("30 años");
  await expect(dob).toHaveAttribute("aria-describedby", "dob-age");
});

test("tabbing through the form on a phone keeps focus clear of the sticky bars", async ({page}) => {
  await page.setViewportSize({width: 360, height: 640});
  await page.getByRole("link", {name: patient.full_name, exact: true}).click();
  await page.getByLabel("Nombre", {exact: true}).focus();

  for (let step = 0; step < 12; step++) {
    const clear = await page.evaluate(() => {
      const focused = document.activeElement;
      const footer = document.querySelector("form .sticky");

      if (!(focused instanceof HTMLElement) || !footer || footer.contains(focused)) return true;
      const header = document.querySelector("body header")!.getBoundingClientRect();
      const field = focused.getBoundingClientRect();

      return field.top >= header.bottom && field.bottom <= footer.getBoundingClientRect().top;
    });

    expect(clear).toBe(true);
    await page.keyboard.press("Tab");
  }
});
