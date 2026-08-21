"use client";

import { create } from "zustand";

import { cloneProject } from "@/commands/clone";
import { applyCommand } from "@/commands/execute";
import {
  HISTORY_LIMIT,
  createHistory,
  recordSnapshot,
  redoHistory,
  undoHistory,
} from "@/commands/history";
import type { ProjectCommand } from "@/commands/types";
import { createEmptyProject } from "@/domain/factories";
import type { DatabaseProject } from "@/domain/types";
import {
  projectFromJson,
  projectToJson,
  type ProjectJsonResult,
} from "@/lib/json-io";
import { loadProjectFromStorage } from "@/state/persistence";

export interface DispatchOptions {
  skipHistory?: boolean;
}

export interface EditorStore {
  project: DatabaseProject;
  past: DatabaseProject[];
  future: DatabaseProject[];
  selectedTableId: string | null;
  selectedColumnId: string | null;
  selectedRelationshipId: string | null;
  focusColumnId: string | null;
  dispatch: (command: ProjectCommand, options?: DispatchOptions) => void;
  addColumn: (tableId: string) => void;
  undo: () => void;
  redo: () => void;
  selectTable: (tableId: string | null) => void;
  selectColumn: (tableId: string, columnId: string | null) => void;
  selectRelationship: (relationshipId: string | null) => void;
  clearColumnFocus: () => void;
  resetProject: (project?: DatabaseProject) => void;
  captureHistorySnapshot: () => void;
  hydrateFromStorage: (storage?: Storage) => boolean;
  importJson: (text: string) => ProjectJsonResult;
  exportJson: (pretty?: boolean) => string;
}

export function createInitialEditorState(): Pick<
  EditorStore,
  | "project"
  | "past"
  | "future"
  | "selectedTableId"
  | "selectedColumnId"
  | "selectedRelationshipId"
  | "focusColumnId"
> {
  const history = createHistory();
  return {
    project: createEmptyProject(),
    past: history.past,
    future: history.future,
    selectedTableId: null,
    selectedColumnId: null,
    selectedRelationshipId: null,
    focusColumnId: null,
  };
}

export const useEditorStore = create<EditorStore>((set, get) => ({
  ...createInitialEditorState(),

  dispatch: (command, options) => {
    const { project, past, future } = get();
    const nextProject = applyCommand(project, command);
    const skipHistory = options?.skipHistory === true;
    const nextHistory = skipHistory
      ? { past, future }
      : recordSnapshot({ past, future }, project);

    set({
      project: nextProject,
      past: nextHistory.past.slice(-HISTORY_LIMIT),
      future: nextHistory.future,
    });
  },

  addColumn: (tableId) => {
    const { project, past, future } = get();
    const nextProject = applyCommand(project, {
      type: "AddColumn",
      payload: { tableId },
    });
    const created = nextProject.tables
      .find((table) => table.id === tableId)
      ?.columns.at(-1);
    const nextHistory = recordSnapshot({ past, future }, project);

    set({
      project: nextProject,
      past: nextHistory.past.slice(-HISTORY_LIMIT),
      future: nextHistory.future,
      selectedTableId: tableId,
      selectedColumnId: created?.id ?? null,
      selectedRelationshipId: null,
      focusColumnId: created?.id ?? null,
    });
  },

  undo: () => {
    const { project, past, future } = get();
    const result = undoHistory({ past, future }, project);
    if (!result) {
      return;
    }
    set({
      project: result.project,
      past: result.history.past,
      future: result.history.future,
    });
  },

  redo: () => {
    const { project, past, future } = get();
    const result = redoHistory({ past, future }, project);
    if (!result) {
      return;
    }
    set({
      project: result.project,
      past: result.history.past,
      future: result.history.future,
    });
  },

  selectTable: (tableId) => {
    set((state) => ({
      selectedTableId: tableId,
      selectedColumnId:
        tableId !== null && tableId === state.selectedTableId
          ? state.selectedColumnId
          : null,
      selectedRelationshipId: null,
    }));
  },

  selectColumn: (tableId, columnId) => {
    set({
      selectedTableId: tableId,
      selectedColumnId: columnId,
      selectedRelationshipId: null,
    });
  },

  selectRelationship: (relationshipId) => {
    set({
      selectedTableId: null,
      selectedColumnId: null,
      selectedRelationshipId: relationshipId,
      focusColumnId: null,
    });
  },

  clearColumnFocus: () => {
    set({ focusColumnId: null });
  },

  resetProject: (project) => {
    set({
      ...createInitialEditorState(),
      ...(project ? { project } : {}),
    });
  },

  captureHistorySnapshot: () => {
    const { project, past } = get();
    set({
      past: [...past, cloneProject(project)].slice(-HISTORY_LIMIT),
      future: [],
    });
  },

  hydrateFromStorage: (storage) => {
    const loaded = loadProjectFromStorage(storage);
    if (!loaded) {
      return false;
    }

    set({
      project: loaded,
      past: [],
      future: [],
      selectedTableId: null,
      selectedColumnId: null,
      selectedRelationshipId: null,
      focusColumnId: null,
    });
    return true;
  },

  importJson: (text) => {
    const result = projectFromJson(text);
    if (!result.ok) {
      return result;
    }

    get().dispatch({
      type: "ReplaceProject",
      payload: { project: result.project },
    });
    return result;
  },

  exportJson: (pretty = true) => projectToJson(get().project, pretty),
}));

export function selectCanUndo(state: Pick<EditorStore, "past">): boolean {
  return state.past.length > 0;
}

export function selectCanRedo(state: Pick<EditorStore, "future">): boolean {
  return state.future.length > 0;
}
