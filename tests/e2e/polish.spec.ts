import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.clear();
  });
});

test("abre el tutorial desde la barra", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Tutorial" }).click();
  await expect(page.getByTestId("tutorial-dialog")).toBeVisible();
  await expect(page.getByTestId("tutorial-step-title")).toHaveText(
    "El lienzo es tu mapa",
  );
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByTestId("tutorial-step-title")).toHaveText(
    "Primero, suelta una tabla",
  );
  await page.getByRole("button", { name: "Atrás" }).click();
  await expect(page.getByTestId("tutorial-step-title")).toHaveText(
    "El lienzo es tu mapa",
  );
});

test("cambia el tema visual", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Tema visual" }).click();
  await page.getByRole("menuitem", { name: /Océano/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "ocean");
});

test("pide una tabla antes de exportar la imagen", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("editor-canvas")).toBeVisible();
  await page.getByRole("button", { name: "Exportar imagen" }).click();
  await page.getByRole("menuitem", { name: "PNG para documentos" }).click();
  await expect(page.getByText("Agrega al menos una tabla")).toBeVisible();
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
