import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { applyCommand } from "@/commands";
import { createEmptyProject } from "@/domain";
import {
  AUTOSAVE_DELAY_MS,
  PROJECT_STORAGE_KEY,
  createDebouncedAutosave,
  loadProjectFromStorage,
  saveProjectToStorage,
} from "@/state/persistence";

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

describe("local persistence", () => {
  it("saves and restores a project from storage", () => {
    const storage = createMemoryStorage();
    const project = applyCommand(createEmptyProject("Acme"), {
      type: "AddTable",
      payload: { name: "users" },
    });

    expect(saveProjectToStorage(project, storage)).toBe(true);
    expect(storage.getItem(PROJECT_STORAGE_KEY)).toContain("users");

    const loaded = loadProjectFromStorage(storage);
    expect(loaded?.id).toBe(project.id);
    expect(loaded?.tables[0]?.name).toBe("users");
  });

  it("returns null when stored JSON is corrupt", () => {
    const storage = createMemoryStorage();
    storage.setItem(PROJECT_STORAGE_KEY, "{ broken");

    expect(loadProjectFromStorage(storage)).toBeNull();
  });

  it("returns null when storage is empty", () => {
    expect(loadProjectFromStorage(createMemoryStorage())).toBeNull();
  });
});

describe("debounced autosave", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("writes only the latest project after the delay", () => {
    const saved: string[] = [];
    const autosave = createDebouncedAutosave((project) => {
      saved.push(project.name);
    });

    autosave.schedule(createEmptyProject("uno"));
    autosave.schedule(createEmptyProject("dos"));
    expect(saved).toEqual([]);

    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS);
    expect(saved).toEqual(["dos"]);
  });

  it("flushes a pending write immediately", () => {
    const saved: string[] = [];
    const autosave = createDebouncedAutosave((project) => {
      saved.push(project.name);
    });

    autosave.schedule(createEmptyProject("pendiente"));
    autosave.flush();

    expect(saved).toEqual(["pendiente"]);
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS);
    expect(saved).toEqual(["pendiente"]);
  });
});
