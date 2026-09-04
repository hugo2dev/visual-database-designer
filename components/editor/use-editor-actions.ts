"use client";

import { CommandError } from "@/commands/errors";
import { downloadTextFile } from "@/lib/download";
import {
  getCopiedColumns,
  setCopiedColumns,
} from "@/lib/column-clipboard";
import {
  suggestedExportFilename,
  type ProjectJsonResult,
} from "@/lib/json-io";
import type { DatabaseColumn } from "@/domain/types";
import { tablePositionAtViewportCenter, groupPositionAtViewport } from "@/lib/viewport";
import { useEditorStore } from "@/state/project-store";

export function addGroup() {
  const { dispatch, selectGroup, project } = useEditorStore.getState();
  const position = groupPositionAtViewport([
    ...project.tables.map((table) => table.position),
    ...project.groups.map((group) => group.position),
  ]);
  dispatch({
    type: "AddGroup",
    ...(position ? { payload: { position } } : {}),
  });
  const created = useEditorStore.getState().project.groups.at(-1);
  if (created) {
    selectGroup(created.id);
  }
}

export function addTable() {
  const { dispatch, selectTable, project } = useEditorStore.getState();
  const position = tablePositionAtViewportCenter(
    project.tables.map((table) => table.position),
  );
  dispatch({
    type: "AddTable",
    ...(position ? { payload: { position } } : {}),
  });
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
  const {
    dispatch,
    selectTable,
    selectRelationship,
    selectGroup,
    selectedRelationshipId,
    selectedTableId,
    selectedGroupId,
  } = useEditorStore.getState();
  if (selectedRelationshipId) {
    dispatch({
      type: "DeleteRelationship",
      payload: { relationshipId: selectedRelationshipId },
    });
    selectRelationship(null);
    return;
  }
  if (selectedGroupId) {
    dispatch({
      type: "DeleteGroup",
      payload: { groupId: selectedGroupId },
    });
    selectGroup(null);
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

function rememberCopiedColumns(columns: readonly DatabaseColumn[]) {
  setCopiedColumns(columns);
  useEditorStore.getState().markColumnClipboard(columns.length);
}

export function copySelectedColumns(options?: { all?: boolean }) {
  const { project, selectedTableId, selectedColumnId } =
    useEditorStore.getState();
  const table = project.tables.find((item) => item.id === selectedTableId);
  if (!table) {
    return;
  }

  if (options?.all) {
    rememberCopiedColumns(table.columns);
    return;
  }

  const selected = table.columns.find(
    (column) => column.id === selectedColumnId,
  );
  rememberCopiedColumns(selected ? [selected] : table.columns);
}

export function copyColumns(columns: readonly DatabaseColumn[]) {
  if (columns.length === 0) {
    return;
  }
  rememberCopiedColumns(columns);
}

export function pasteCopiedColumns(tableId?: string) {
  const drafts = getCopiedColumns();
  const store = useEditorStore.getState();
  const targetTableId = tableId ?? store.selectedTableId;
  if (!targetTableId || drafts.length === 0) {
    return;
  }

  const tableBefore = store.project.tables.find(
    (item) => item.id === targetTableId,
  );
  const previousCount = tableBefore?.columns.length ?? 0;

  store.dispatch({
    type: "AddColumns",
    payload: { tableId: targetTableId, columns: drafts },
  });

  const tableAfter = useEditorStore
    .getState()
    .project.tables.find((item) => item.id === targetTableId);
  const firstPasted = tableAfter?.columns[previousCount];
  if (firstPasted) {
    store.selectColumn(targetTableId, firstPasted.id, { focus: true });
  }
}

export function cutSelectedColumn() {
  const { selectedTableId, selectedColumnId, dispatch } =
    useEditorStore.getState();
  if (!selectedTableId || !selectedColumnId) {
    return;
  }
  copySelectedColumns();
  dispatch({
    type: "DeleteColumn",
    payload: { tableId: selectedTableId, columnId: selectedColumnId },
  });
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

export async function importSqlFiles(
  files: FileList | File[],
): Promise<{ ok: true; tableCount: number } | { ok: false; message: string }> {
  const list = Array.from(files);
  if (list.length === 0) {
    return { ok: false, message: "Selecciona al menos un archivo SQL." };
  }

  const chunks: string[] = [];
  for (const file of list) {
    chunks.push(await file.text());
  }

  const before = useEditorStore.getState().project.tables.length;
  try {
    const origin = tablePositionAtViewportCenter(
      useEditorStore.getState().project.tables.map((table) => table.position),
    );
    useEditorStore.getState().dispatch({
      type: "ImportSchema",
      payload: {
        sql: chunks.join("\n\n"),
        ...(origin ? { origin } : {}),
      },
    });
  } catch (error) {
    const message =
      error instanceof CommandError
        ? error.message
        : "No se pudo leer el SQL.";
    return { ok: false, message };
  }

  const after = useEditorStore.getState().project.tables.length;
  return { ok: true, tableCount: after - before };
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
    addGroup,
    duplicateSelected,
    deleteSelected,
    copySelectedColumns,
    pasteCopiedColumns,
    cutSelectedColumn,
    undo: undoEditor,
    redo: redoEditor,
    exportProjectJson,
    importProjectFile,
    importSqlFiles,
    renameProject,
  };
}
