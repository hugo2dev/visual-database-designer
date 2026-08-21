import { projectFromJson, projectToJson } from "@/lib/json-io";
import type { DatabaseProject } from "@/domain/types";

export const PROJECT_STORAGE_KEY = "visual-database-designer:project";
export const AUTOSAVE_DELAY_MS = 500;

export function getBrowserStorage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function saveProjectToStorage(
  project: DatabaseProject,
  storage: Storage | null = getBrowserStorage(),
): boolean {
  if (!storage) {
    return false;
  }

  try {
    storage.setItem(PROJECT_STORAGE_KEY, projectToJson(project, false));
    return true;
  } catch {
    return false;
  }
}

export function loadProjectFromStorage(
  storage: Storage | null = getBrowserStorage(),
): DatabaseProject | null {
  if (!storage) {
    return null;
  }

  const raw = storage.getItem(PROJECT_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  const result = projectFromJson(raw);
  return result.ok ? result.project : null;
}

export function clearProjectStorage(
  storage: Storage | null = getBrowserStorage(),
): void {
  storage?.removeItem(PROJECT_STORAGE_KEY);
}

export interface DebouncedAutosave {
  schedule: (project: DatabaseProject) => void;
  flush: () => void;
  cancel: () => void;
}

export function createDebouncedAutosave(
  save: (project: DatabaseProject) => void,
  delayMs: number = AUTOSAVE_DELAY_MS,
): DebouncedAutosave {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: DatabaseProject | null = null;

  return {
    schedule(project) {
      pending = project;
      if (timer) {
        clearTimeout(timer);
      }
      timer = setTimeout(() => {
        if (pending) {
          save(pending);
        }
        pending = null;
        timer = null;
      }, delayMs);
    },
    flush() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (pending) {
        save(pending);
        pending = null;
      }
    },
    cancel() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      pending = null;
    },
  };
}
