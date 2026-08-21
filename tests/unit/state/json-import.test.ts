import { beforeEach, describe, expect, it } from "vitest";

import { applyCommand } from "@/commands";
import { createEmptyProject } from "@/domain";
import { JSON_IO_MESSAGES, projectToJson } from "@/lib/json-io";
import { saveProjectToStorage } from "@/state/persistence";
import {
  createInitialEditorState,
  useEditorStore,
} from "@/state/project-store";

function createMemoryStorage(): Storage {
  const data = new Map<string, string>();

  return {
    get length() {
      return data.size;
    },
    clear() {
      data.clear();
    },
    getItem(key) {
      return data.get(key) ?? null;
    },
    key(index) {
      return [...data.keys()][index] ?? null;
    },
    removeItem(key) {
      data.delete(key);
    },
    setItem(key, value) {
      data.set(key, value);
    },
  };
}

describe("store JSON import and hydration", () => {
  beforeEach(() => {
    useEditorStore.setState(createInitialEditorState());
  });

  it("imports a JSON project and keeps the previous one in undo history", () => {
    useEditorStore.getState().dispatch({
      type: "AddTable",
      payload: { name: "local" },
    });

    const incoming = applyCommand(createEmptyProject("Importado"), {
      type: "AddTable",
      payload: { name: "users" },
    });
    const result = useEditorStore.getState().importJson(projectToJson(incoming));

    expect(result.ok).toBe(true);
    expect(useEditorStore.getState().project.name).toBe("Importado");
    expect(useEditorStore.getState().project.tables[0]?.name).toBe("users");

    useEditorStore.getState().undo();
    expect(useEditorStore.getState().project.tables[0]?.name).toBe("local");
  });

  it("does not change state when the JSON is invalid", () => {
    const before = useEditorStore.getState().project;
    const result = useEditorStore.getState().importJson("{ broken");

    expect(result).toEqual({
      ok: false,
      message: JSON_IO_MESSAGES.corrupt,
    });
    expect(useEditorStore.getState().project).toBe(before);
  });

  it("hydrates the store from storage", () => {
    const storage = createMemoryStorage();
    const stored = applyCommand(createEmptyProject("Guardado"), {
      type: "AddTable",
      payload: { name: "clients" },
    });
    saveProjectToStorage(stored, storage);

    expect(useEditorStore.getState().hydrateFromStorage(storage)).toBe(true);
    expect(useEditorStore.getState().project.name).toBe("Guardado");
    expect(useEditorStore.getState().past).toHaveLength(0);
  });

  it("exports the current project as JSON", () => {
    useEditorStore.getState().dispatch({
      type: "RenameProject",
      payload: { name: "Exportable" },
    });
    const json = useEditorStore.getState().exportJson();
    expect(json).toContain("Exportable");
  });
});
