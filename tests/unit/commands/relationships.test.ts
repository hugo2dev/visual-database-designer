import { describe, expect, it } from "vitest";

import { applyCommand } from "@/commands";
import { createEmptyProject } from "@/domain";

function projectWithUsersAndOrders() {
  let project = applyCommand(createEmptyProject(), {
    type: "AddTable",
    payload: { name: "users" },
  });
  project = applyCommand(project, {
    type: "AddTable",
    payload: { name: "orders" },
  });
  return project;
}

describe("relationship commands", () => {
  it("creates, updates cardinality, and deletes a relationship", () => {
    let project = projectWithUsersAndOrders();
    const users = project.tables[0];
    const orders = project.tables[1];
    const userId = users?.columns[0]?.id;
    const orderId = orders?.columns[0]?.id;
    expect(users && orders && userId && orderId).toBeTruthy();
    if (!users || !orders || !userId || !orderId) {
      return;
    }

    project = applyCommand(project, {
      type: "AddRelationship",
      payload: {
        sourceTableId: users.id,
        targetTableId: orders.id,
        sourceColumnIds: [userId],
        targetColumnIds: [orderId],
      },
    });

    const created = project.relationships[0];
    expect(created?.kind).toBe("ONE_TO_MANY");
    expect(created).toBeDefined();
    if (!created) {
      return;
    }

    project = applyCommand(project, {
      type: "UpdateRelationship",
      payload: {
        relationshipId: created.id,
        patch: { kind: "ONE_TO_ONE", name: "usuario_pedido" },
      },
    });

    expect(project.relationships[0]?.kind).toBe("ONE_TO_ONE");
    expect(project.relationships[0]?.name).toBe("usuario_pedido");

    project = applyCommand(project, {
      type: "DeleteRelationship",
      payload: { relationshipId: created.id },
    });

    expect(project.relationships).toHaveLength(0);
  });

  it("creates a foreign key column when connecting tables", () => {
    let project = projectWithUsersAndOrders();
    const users = project.tables[0];
    const orders = project.tables[1];
    expect(users && orders).toBeTruthy();
    if (!users || !orders) {
      return;
    }

    project = applyCommand(project, {
      type: "AddRelationship",
      payload: {
        sourceTableId: users.id,
        targetTableId: orders.id,
        createForeignKey: true,
      },
    });

    const ordersNext = project.tables.find((table) => table.id === orders.id);
    const foreignKey = ordersNext?.columns.find(
      (column) => column.name === "users_id",
    );

    expect(foreignKey?.dataType).toBe("UUID");
    expect(foreignKey?.primaryKey).toBe(false);
    expect(project.relationships[0]?.sourceColumnIds[0]).toBe(users.columns[0]?.id);
    expect(project.relationships[0]?.targetColumnIds[0]).toBe(foreignKey?.id);
  });

  it("creates a junction table with both parent foreign keys for many-to-many", () => {
    let project = projectWithUsersAndOrders();
    const users = project.tables[0];
    const orders = project.tables[1];
    expect(users && orders).toBeTruthy();
    if (!users || !orders) {
      return;
    }

    project = applyCommand(project, {
      type: "AddRelationship",
      payload: {
        sourceTableId: users.id,
        targetTableId: orders.id,
        createForeignKey: true,
      },
    });
    const created = project.relationships[0];
    expect(created).toBeDefined();
    if (!created) {
      return;
    }

    project = applyCommand(project, {
      type: "UpdateRelationship",
      payload: {
        relationshipId: created.id,
        patch: { kind: "MANY_TO_MANY" },
      },
    });

    const junction = project.tables.find(
      (table) => table.name === "users_orders",
    );
    const ordersNext = project.tables.find((table) => table.id === orders.id);

    expect(project.tables).toHaveLength(3);
    expect(junction?.columns.map((column) => column.name)).toEqual([
      "id",
      "users_id",
      "orders_id",
    ]);
    expect(ordersNext?.columns.some((column) => column.name === "users_id")).toBe(
      false,
    );
    expect(project.relationships).toHaveLength(2);
    expect(
      project.relationships.every((item) => item.kind === "ONE_TO_MANY"),
    ).toBe(true);
    expect(
      project.relationships.every(
        (item) => item.targetTableId === junction?.id,
      ),
    ).toBe(true);
  });

  it("stores relationship waypoints for a custom path", () => {
    let project = projectWithUsersAndOrders();
    const users = project.tables[0];
    const orders = project.tables[1];
    const userId = users?.columns[0]?.id;
    const orderId = orders?.columns[0]?.id;
    expect(users && orders && userId && orderId).toBeTruthy();
    if (!users || !orders || !userId || !orderId) {
      return;
    }

    project = applyCommand(project, {
      type: "AddRelationship",
      payload: {
        sourceTableId: users.id,
        targetTableId: orders.id,
        sourceColumnIds: [userId],
        targetColumnIds: [orderId],
      },
    });
    const created = project.relationships[0];
    expect(created).toBeDefined();
    if (!created) {
      return;
    }

    project = applyCommand(project, {
      type: "UpdateRelationship",
      payload: {
        relationshipId: created.id,
        patch: { waypoints: [{ x: 120, y: 80 }] },
      },
    });

    expect(project.relationships[0]?.waypoints).toEqual([{ x: 120, y: 80 }]);
  });
});
