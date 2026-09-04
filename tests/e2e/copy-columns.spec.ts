import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.clear();
  });
});

test("la tabla crece al agregar columnas", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Agregar tabla" }).click();

  const table = page.getByTestId("table-node");
  const before = await table.boundingBox();
  expect(before).toBeTruthy();

  const nameInput = page.getByTestId("column-name-input").first();
  await nameInput.click();
  for (let index = 0; index < 8; index += 1) {
    await page.keyboard.press("Enter");
  }

  await expect(page.getByTestId("column-name-input")).toHaveCount(9);
  const after = await table.boundingBox();
  expect(after).toBeTruthy();
  if (!before || !after) {
    return;
  }
  expect(after.height).toBeGreaterThan(before.height + 80);
});

test("copia una columna de una tabla y la pega en otra", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Agregar tabla" }).click();
  await page.getByRole("button", { name: "Agregar tabla" }).click();

  const firstTable = page.locator(
    '[data-testid="table-node"][data-table-name="tabla"]',
  );
  const sourceName = firstTable.getByTestId("column-name-input").first();
  await sourceName.click();
  await sourceName.press("Enter");
  const emailInput = firstTable.getByTestId("column-name-input").nth(1);
  await emailInput.fill("email");
  await emailInput.blur();
  await emailInput.click();
  await page.keyboard.press("Control+c");

  const secondTable = page.locator(
    '[data-testid="table-node"][data-table-name="tabla_2"]',
  );
  await secondTable.getByTestId("table-drag-grip").click({ force: true });
  await page.keyboard.press("Control+v");

  await expect(
    secondTable.getByTestId("column-name-input").nth(1),
  ).toHaveValue("email");
});
