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
  const inspector = page.getByTestId("table-inspector");
  const nameInput = inspector.getByLabel("Nombre de la tabla");
  await expect(nameInput).toHaveValue("tabla");
  await nameInput.fill("users");
  await nameInput.blur();
  await expect(page.getByTestId("table-name-input")).toHaveValue("users");
});

test("guarda nombre y tipo al cambiar de tabla sin perder el foco", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Agregar tabla" }).click();

  const inspector = page.getByTestId("table-inspector");
  await inspector.getByLabel("Nombre de la tabla").fill("users");
  await inspector.getByLabel("Nombre", { exact: true }).fill("codigo");
  await inspector.getByRole("combobox", { name: "Tipo" }).click();
  await page.getByRole("option", { name: "INTEGER" }).click();

  await page.getByRole("button", { name: "Agregar tabla" }).click();

  const renamed = page.locator(
    '[data-testid="table-node"][data-table-name="users"]',
  );
  await expect(renamed).toBeVisible();
  await expect(renamed.getByTestId("column-name-input").first()).toHaveValue(
    "codigo",
  );
  await expect(renamed.getByTestId("column-type").first()).toHaveText("INTEGER");
});

test("colorea una tabla desde el inspector", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Agregar tabla" }).click();
  await page.getByTestId("table-color-emerald").click();
  await expect(page.getByTestId("table-node")).toHaveAttribute(
    "data-table-color",
    "#059669",
  );
  await page.getByTestId("table-color-none").click();
  await expect(page.getByTestId("table-node")).toHaveAttribute(
    "data-table-color",
    "",
  );
});
