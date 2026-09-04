import type { DatabaseColumn } from "@/domain/types";

export const COLUMN_DRAG_MIME = "application/x-vdd-columns";

export type ColumnDraft = Partial<Omit<DatabaseColumn, "id">>;

const CLIPBOARD_KIND = "visual-database-designer/columns";

interface ColumnClipboardPayload {
  kind: typeof CLIPBOARD_KIND;
  version: 1;
  columns: ColumnDraft[];
}

let copiedColumns: ColumnDraft[] = [];

export function columnToDraft(column: DatabaseColumn): ColumnDraft {
  return {
    name: column.name,
    dataType: column.dataType,
    primaryKey: column.primaryKey,
    nullable: column.nullable,
    unique: column.unique,
    autoIncrement: column.autoIncrement,
    ...(column.length !== undefined ? { length: column.length } : {}),
    ...(column.precision !== undefined ? { precision: column.precision } : {}),
    ...(column.scale !== undefined ? { scale: column.scale } : {}),
    ...(column.defaultValue !== undefined
      ? { defaultValue: column.defaultValue }
      : {}),
    ...(column.description !== undefined
      ? { description: column.description }
      : {}),
  };
}

export function setCopiedColumns(columns: readonly DatabaseColumn[]): void {
  copiedColumns = columns.map(columnToDraft);
}

export function getCopiedColumns(): ColumnDraft[] {
  return copiedColumns.map((column) => ({ ...column }));
}

export function hasCopiedColumns(): boolean {
  return copiedColumns.length > 0;
}

export function serializeCopiedColumns(): string {
  const payload: ColumnClipboardPayload = {
    kind: CLIPBOARD_KIND,
    version: 1,
    columns: getCopiedColumns(),
  };
  return JSON.stringify(payload);
}

export function parseCopiedColumns(text: string): ColumnDraft[] | null {
  try {
    const parsed: unknown = JSON.parse(text);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("kind" in parsed) ||
      !("columns" in parsed)
    ) {
      return null;
    }
    const payload = parsed as ColumnClipboardPayload;
    if (payload.kind !== CLIPBOARD_KIND || !Array.isArray(payload.columns)) {
      return null;
    }
    return payload.columns;
  } catch {
    return null;
  }
}
