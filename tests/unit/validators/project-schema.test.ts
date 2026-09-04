import { describe, expect, it } from "vitest";

import {
  createColumn,
  createEmptyProject,
  createRelationship,
  createTable,
} from "@/domain";
import {
  databaseColumnSchema,
  databaseProjectSchema,
  VALIDATION_MESSAGES,
} from "@/validators";

describe("project schema", () => {
  it("accepts a factory-built project with related tables", () => {
    const customers = createTable({ name: "customers" });
    const orders = createTable({
      name: "orders",
      columns: [
        createColumn({
          name: "id",
          dataType: "UUID",
          primaryKey: true,
        }),
        createColumn({
          name: "customer_id",
          dataType: "UUID",
          nullable: false,
        }),
      ],
    });
    const customerId = customers.columns[0];
    const orderCustomerId = orders.columns[1];

    expect(customerId).toBeDefined();
    expect(orderCustomerId).toBeDefined();

    const project = createEmptyProject("Tienda");
    project.tables.push(customers, orders);
    project.relationships.push(
      createRelationship({
        sourceTableId: orders.id,
        targetTableId: customers.id,
        sourceColumnIds: orderCustomerId ? [orderCustomerId.id] : [],
        targetColumnIds: customerId ? [customerId.id] : [],
      }),
    );

    const result = databaseProjectSchema.safeParse(project);
    expect(result.success).toBe(true);
  });

  it("rejects duplicate table names", () => {
    const project = createEmptyProject();
    project.tables.push(
      createTable({ name: "users" }),
      createTable({ name: "USERS" }),
    );

    const result = databaseProjectSchema.safeParse(project);
    expect(result.success).toBe(false);
    if (result.success) {
      return;
    }
    expect(result.error.issues.map((issue) => issue.message)).toContain(
      VALIDATION_MESSAGES.duplicateTableName,
    );
  });

  it("rejects a relationship that points to a missing table", () => {
    const users = createTable({ name: "users" });
    const project = createEmptyProject();
    project.tables.push(users);
    project.relationships.push(
      createRelationship({
        sourceTableId: users.id,
        targetTableId: crypto.randomUUID(),
        sourceColumnIds: users.columns[0] ? [users.columns[0].id] : [],
        targetColumnIds: [crypto.randomUUID()],
      }),
    );

    const result = databaseProjectSchema.safeParse(project);
    expect(result.success).toBe(false);
    if (result.success) {
      return;
    }
    expect(result.error.issues.map((issue) => issue.message)).toContain(
      VALIDATION_MESSAGES.missingRelationshipTable,
    );
  });

  it("defaults missing groups to an empty list", () => {
    const project = createEmptyProject("Tienda");
    const { groups: _groups, ...withoutGroups } = project;
    const result = databaseProjectSchema.safeParse(withoutGroups);
    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }
    expect(result.data.groups).toEqual([]);
  });
});

describe("column schema", () => {
  it("rejects an invalid document version through the project schema", () => {
    const project = createEmptyProject();
    const invalid = {
      ...project,
      version: 2,
    };

    expect(databaseProjectSchema.safeParse(invalid).success).toBe(false);
  });

  it("parses a valid VARCHAR column", () => {
    const column = createColumn({ name: "email" });
    expect(databaseColumnSchema.safeParse(column).success).toBe(true);
  });
});
