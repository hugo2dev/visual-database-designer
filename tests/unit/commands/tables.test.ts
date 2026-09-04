import { describe, expect, it } from "vitest";

import { applyCommand, CommandError, COMMAND_MESSAGES } from "@/commands";
import { createEmptyProject } from "@/domain";

describe("table commands", () => {
  it("creates a table with a unique default name", () => {
    const empty = createEmptyProject();
    const withOne = applyCommand(empty, { type: "AddTable" });
    const withTwo = applyCommand(withOne, { type: "AddTable" });

    expect(withOne.tables).toHaveLength(1);
    expect(withTwo.tables).toHaveLength(2);
    expect(withOne.tables[0]?.name).toBe("tabla");
    expect(withTwo.tables[1]?.name).toBe("tabla_2");
    expect(withOne.tables[0]?.columns[0]?.name).toBe("id");
  });

  it("does not mutate the original project", () => {
    const project = createEmptyProject();
    applyCommand(project, { type: "AddTable", payload: { name: "users" } });
    expect(project.tables).toHaveLength(0);
  });

  it("duplicates a table with new identifiers and a unique name", () => {
    const withUsers = applyCommand(createEmptyProject(), {
      type: "AddTable",
      payload: { name: "users" },
    });
    const original = withUsers.tables[0];
    expect(original).toBeDefined();
    if (!original) {
      return;
    }

    const duplicated = applyCommand(withUsers, {
      type: "DuplicateTable",
      payload: { tableId: original.id },
    });
    const copy = duplicated.tables[1];

    expect(copy?.name).toBe("users_copia");
    expect(copy?.id).not.toBe(original.id);
    expect(copy?.columns[0]?.id).not.toBe(original.columns[0]?.id);
    expect(copy?.position).toEqual({
      x: original.position.x + 40,
      y: original.position.y + 40,
    });
  });

  it("updates the table color", () => {
    const withUsers = applyCommand(createEmptyProject(), {
      type: "AddTable",
      payload: { name: "users" },
    });
    const table = withUsers.tables[0];
    expect(table).toBeDefined();
    if (!table) {
      return;
    }

    const colored = applyCommand(withUsers, {
      type: "UpdateTable",
      payload: { tableId: table.id, patch: { color: "#0284C7" } },
    });
    expect(colored.tables[0]?.color).toBe("#0284c7");

    const cleared = applyCommand(colored, {
      type: "UpdateTable",
      payload: { tableId: table.id, patch: { color: "" } },
    });
    expect(cleared.tables[0]?.color).toBeUndefined();
  });

  it("deletes a table and its relationships", () => {
    let project = applyCommand(createEmptyProject(), {
      type: "AddTable",
      payload: { name: "users" },
    });
    project = applyCommand(project, {
      type: "AddTable",
      payload: { name: "orders" },
    });
    const users = project.tables[0];
    const orders = project.tables[1];
    expect(users && orders).toBeTruthy();
    if (!users || !orders) {
      return;
    }

    project = applyCommand(project, {
      type: "AddRelationship",
      payload: {
        sourceTableId: orders.id,
        targetTableId: users.id,
        sourceColumnIds: orders.columns[0] ? [orders.columns[0].id] : [],
        targetColumnIds: users.columns[0] ? [users.columns[0].id] : [],
      },
    });

    project = applyCommand(project, {
      type: "DeleteTable",
      payload: { tableId: users.id },
    });

    expect(project.tables.map((table) => table.name)).toEqual(["orders"]);
    expect(project.relationships).toHaveLength(0);
  });

  it("rejects renaming a table to a duplicate name", () => {
    let project = applyCommand(createEmptyProject(), {
      type: "AddTable",
      payload: { name: "users" },
    });
    project = applyCommand(project, {
      type: "AddTable",
      payload: { name: "orders" },
    });
    const orders = project.tables[1];
    expect(orders).toBeDefined();
    if (!orders) {
      return;
    }

    expect(() =>
      applyCommand(project, {
        type: "UpdateTable",
        payload: { tableId: orders.id, patch: { name: "USERS" } },
      }),
    ).toThrow(new CommandError(COMMAND_MESSAGES.duplicateTableName));
  });
});
