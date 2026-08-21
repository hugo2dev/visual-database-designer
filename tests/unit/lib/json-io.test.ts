import { describe, expect, it } from "vitest";

import { applyCommand } from "@/commands";
import { createEmptyProject } from "@/domain";
import {
  JSON_IO_MESSAGES,
  projectFromJson,
  projectToJson,
  suggestedExportFilename,
} from "@/lib/json-io";

function projectWithUsers() {
  return applyCommand(createEmptyProject("Tienda"), {
    type: "AddTable",
    payload: { name: "users" },
  });
}

describe("JSON import and export", () => {
  it("round-trips a valid project", () => {
    const project = projectWithUsers();
    const json = projectToJson(project);
    const result = projectFromJson(json);

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.project.id).toBe(project.id);
    expect(result.project.tables[0]?.name).toBe("users");
    expect(result.project.tables[0]?.columns[0]?.name).toBe("id");
  });

  it("rejects corrupted JSON", () => {
    const result = projectFromJson("{ not-json");

    expect(result).toEqual({
      ok: false,
      message: JSON_IO_MESSAGES.corrupt,
    });
  });

  it("rejects JSON that is not a version 1 project", () => {
    const project = projectWithUsers();
    const invalid = JSON.stringify({ ...project, version: 2 });
    const result = projectFromJson(invalid);

    expect(result).toEqual({
      ok: false,
      message: JSON_IO_MESSAGES.invalid,
    });
  });

  it("rejects a project with duplicate table names", () => {
    const project = projectWithUsers();
    const firstTable = project.tables[0];
    expect(firstTable).toBeDefined();
    if (!firstTable) {
      return;
    }

    const invalid = {
      ...project,
      tables: [firstTable, { ...firstTable, id: crypto.randomUUID() }],
    };
    const result = projectFromJson(JSON.stringify(invalid));

    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(result.message).toBe(JSON_IO_MESSAGES.invalid);
  });

  it("builds a download filename from the project name", () => {
    expect(suggestedExportFilename(createEmptyProject("Mi Tienda"))).toBe(
      "mi-tienda.vdd.json",
    );
  });
});
