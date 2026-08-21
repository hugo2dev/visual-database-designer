import { describe, expect, it } from "vitest";

import { createColumn } from "@/domain";
import { getColumnInvariantIssues, VALIDATION_MESSAGES } from "@/validators";

describe("column invariants", () => {
  it("rejects a nullable primary key", () => {
    const column = createColumn({
      name: "id",
      dataType: "UUID",
      primaryKey: true,
      nullable: true,
    });

    expect(getColumnInvariantIssues(column)).toContainEqual({
      path: ["nullable"],
      message: VALIDATION_MESSAGES.primaryKeyNotNullable,
    });
  });

  it("rejects autoincrement on non-integer types", () => {
    const column = createColumn({
      name: "code",
      dataType: "VARCHAR",
      autoIncrement: true,
    });

    expect(getColumnInvariantIssues(column)).toContainEqual({
      path: ["autoIncrement"],
      message: VALIDATION_MESSAGES.autoIncrementIntegerOnly,
    });
  });

  it("allows autoincrement on integer types", () => {
    const column = createColumn({
      name: "id",
      dataType: "INTEGER",
      primaryKey: true,
      autoIncrement: true,
    });

    expect(getColumnInvariantIssues(column)).toEqual([]);
  });

  it("rejects length on types that do not support it", () => {
    const column = createColumn({
      name: "id",
      dataType: "INTEGER",
      length: 11,
    });

    expect(getColumnInvariantIssues(column)).toContainEqual({
      path: ["length"],
      message: VALIDATION_MESSAGES.lengthNotAllowed,
    });
  });

  it("rejects scale greater than precision", () => {
    const column = createColumn({
      name: "amount",
      dataType: "DECIMAL",
      precision: 5,
      scale: 8,
    });

    expect(getColumnInvariantIssues(column)).toContainEqual({
      path: ["scale"],
      message: VALIDATION_MESSAGES.scaleGreaterThanPrecision,
    });
  });
});
