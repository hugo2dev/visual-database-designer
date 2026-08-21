import { describe, expect, it } from "vitest";

import { VALIDATION_MESSAGES } from "@/validators/messages";
import { columnInspectorSchema, tableInspectorSchema } from "@/validators";

describe("table inspector schema", () => {
  it("accepts a trimmed table name", () => {
    const result = tableInspectorSchema.safeParse({
      name: " users ",
      description: "Cuentas",
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }
    expect(result.data.name).toBe("users");
  });
});

describe("column inspector schema", () => {
  it("parses empty numeric fields as undefined", () => {
    const result = columnInspectorSchema.safeParse({
      name: "email",
      dataType: "VARCHAR",
      length: "255",
      precision: "",
      scale: "",
      primaryKey: false,
      nullable: true,
      unique: true,
      autoIncrement: false,
      defaultValue: "",
      description: "",
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }
    expect(result.data.length).toBe(255);
    expect(result.data.precision).toBeUndefined();
  });

  it("rejects a nullable primary key", () => {
    const result = columnInspectorSchema.safeParse({
      name: "id",
      dataType: "UUID",
      length: "",
      precision: "",
      scale: "",
      primaryKey: true,
      nullable: true,
      unique: false,
      autoIncrement: false,
      defaultValue: "",
      description: "",
    });

    expect(result.success).toBe(false);
    if (result.success) {
      return;
    }
    expect(result.error.issues.map((issue) => issue.message)).toContain(
      VALIDATION_MESSAGES.primaryKeyNotNullable,
    );
  });
});
