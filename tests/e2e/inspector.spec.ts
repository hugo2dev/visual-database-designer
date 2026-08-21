import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.clear();
  });
});

test("edita el nombre de una tabla desde el inspector", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Agregar tabla" }).click();
  await expect(page.getByTestId("table-inspector")).toBeVisible();
  const nameInput = page.getByLabel("Nombre de la tabla");
  await expect(nameInput).toHaveValue("tabla");
  await nameInput.fill("users");
  await nameInput.blur();
  await expect(page.getByTestId("table-node")).toContainText("users");
});
