import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.clear();
  });
});

test("crea una tabla en el centro de la vista", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("editor-canvas")).toBeVisible();
  await page.getByRole("button", { name: "Agregar tabla" }).click();
  await expect(page.getByTestId("table-node")).toBeVisible();
  await expect(page.getByTestId("table-name-input")).toHaveValue("tabla");
  await expect(page.getByTestId("column-name-input").first()).toHaveValue("id");

  const canvasBox = await page.getByTestId("editor-canvas").boundingBox();
  const tableBox = await page.getByTestId("table-node").boundingBox();
  expect(canvasBox).toBeTruthy();
  expect(tableBox).toBeTruthy();
  if (!canvasBox || !tableBox) {
    return;
  }

  const canvasCenterX = canvasBox.x + canvasBox.width / 2;
  const canvasCenterY = canvasBox.y + canvasBox.height / 2;
  const tableCenterX = tableBox.x + tableBox.width / 2;
  const tableCenterY = tableBox.y + tableBox.height / 2;

  expect(Math.abs(tableCenterX - canvasCenterX)).toBeLessThan(90);
  expect(Math.abs(tableCenterY - canvasCenterY)).toBeLessThan(90);
});
