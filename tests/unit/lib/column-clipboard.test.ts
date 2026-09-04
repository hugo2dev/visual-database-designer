import { describe, expect, it } from "vitest";

import { createColumn } from "@/domain";
import {
  getCopiedColumns,
  parseCopiedColumns,
  serializeCopiedColumns,
  setCopiedColumns,
} from "@/lib/column-clipboard";

describe("column clipboard", () => {
  it("serializes and restores copied columns without ids", () => {
    const email = createColumn({ name: "email", dataType: "VARCHAR" });
    setCopiedColumns([email]);

    const parsed = parseCopiedColumns(serializeCopiedColumns());
    expect(parsed).toEqual([
      {
        name: "email",
        dataType: "VARCHAR",
        primaryKey: false,
        nullable: true,
        unique: false,
        autoIncrement: false,
        length: 255,
      },
    ]);
    expect(getCopiedColumns()[0]).not.toHaveProperty("id");
  });

  it("rejects unrelated clipboard text", () => {
    expect(parseCopiedColumns("hola")).toBeNull();
    expect(parseCopiedColumns(JSON.stringify({ kind: "other" }))).toBeNull();
  });
});
