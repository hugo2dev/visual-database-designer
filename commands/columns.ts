import { withUpdatedTimestamp } from "@/commands/clone";
import { COMMAND_MESSAGES, CommandError } from "@/commands/errors";
import { replaceTable, requireColumn, requireTable } from "@/commands/helpers";
import { nextUniqueName } from "@/commands/naming";
import type {
  AddColumnPayload,
  AddColumnsPayload,
  DeleteColumnPayload,
  ReorderColumnsPayload,
  UpdateColumnPayload,
} from "@/commands/types";
import { getDataTypeMeta } from "@/domain/catalog/data-types";
import { createColumn } from "@/domain/factories";
import type { DatabaseColumn, DatabaseProject, DatabaseTable } from "@/domain/types";
import { isColumnNameTaken } from "@/validators/uniqueness";

function omitUnsupportedTypeFields(column: DatabaseColumn): DatabaseColumn {
  const meta = getDataTypeMeta(column.dataType);

  return {
    id: column.id,
    name: column.name,
    dataType: column.dataType,
    primaryKey: column.primaryKey,
    nullable: column.nullable,
    unique: column.unique,
    autoIncrement: column.autoIncrement,
    ...(meta.supportsLength && column.length !== undefined
      ? { length: column.length }
      : {}),
    ...(meta.supportsPrecision && column.precision !== undefined
      ? { precision: column.precision }
      : {}),
    ...(meta.supportsScale && column.scale !== undefined
      ? { scale: column.scale }
      : {}),
    ...(column.defaultValue !== undefined
      ? { defaultValue: column.defaultValue }
      : {}),
    ...(column.description !== undefined
      ? { description: column.description }
      : {}),
  };
}

function mergeColumn(
  column: DatabaseColumn,
  patch: Partial<Omit<DatabaseColumn, "id">>,
): DatabaseColumn {
  const primaryKey = patch.primaryKey ?? column.primaryKey;
  const merged = omitUnsupportedTypeFields(
    createColumn({
      ...column,
      ...patch,
      id: column.id,
      primaryKey,
      nullable: primaryKey ? false : (patch.nullable ?? column.nullable),
    }),
  );

  return merged;
}

function withoutColumnReferences(
  project: DatabaseProject,
  table: DatabaseTable,
  columnId: string,
): { table: DatabaseTable; project: DatabaseProject } {
  const nextTable: DatabaseTable = {
    ...table,
    columns: table.columns.filter((column) => column.id !== columnId),
    indexes: table.indexes
      .map((index) => ({
        ...index,
        columnIds: index.columnIds.filter((id) => id !== columnId),
      }))
      .filter((index) => index.columnIds.length > 0),
    constraints: table.constraints
      .map((constraint) => ({
        ...constraint,
        columnIds: constraint.columnIds?.filter((id) => id !== columnId),
      }))
      .filter((constraint) => (constraint.columnIds?.length ?? 1) > 0),
  };

  return {
    table: nextTable,
    project: {
      ...project,
      relationships: project.relationships.filter(
        (relationship) =>
          !relationship.sourceColumnIds.includes(columnId) &&
          !relationship.targetColumnIds.includes(columnId),
      ),
    },
  };
}

export function addColumn(
  project: DatabaseProject,
  payload: AddColumnPayload,
): DatabaseProject {
  const table = requireTable(project, payload.tableId);
  const requestedName = payload.column?.name ?? "columna";
  const name = nextUniqueName(
    table.columns.map((column) => column.name),
    requestedName,
  );

  const column = createColumn({
    ...payload.column,
    name,
  });

  return withUpdatedTimestamp(
    replaceTable(project, {
      ...table,
      columns: [...table.columns, column],
    }),
  );
}

export function addColumns(
  project: DatabaseProject,
  payload: AddColumnsPayload,
): DatabaseProject {
  if (payload.columns.length === 0) {
    return project;
  }

  let next = project;
  for (const column of payload.columns) {
    next = addColumn(next, { tableId: payload.tableId, column });
  }
  return next;
}

export function updateColumn(
  project: DatabaseProject,
  payload: UpdateColumnPayload,
): DatabaseProject {
  const table = requireTable(project, payload.tableId);
  const column = requireColumn(table, payload.columnId);
  const nextName = payload.patch.name?.trim();

  if (nextName && isColumnNameTaken(table, nextName, column.id)) {
    throw new CommandError(COMMAND_MESSAGES.duplicateColumnName);
  }

  const nextColumn = mergeColumn(column, {
    ...payload.patch,
    ...(nextName ? { name: nextName } : {}),
  });

  return withUpdatedTimestamp(
    replaceTable(project, {
      ...table,
      columns: table.columns.map((item) =>
        item.id === column.id ? nextColumn : item,
      ),
    }),
  );
}

export function deleteColumn(
  project: DatabaseProject,
  payload: DeleteColumnPayload,
): DatabaseProject {
  const table = requireTable(project, payload.tableId);
  requireColumn(table, payload.columnId);
  const next = withoutColumnReferences(project, table, payload.columnId);

  return withUpdatedTimestamp(replaceTable(next.project, next.table));
}

export function reorderColumns(
  project: DatabaseProject,
  payload: ReorderColumnsPayload,
): DatabaseProject {
  const table = requireTable(project, payload.tableId);
  const currentIds = table.columns.map((column) => column.id);
  const nextIds = payload.columnIds;

  if (
    nextIds.length !== currentIds.length ||
    new Set(nextIds).size !== currentIds.length ||
    nextIds.some((columnId) => !currentIds.includes(columnId))
  ) {
    throw new CommandError(COMMAND_MESSAGES.invalidColumnOrder);
  }

  const columnsById = new Map(
    table.columns.map((column) => [column.id, column]),
  );
  const columns = nextIds.flatMap((columnId) => {
    const column = columnsById.get(columnId);
    return column ? [column] : [];
  });

  return withUpdatedTimestamp(
    replaceTable(project, {
      ...table,
      columns,
    }),
  );
}
