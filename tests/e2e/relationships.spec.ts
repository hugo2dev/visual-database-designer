import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.clear();
  });
});

test("crea una relación arrastrando handles de columna", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Agregar tabla" }).click();
  await page.getByRole("button", { name: "Agregar tabla" }).click();

  const sourceHandle = page.locator(
    '[data-handle-table="tabla"][data-handle-kind="source"][data-handle-column="id"]',
  );
  const targetHandle = page.locator(
    '[data-handle-table="tabla_2"][data-handle-kind="target"][data-handle-column="id"]',
  );

  await expect(sourceHandle).toBeVisible();
  await expect(targetHandle).toBeVisible();
  await sourceHandle.dragTo(targetHandle);

  await expect(page.getByTestId("relationship-edge-label")).toHaveText("1:N");
  await expect(page.getByTestId("relationship-inspector")).toBeVisible();
  await expect(page.getByText("tabla.id → tabla_2.id", { exact: false })).toBeVisible();
});

test("permite doblar una relación arrastrando su etiqueta", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Agregar tabla" }).click();
  await page.getByRole("button", { name: "Agregar tabla" }).click();

  await page
    .locator('[data-handle-table="tabla"][data-handle-kind="source"][data-handle-column="id"]')
    .dragTo(
      page.locator(
        '[data-handle-table="tabla_2"][data-handle-kind="target"][data-handle-column="id"]',
      ),
    );

  const label = page.getByTestId("relationship-edge-label");
  const before = await label.boundingBox();
  expect(before).toBeTruthy();
  if (!before) {
    return;
  }

  await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2);
  await page.mouse.down();
  await page.mouse.move(before.x + 90, before.y + 70, { steps: 8 });
  await page.mouse.up();

  const after = await label.boundingBox();
  expect(after).toBeTruthy();
  if (!after) {
    return;
  }
  expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeGreaterThan(20);
});

test("crea la columna FK al unir tablas y permite cambiar la cardinalidad", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Agregar tabla" }).click();
  await page.getByRole("button", { name: "Agregar tabla" }).click();

  const sourceHandle = page.locator(
    '[data-handle-table="tabla"][data-handle-kind="table-source"]',
  );
  const targetHandle = page.locator(
    '[data-handle-table="tabla_2"][data-handle-kind="table-target"]',
  );

  await sourceHandle.dragTo(targetHandle);

  await expect(
    page.getByTestId("table-node").nth(1).getByTestId("column-name-input").nth(1),
  ).toHaveValue("tabla_id");
  await expect(page.getByTestId("relationship-edge-label")).toHaveText("1:N");
  await page.getByRole("button", { name: "1:1" }).click();
  await expect(page.getByTestId("relationship-edge-label")).toHaveText("1:1");
});

test("crea una tabla puente al cambiar la relación a muchos a muchos", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Agregar tabla" }).click();
  await page.getByRole("button", { name: "Agregar tabla" }).click();

  await page
    .locator('[data-handle-table="tabla"][data-handle-kind="table-source"]')
    .dragTo(
      page.locator(
        '[data-handle-table="tabla_2"][data-handle-kind="table-target"]',
      ),
    );

  await page.getByRole("button", { name: "N:N" }).click();

  await expect(page.getByTestId("table-node")).toHaveCount(3);
  const junction = page.getByTestId("table-node").filter({ hasText: "tabla_tabla_2" });
  await expect(junction).toBeVisible();
  await expect(junction.getByTestId("column-name-input").nth(1)).toHaveValue(
    "tabla_id",
  );
  await expect(junction.getByTestId("column-name-input").nth(2)).toHaveValue(
    "tabla_2_id",
  );
});
