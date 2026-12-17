import AxeBuilder from "@axe-core/playwright";
import {test, expect, type Page} from "@playwright/test";

import {mockSupabase, patient, signIn} from "./support";

const patients = [
  patient,
  {
    ...patient,
    id: "c507b775-00d5-49ba-9a0d-46823d0f2c74",
    full_name: "María González",
    health_insurance: "OSDE",
    health_insurance_id: "osde",
  },
  {
    ...patient,
    id: "e1f0a4b4-1e0a-4b8a-9d61-2c7f3c4f5a01",
    full_name: "Álvaro Zapata",
    health_insurance: "IOMA",
    health_insurance_id: "ioma",
    secondary_health_insurance: "OSDE",
    secondary_health_insurance_id: "osde",
    secondary_health_insurance_code: "VF",
  },
];

async function expectNoViolations(page: Page, view: string) {
  const {violations} = await new AxeBuilder({page})
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const summary = violations.map(
    ({id, nodes}) => `${view}: ${id} at ${nodes.map((node) => node.target.join(" ")).join(", ")}`,
  );

  expect(summary).toEqual([]);
}

for (const colorScheme of ["light", "dark"] as const) {
  for (const width of [360, 1280]) {
    test.describe(`${colorScheme} at ${width}px`, () => {
      test.beforeEach(async ({page}) => {
        await page.emulateMedia({colorScheme, reducedMotion: "reduce"});
        await page.setViewportSize({width, height: width < 640 ? 640 : 800});
      });

      test("every view with patients has no WCAG A or AA violations", async ({page, context}) => {
        await mockSupabase(context, {list: () => patients, save: () => {}});
        await page.goto("/login");
        await expect(page.getByRole("heading", {name: "Iniciar sesión"})).toBeVisible();
        await expectNoViolations(page, "login");

        await signIn(page, context);
        await expect(page.getByRole("link", {name: "María González"})).toBeVisible();
        await expectNoViolations(page, "patient list");

        await page
          .getByRole("searchbox", {name: "Buscar pacientes por nombre u obra social"})
          .fill("sin coincidencias");
        await expect(page.getByRole("heading", {name: "No encontramos pacientes"})).toBeVisible();
        await expectNoViolations(page, "search without results");

        await page.goto("/patient/new");
        await expect(page.getByRole("heading", {name: "Nuevo paciente"})).toBeVisible();
        await expectNoViolations(page, "new patient");

        await page.goto(`/patient/${patients[2].id}`);
        const coverage = page
          .getByRole("group", {name: "Cobertura principal"})
          .getByRole("combobox", {name: "Obra social o prepaga"});

        await coverage.click();
        await coverage.press("ArrowDown");
        await expect(page.getByRole("listbox", {name: "Coberturas de salud"})).toBeVisible();
        await expectNoViolations(page, "patient with open coverage list");

        await page.goto("/admin");
        await expect(page.getByRole("heading", {name: "Configuración"})).toBeVisible();
        await expectNoViolations(page, "admin");
      });

      test("the empty patient list has no WCAG A or AA violations", async ({page, context}) => {
        await mockSupabase(context, {list: () => []});
        await signIn(page, context);
        await expect(
          page.getByRole("heading", {name: "No hay pacientes registrados"}),
        ).toBeVisible();
        await expectNoViolations(page, "empty list");
      });
    });
  }
}
