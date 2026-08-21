import { cloneProject } from "@/commands/clone";
import type { DatabaseProject } from "@/domain/types";

export const HISTORY_LIMIT = 50;

export interface ProjectHistory {
  past: DatabaseProject[];
  future: DatabaseProject[];
}

export function createHistory(): ProjectHistory {
  return { past: [], future: [] };
}

export function recordSnapshot(
  history: ProjectHistory,
  project: DatabaseProject,
): ProjectHistory {
  return {
    past: [...history.past, cloneProject(project)].slice(-HISTORY_LIMIT),
    future: [],
  };
}

export function undoHistory(
  history: ProjectHistory,
  current: DatabaseProject,
): { history: ProjectHistory; project: DatabaseProject } | null {
  if (history.past.length === 0) {
    return null;
  }

  const previous = history.past[history.past.length - 1];
  if (!previous) {
    return null;
  }

  return {
    project: cloneProject(previous),
    history: {
      past: history.past.slice(0, -1),
      future: [cloneProject(current), ...history.future],
    },
  };
}

export function redoHistory(
  history: ProjectHistory,
  current: DatabaseProject,
): { history: ProjectHistory; project: DatabaseProject } | null {
  const next = history.future[0];
  if (!next) {
    return null;
  }

  return {
    project: cloneProject(next),
    history: {
      past: [...history.past, cloneProject(current)],
      future: history.future.slice(1),
    },
  };
}
