import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.clear();
  });
});

test("edita columnas en el nodo con Enter y Tab", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Agregar tabla" }).click();

  const firstName = page.getByTestId("column-name-input").first();
  await firstName.click();
  await firstName.press("Enter");

  await expect(page.getByTestId("column-name-input")).toHaveCount(2);

  const newName = page.getByTestId("column-name-input").nth(1);
  await expect(newName).toHaveAttribute("data-selected", "true");
  await expect(newName).toBeFocused();
  await expect(newName).toHaveValue("columna");
  await newName.fill("email");
  await newName.press("Tab");

  await expect(page.getByTestId("column-type").nth(1)).toHaveText("TEXT");
  await expect(newName).toHaveValue("email");
  await expect(page.getByTestId("column-name-input").first()).toHaveValue("id");
});
