import { COMMAND_MESSAGES, CommandError } from "@/commands/errors";
import type { DatabaseColumn, DatabaseProject, DatabaseTable } from "@/domain/types";

export function requireTable(
  project: DatabaseProject,
  tableId: string,
): DatabaseTable {
  const table = project.tables.find((item) => item.id === tableId);
  if (!table) {
    throw new CommandError(COMMAND_MESSAGES.tableNotFound);
  }
  return table;
}

export function requireColumn(
  table: DatabaseTable,
  columnId: string,
): DatabaseColumn {
  const column = table.columns.find((item) => item.id === columnId);
  if (!column) {
    throw new CommandError(COMMAND_MESSAGES.columnNotFound);
  }
  return column;
}

export function replaceTable(
  project: DatabaseProject,
  nextTable: DatabaseTable,
): DatabaseProject {
  return {
    ...project,
    tables: project.tables.map((table) =>
      table.id === nextTable.id ? nextTable : table,
    ),
  };
}
