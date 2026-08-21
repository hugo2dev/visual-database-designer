import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.clear();
  });
});

test("deshace la última tabla con Ctrl+Z", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Agregar tabla" }).click();
  await expect(page.getByTestId("table-node")).toBeVisible();
  await page.keyboard.press("Control+z");
  await expect(page.getByTestId("table-node")).toHaveCount(0);
});

test("exporta el proyecto como JSON", async ({ page }) => {
  await page.goto("/");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar JSON" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.vdd\.json$/);
});

test("exporta SQL de PostgreSQL", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Agregar tabla" }).click();
  await page.getByRole("button", { name: "Exportar SQL" }).click();
  await page.getByRole("menuitem", { name: "PostgreSQL" }).click();
  await expect(page.getByTestId("sql-export-preview")).toContainText(
    'CREATE TABLE "tabla"',
  );
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Descargar .sql" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.postgresql\.sql$/);
});
