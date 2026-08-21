"use client";

import { downloadTextFile } from "@/lib/download";
import {
  suggestedExportFilename,
  type ProjectJsonResult,
} from "@/lib/json-io";
import { useEditorStore } from "@/state/project-store";

export function addTable() {
  const { dispatch, selectTable } = useEditorStore.getState();
  dispatch({ type: "AddTable" });
  const created = useEditorStore.getState().project.tables.at(-1);
  if (created) {
    selectTable(created.id);
  }
}

export function duplicateSelected() {
  const { dispatch, selectTable, selectedTableId } = useEditorStore.getState();
  if (!selectedTableId) {
    return;
  }
  dispatch({
    type: "DuplicateTable",
    payload: { tableId: selectedTableId },
  });
  const created = useEditorStore.getState().project.tables.at(-1);
  if (created) {
    selectTable(created.id);
  }
}

export function deleteSelected() {
  const { dispatch, selectTable, selectRelationship, selectedRelationshipId, selectedTableId } =
    useEditorStore.getState();
  if (selectedRelationshipId) {
    dispatch({
      type: "DeleteRelationship",
      payload: { relationshipId: selectedRelationshipId },
    });
    selectRelationship(null);
    return;
  }
  if (!selectedTableId) {
    return;
  }
  dispatch({
    type: "DeleteTable",
    payload: { tableId: selectedTableId },
  });
  selectTable(null);
}

export function undoEditor() {
  useEditorStore.getState().undo();
}

export function redoEditor() {
  useEditorStore.getState().redo();
}

export function exportProjectJson() {
  const { project, exportJson } = useEditorStore.getState();
  downloadTextFile(
    suggestedExportFilename(project),
    exportJson(true),
    "application/json",
  );
}

export async function importProjectFile(file: File): Promise<ProjectJsonResult> {
  const text = await file.text();
  return useEditorStore.getState().importJson(text);
}

export function renameProject(name: string) {
  const { dispatch, project } = useEditorStore.getState();
  const trimmed = name.trim();
  if (trimmed === project.name) {
    return;
  }
  dispatch({
    type: "RenameProject",
    payload: { name },
  });
}

export function useEditorActions() {
  return {
    addTable,
    duplicateSelected,
    deleteSelected,
    undo: undoEditor,
    redo: redoEditor,
    exportProjectJson,
    importProjectFile,
    renameProject,
  };
}
