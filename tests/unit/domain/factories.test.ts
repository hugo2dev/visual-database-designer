import { describe, expect, it } from "vitest";

import {
  createColumn,
  createEmptyProject,
  createId,
  createRelationship,
  createTable,
  PROJECT_DOCUMENT_VERSION,
} from "@/domain";
import { databaseProjectSchema } from "@/validators";

describe("createId", () => {
  it("returns a UUID v4", () => {
    expect(createId()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });
});

describe("createEmptyProject", () => {
  it("creates a version 1 project without tables", () => {
    const project = createEmptyProject("Acme");

    expect(project.version).toBe(PROJECT_DOCUMENT_VERSION);
    expect(project.name).toBe("Acme");
    expect(project.tables).toEqual([]);
    expect(project.relationships).toEqual([]);
    expect(project.groups).toEqual([]);
    expect(databaseProjectSchema.safeParse(project).success).toBe(true);
  });
});

describe("createTable", () => {
  it("adds a UUID primary key column by default", () => {
    const table = createTable({ name: "users" });
    const idColumn = table.columns[0];

    expect(table.name).toBe("users");
    expect(idColumn?.name).toBe("id");
    expect(idColumn?.dataType).toBe("UUID");
    expect(idColumn?.primaryKey).toBe(true);
    expect(idColumn?.nullable).toBe(false);
  });
});

describe("createColumn", () => {
  it("defaults VARCHAR length to 255", () => {
    const column = createColumn({ name: "email" });

    expect(column.dataType).toBe("VARCHAR");
    expect(column.length).toBe(255);
    expect(column.nullable).toBe(true);
  });

  it("forces nullable false when primaryKey is omitted as true", () => {
    const column = createColumn({
      name: "id",
      dataType: "INTEGER",
      primaryKey: true,
    });

    expect(column.nullable).toBe(false);
  });
});

describe("createRelationship", () => {
  it("defaults to ONE_TO_MANY", () => {
    const source = createTable({ name: "orders" });
    const target = createTable({ name: "customers" });
    const sourceColumn = source.columns[0];
    const targetColumn = target.columns[0];

    expect(sourceColumn).toBeDefined();
    expect(targetColumn).toBeDefined();

    const relationship = createRelationship({
      sourceTableId: source.id,
      targetTableId: target.id,
      sourceColumnIds: sourceColumn ? [sourceColumn.id] : [],
      targetColumnIds: targetColumn ? [targetColumn.id] : [],
    });

    expect(relationship.kind).toBe("ONE_TO_MANY");
  });
});
