import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.clear();
  });
});

test("crea un contenedor sin ocultar las tablas", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Agregar tabla" }).click();
  await expect(page.getByTestId("table-node")).toBeVisible();
  await page.getByRole("button", { name: "Encapsular" }).click();
  await expect(page.getByTestId("table-group")).toBeVisible();
  await expect(page.getByTestId("table-node")).toBeVisible();
  await expect(page.getByTestId("layers-panel")).toBeVisible();
  await expect(page.getByTestId("layer-group")).toContainText("unidad");
});

test("mueve una tabla a una unidad desde capas", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Agregar tabla" }).click();
  await page.getByRole("button", { name: "Encapsular" }).click();
  const tableLayer = page.getByTestId("layer-ungrouped").getByTestId("layer-table");
  await expect(tableLayer).toBeVisible();
  await tableLayer.click();
  await page.getByTestId("move-to-group").click();
  await expect(
    page.getByTestId("layer-ungrouped").getByTestId("layer-table"),
  ).toHaveCount(0);
  await expect(page.getByTestId("layer-table")).toHaveText("tabla");
});
