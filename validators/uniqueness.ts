import type { DatabaseProject, DatabaseTable } from "@/domain/types";

export function normalizeName(name: string): string {
  return name.trim().toLowerCase();
}

export function findDuplicateNormalizedNames(
  names: readonly string[],
): string[] {
  const counts = new Map<string, number>();

  for (const name of names) {
    const key = normalizeName(name);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const duplicates: string[] = [];
  for (const [name, count] of counts) {
    if (count > 1) {
      duplicates.push(name);
    }
  }

  return duplicates;
}

export function getDuplicateTableNames(
  project: Pick<DatabaseProject, "tables">,
): string[] {
  return findDuplicateNormalizedNames(project.tables.map((table) => table.name));
}

export function getDuplicateColumnNames(
  table: Pick<DatabaseTable, "columns">,
): string[] {
  return findDuplicateNormalizedNames(
    table.columns.map((column) => column.name),
  );
}

export function isTableNameTaken(
  project: Pick<DatabaseProject, "tables">,
  name: string,
  exceptTableId?: string,
): boolean {
  const normalized = normalizeName(name);
  return project.tables.some(
    (table) =>
      table.id !== exceptTableId && normalizeName(table.name) === normalized,
  );
}

export function isColumnNameTaken(
  table: Pick<DatabaseTable, "columns">,
  name: string,
  exceptColumnId?: string,
): boolean {
  const normalized = normalizeName(name);
  return table.columns.some(
    (column) =>
      column.id !== exceptColumnId && normalizeName(column.name) === normalized,
  );
}
