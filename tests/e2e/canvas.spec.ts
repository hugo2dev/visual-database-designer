import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.clear();
  });
});

test("crea una tabla en el lienzo", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("editor-canvas")).toBeVisible();
  await page.getByRole("button", { name: "Agregar tabla" }).click();
  await expect(page.getByTestId("table-node")).toBeVisible();
  await expect(page.getByTestId("table-node")).toContainText("tabla");
  await expect(page.getByTestId("column-name-input").first()).toHaveValue("id");
});
