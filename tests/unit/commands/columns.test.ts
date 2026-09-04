import { describe, expect, it } from "vitest";

import { applyCommand } from "@/commands";
import { createEmptyProject } from "@/domain";

function projectWithUsers() {
  return applyCommand(createEmptyProject(), {
    type: "AddTable",
    payload: { name: "users" },
  });
}

describe("column commands", () => {
  it("adds a column with a unique name", () => {
    const withTable = projectWithUsers();
    const table = withTable.tables[0];
    expect(table).toBeDefined();
    if (!table) {
      return;
    }

    const withEmail = applyCommand(withTable, {
      type: "AddColumn",
      payload: {
        tableId: table.id,
        column: { name: "email", dataType: "VARCHAR" },
      },
    });
    const withEmailAgain = applyCommand(withEmail, {
      type: "AddColumn",
      payload: {
        tableId: table.id,
        column: { name: "email", dataType: "VARCHAR" },
      },
    });

    expect(withEmail.tables[0]?.columns.map((column) => column.name)).toEqual([
      "id",
      "email",
    ]);
    expect(
      withEmailAgain.tables[0]?.columns.map((column) => column.name),
    ).toEqual(["id", "email", "email_2"]);
  });

  it("deletes a column without mutating the previous project", () => {
    const withTable = projectWithUsers();
    const table = withTable.tables[0];
    expect(table).toBeDefined();
    if (!table) {
      return;
    }

    const withEmail = applyCommand(withTable, {
      type: "AddColumn",
      payload: {
        tableId: table.id,
        column: { name: "email" },
      },
    });
    const email = withEmail.tables[0]?.columns[1];
    expect(email).toBeDefined();
    if (!email) {
      return;
    }

    const withoutEmail = applyCommand(withEmail, {
      type: "DeleteColumn",
      payload: { tableId: table.id, columnId: email.id },
    });

    expect(withEmail.tables[0]?.columns).toHaveLength(2);
    expect(withoutEmail.tables[0]?.columns.map((column) => column.name)).toEqual(
      ["id"],
    );
  });

  it("reorders columns", () => {
    const withTable = projectWithUsers();
    const table = withTable.tables[0];
    expect(table).toBeDefined();
    if (!table) {
      return;
    }

    const withEmail = applyCommand(withTable, {
      type: "AddColumn",
      payload: { tableId: table.id, column: { name: "email" } },
    });
    const columns = withEmail.tables[0]?.columns;
    expect(columns).toHaveLength(2);
    if (!columns || columns.length < 2) {
      return;
    }
    const first = columns[0];
    const second = columns[1];
    if (!first || !second) {
      return;
    }

    const reordered = applyCommand(withEmail, {
      type: "ReorderColumns",
      payload: {
        tableId: table.id,
        columnIds: [second.id, first.id],
      },
    });

    expect(reordered.tables[0]?.columns.map((column) => column.name)).toEqual([
      "email",
      "id",
    ]);
  });

  it("pastes several columns into another table with unique names", () => {
    const users = projectWithUsers();
    const usersTable = users.tables[0];
    expect(usersTable).toBeDefined();
    if (!usersTable) {
      return;
    }

    const usersWithEmail = applyCommand(users, {
      type: "AddColumn",
      payload: {
        tableId: usersTable.id,
        column: { name: "email", dataType: "VARCHAR" },
      },
    });
    const source = usersWithEmail.tables[0];
    const orders = applyCommand(usersWithEmail, {
      type: "AddTable",
      payload: { name: "orders" },
    });
    const ordersTable = orders.tables[1];
    expect(source).toBeDefined();
    expect(ordersTable).toBeDefined();
    if (!source || !ordersTable) {
      return;
    }

    const pasted = applyCommand(orders, {
      type: "AddColumns",
      payload: {
        tableId: ordersTable.id,
        columns: source.columns.map((column) => ({
          name: column.name,
          dataType: column.dataType,
        })),
      },
    });

    expect(pasted.tables[1]?.columns.map((column) => column.name)).toEqual([
      "id",
      "id_2",
      "email",
    ]);
  });
});
