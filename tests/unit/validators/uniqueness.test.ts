import { describe, expect, it } from "vitest";

import { createColumn, createEmptyProject, createTable } from "@/domain";
import {
  getDuplicateColumnNames,
  getDuplicateTableNames,
  isColumnNameTaken,
  isTableNameTaken,
} from "@/validators";

describe("duplicate table names", () => {
  it("detects names that differ only by case or surrounding spaces", () => {
    const project = createEmptyProject();
    project.tables.push(
      createTable({ name: "Users" }),
      createTable({ name: " users " }),
    );

    expect(getDuplicateTableNames(project)).toEqual(["users"]);
  });

  it("allows the same name when excluding the table being renamed", () => {
    const table = createTable({ name: "users" });
    const project = createEmptyProject();
    project.tables.push(table);

    expect(isTableNameTaken(project, "USERS", table.id)).toBe(false);
    expect(isTableNameTaken(project, "USERS")).toBe(true);
  });
});

describe("duplicate column names", () => {
  it("detects duplicate column names inside a table", () => {
    const table = createTable({
      name: "users",
      columns: [
        createColumn({ name: "email", dataType: "VARCHAR" }),
        createColumn({ name: "Email", dataType: "VARCHAR" }),
      ],
    });

    expect(getDuplicateColumnNames(table)).toEqual(["email"]);
  });

  it("allows the same column name in different tables", () => {
    const users = createTable({ name: "users" });
    const orders = createTable({ name: "orders" });
    const project = createEmptyProject();
    project.tables.push(users, orders);

    expect(getDuplicateTableNames(project)).toEqual([]);
    expect(getDuplicateColumnNames(users)).toEqual([]);
    expect(getDuplicateColumnNames(orders)).toEqual([]);
  });

  it("allows the current column when checking its own name", () => {
    const email = createColumn({ name: "email" });
    const table = createTable({
      name: "users",
      columns: [email],
    });

    expect(isColumnNameTaken(table, "EMAIL", email.id)).toBe(false);
    expect(isColumnNameTaken(table, "EMAIL")).toBe(true);
  });
});
