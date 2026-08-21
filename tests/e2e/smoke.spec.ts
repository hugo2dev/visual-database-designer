import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.clear();
  });
});

test("muestra el nombre de la aplicación", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Visual Database Designer" }),
  ).toBeVisible();
});
