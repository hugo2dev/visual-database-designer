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
    '[data-handle-table="tabla"][data-handle-kind="source"][data-handle-column="id"][data-handle-side="right"]',
  );
  const targetHandle = page.locator(
    '[data-handle-table="tabla_2"][data-handle-kind="source"][data-handle-column="id"][data-handle-side="left"]',
  );

  await expect(sourceHandle).toBeVisible();
  await expect(targetHandle).toBeVisible();
  await sourceHandle.dragTo(targetHandle, { force: true });

  await expect(page.getByTestId("relationship-edge-label")).toHaveText("1:N");
  await expect(page.getByTestId("relationship-inspector")).toBeVisible();
  await expect(page.getByText("tabla.id → tabla_2.id", { exact: false })).toBeVisible();
});

test("reacomoda la relación al mover una tabla", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Agregar tabla" }).click();
  await page.getByRole("button", { name: "Agregar tabla" }).click();

  await page
    .locator(
      '[data-handle-table="tabla"][data-handle-kind="source"][data-handle-column="id"][data-handle-side="right"]',
    )
    .dragTo(
      page.locator(
        '[data-handle-table="tabla_2"][data-handle-kind="source"][data-handle-column="id"][data-handle-side="left"]',
      ),
      { force: true },
    );

  const label = page.getByTestId("relationship-edge-label");
  await expect(label).toBeVisible();
  const before = await label.boundingBox();
  expect(before).toBeTruthy();

  const secondTable = page.getByTestId("table-node").nth(1).locator(
    '[data-testid="table-drag-grip"]',
  );
  const tableBox = await secondTable.boundingBox();
  expect(tableBox).toBeTruthy();
  if (!before || !tableBox) {
    return;
  }

  await page.mouse.move(tableBox.x + tableBox.width / 2, tableBox.y + tableBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(tableBox.x + 180, tableBox.y + 140, { steps: 10 });
  await page.mouse.up();

  await expect(label).toBeVisible();
  const after = await label.boundingBox();
  expect(after).toBeTruthy();
  if (!after) {
    return;
  }
  const moved =
    Math.hypot(after.x - before.x, after.y - before.y) > 20;
  expect(moved).toBe(true);
});

test("crea la columna FK al unir tablas y permite cambiar la cardinalidad", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Agregar tabla" }).click();
  await page.getByRole("button", { name: "Agregar tabla" }).click();

  const sourceHandle = page.locator(
    '[data-handle-table="tabla"][data-handle-kind="table-source"][data-handle-side="right"]',
  );
  const targetHandle = page.locator(
    '[data-handle-table="tabla_2"][data-handle-kind="table-source"][data-handle-side="left"]',
  );

  await sourceHandle.dragTo(targetHandle);

  await expect(
    page.getByTestId("table-node").first().getByTestId("column-name-input").nth(1),
  ).toHaveValue("tabla_2_id");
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
    .locator(
      '[data-handle-table="tabla"][data-handle-kind="table-source"][data-handle-side="right"]',
    )
    .dragTo(
      page.locator(
        '[data-handle-table="tabla_2"][data-handle-kind="table-source"][data-handle-side="left"]',
      ),
    );

  await page.getByRole("button", { name: "N:N" }).click();

  await expect(page.getByTestId("table-node")).toHaveCount(3);
  const junction = page.locator(
    '[data-testid="table-node"][data-table-name="tabla_2_tabla"]',
  );
  await expect(junction).toBeVisible();
  await expect(junction.getByTestId("column-name-input").nth(1)).toHaveValue(
    "tabla_2_id",
  );
  await expect(junction.getByTestId("column-name-input").nth(2)).toHaveValue(
    "tabla_id",
  );
});

test("crea la FK en la tabla de origen al conectar desde la izquierda", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Agregar tabla" }).click();
  await page.getByRole("button", { name: "Agregar tabla" }).click();

  await page
    .locator(
      '[data-handle-table="tabla"][data-handle-kind="table-source"][data-handle-side="left"]',
    )
    .dragTo(
      page.locator(
        '[data-handle-table="tabla_2"][data-handle-kind="table-source"][data-handle-side="right"]',
      ),
    );

  await expect(
    page.getByTestId("table-node").first().getByTestId("column-name-input").nth(1),
  ).toHaveValue("tabla_2_id");
  await expect(page.getByTestId("relationship-edge-label")).toHaveText("1:N");
});
