import {test, expect, type Locator} from "@playwright/test";

import {mockSupabase, patient, signIn} from "./support";

async function box(locator: Locator) {
  const bounds = await locator.boundingBox();

  if (!bounds) throw new Error("Element is not visible");

  return bounds;
}

function intersects(a: Awaited<ReturnType<typeof box>>, b: Awaited<ReturnType<typeof box>>) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

for (const viewport of [
  {width: 360, height: 640},
  {width: 1280, height: 800},
]) {
  test(`coverage suggestions stay under their input at ${viewport.width}px`, async ({
    page,
    context,
  }) => {
    await mockSupabase(context, {list: () => [patient], save: () => {}});
    await page.setViewportSize(viewport);
    await signIn(page, context);
    await page.getByRole("link", {name: patient.full_name, exact: true}).click();

    const primary = page.getByRole("group", {name: "Cobertura principal"});
    const input = primary.getByRole("combobox", {name: "Obra social o prepaga"});
    const code = primary.getByLabel("Código adicional");
    const list = page.getByRole("listbox", {name: "Coberturas de salud"});
    const save = page.getByRole("button", {name: "Guardar", exact: true});

    await input.focus();
    await expect(input).toHaveAttribute("aria-expanded", "false");
    await expect(list).toHaveCount(0);

    await input.pressSequentially("osde");
    await expect(list).toBeVisible();
    await expect(input).toHaveAttribute("aria-expanded", "true");
    await expect(primary.getByRole("status")).toContainText("coincidencia");

    const listBox = await box(list);
    const inputBox = await box(input);

    expect(intersects(listBox, inputBox)).toBe(false);
    expect(intersects(listBox, await box(code))).toBe(false);
    expect(listBox.y).toBeGreaterThanOrEqual(inputBox.y + inputBox.height);
    expect(listBox.x).toBeGreaterThanOrEqual(0);
    expect(listBox.x + listBox.width).toBeLessThanOrEqual(viewport.width);
    expect(listBox.y + listBox.height).toBeLessThanOrEqual((await box(save)).y);

    await input.press("ArrowDown");
    const first = list.getByRole("option").first();
    const firstName = (await first.locator("span.font-medium").textContent()) ?? "";

    await expect(first).toHaveAttribute("aria-selected", "true");
    await expect(input).toHaveAttribute("aria-activedescendant", (await first.getAttribute("id"))!);
    await input.press("Enter");
    await expect(list).toHaveCount(0);
    await expect(input).toHaveValue(firstName);
    await expect(primary.getByRole("status")).toHaveText(`Cobertura seleccionada: ${firstName}.`);

    await input.press("ArrowDown");
    await expect(list).toBeVisible();
    await expect(list.getByRole("option", {name: firstName})).toBeVisible();
    await input.press("Escape");
    await expect(list).toHaveCount(0);
    await expect(input).toHaveValue(firstName);
    await input.press("Escape");
    await expect(input).toHaveValue("");

    await primary.getByRole("button", {name: "Coberturas"}).click();
    await expect(list).toBeVisible();
    await expect(input).toBeFocused();
  });
}
