import { describe, expect, it } from "vitest";

import { applyCommand } from "@/commands";
import { createEmptyProject } from "@/domain";
import { generateSql } from "@/generators";
import { parseSqlSchema, parseSqlType } from "@/lib/sql-import";

describe("parseSqlType", () => {
  it("maps common SQL types to the designer catalog", () => {
    expect(parseSqlType("UUID").dataType).toBe("UUID");
    expect(parseSqlType("VARCHAR(120)").dataType).toBe("VARCHAR");
    expect(parseSqlType("VARCHAR(120)").length).toBe(120);
    expect(parseSqlType("DECIMAL(10, 2)").precision).toBe(10);
    expect(parseSqlType("TINYINT(1)").dataType).toBe("BOOLEAN");
    expect(parseSqlType("SERIAL").autoIncrement).toBe(true);
    expect(parseSqlType("DOUBLE PRECISION").dataType).toBe("DOUBLE");
  });
});

describe("parseSqlSchema", () => {
  it("reads CREATE TABLE and ALTER foreign keys", () => {
    const parsed = parseSqlSchema(`
      CREATE TABLE "users" (
        "id" UUID NOT NULL,
        "email" VARCHAR(255),
        CONSTRAINT "pk_users" PRIMARY KEY ("id")
      );
      CREATE TABLE "orders" (
        "id" UUID NOT NULL,
        "users_id" UUID,
        CONSTRAINT "pk_orders" PRIMARY KEY ("id")
      );
      ALTER TABLE "orders" ADD CONSTRAINT "fk_orders_users_id"
        FOREIGN KEY ("users_id") REFERENCES "users" ("id") ON DELETE CASCADE;
    `);

    expect(parsed.tables.map((table) => table.name)).toEqual(["users", "orders"]);
    expect(parsed.tables[0]?.columns[0]?.primaryKey).toBe(true);
    expect(parsed.foreignKeys).toHaveLength(1);
    expect(parsed.foreignKeys[0]?.parentTable).toBe("users");
    expect(parsed.foreignKeys[0]?.childTable).toBe("orders");
    expect(parsed.foreignKeys[0]?.onDelete).toBe("CASCADE");
  });
});

describe("ImportSchema", () => {
  it("round-trips a generated PostgreSQL script into visible tables", () => {
    let project = applyCommand(createEmptyProject("Tienda"), {
      type: "AddTable",
      payload: { name: "users" },
    });
    project = applyCommand(project, {
      type: "AddTable",
      payload: { name: "orders" },
    });
    const users = project.tables[0];
    const orders = project.tables[1];
    if (!users || !orders) {
      throw new Error("expected tables");
    }
    project = applyCommand(project, {
      type: "AddRelationship",
      payload: {
        sourceTableId: users.id,
        targetTableId: orders.id,
        createForeignKey: true,
        onDelete: "CASCADE",
      },
    });

    const sql = generateSql(project, "postgresql").sql;
    const imported = applyCommand(createEmptyProject("Importado"), {
      type: "ImportSchema",
      payload: { sql, origin: { x: 40, y: 60 } },
    });

    expect(imported.tables.map((table) => table.name).sort()).toEqual([
      "orders",
      "users",
    ]);
    expect(imported.relationships).toHaveLength(1);
    const parent = imported.tables.find((table) => table.name === "users");
    const child = imported.tables.find((table) => table.name === "orders");
    expect(parent && child).toBeTruthy();
    if (!parent || !child) {
      return;
    }
    expect(parent.position.x).toBeLessThan(child.position.x);
  });
});
