import { withUpdatedTimestamp } from "@/commands/clone";
import { CommandError } from "@/commands/errors";
import { nextUniqueName } from "@/commands/naming";
import type { ImportSchemaPayload } from "@/commands/types";
import { createColumn, createRelationship, createTable } from "@/domain/factories";
import type { DatabaseProject, DatabaseTable } from "@/domain/types";
import {
  importOriginForProject,
  layoutSchemaGraph,
} from "@/lib/schema-layout";
import { parseSqlSchema, SQL_IMPORT_MESSAGES } from "@/lib/sql-import";
import { normalizeName } from "@/validators/uniqueness";

export function importSchema(
  project: DatabaseProject,
  payload: ImportSchemaPayload,
): DatabaseProject {
  const parsed = parseSqlSchema(payload.sql);
  if (parsed.tables.length === 0) {
    throw new CommandError(SQL_IMPORT_MESSAGES.empty);
  }

  const usedNames = project.tables.map((table) => table.name);
  const tables: DatabaseTable[] = [];
  const nameToTable = new Map<string, DatabaseTable>();

  for (const imported of parsed.tables) {
    const name = nextUniqueName(usedNames, imported.name);
    usedNames.push(name);
    const table = createTable({
      name,
      columns: imported.columns.map((column) =>
        createColumn({
          name: column.name,
          dataType: column.dataType,
          ...(column.length !== undefined ? { length: column.length } : {}),
          ...(column.precision !== undefined
            ? { precision: column.precision }
            : {}),
          ...(column.scale !== undefined ? { scale: column.scale } : {}),
          primaryKey: column.primaryKey,
          nullable: column.nullable,
          unique: column.unique,
          autoIncrement: column.autoIncrement,
          ...(column.defaultValue ? { defaultValue: column.defaultValue } : {}),
        }),
      ),
    });
    tables.push(table);
    nameToTable.set(normalizeName(imported.name), table);
    nameToTable.set(normalizeName(name), table);
  }

  const origin = importOriginForProject(
    project.tables,
    payload.origin ?? { x: 80, y: 80 },
  );

  const draftRelationships = parsed.foreignKeys.flatMap((key) => {
    const parent = nameToTable.get(normalizeName(key.parentTable));
    const child = nameToTable.get(normalizeName(key.childTable));
    if (!parent || !child) {
      return [];
    }
    const parentColumns = key.parentColumns
      .map((columnName) =>
        parent.columns.find(
          (column) => normalizeName(column.name) === normalizeName(columnName),
        ),
      )
      .filter((column) => column !== undefined);
    const childColumns = key.childColumns
      .map((columnName) =>
        child.columns.find(
          (column) => normalizeName(column.name) === normalizeName(columnName),
        ),
      )
      .filter((column) => column !== undefined);
    if (
      parentColumns.length === 0 ||
      parentColumns.length !== childColumns.length
    ) {
      return [];
    }
    return [
      createRelationship({
        sourceTableId: parent.id,
        targetTableId: child.id,
        sourceColumnIds: parentColumns.map((column) => column.id),
        targetColumnIds: childColumns.map((column) => column.id),
        kind: "ONE_TO_MANY",
        ...(key.onDelete ? { onDelete: key.onDelete } : {}),
        ...(key.onUpdate ? { onUpdate: key.onUpdate } : {}),
      }),
    ];
  });

  const laidOut = layoutSchemaGraph(tables, draftRelationships, origin);

  return withUpdatedTimestamp({
    ...project,
    tables: [...project.tables, ...laidOut],
    relationships: [...project.relationships, ...draftRelationships],
  });
}

export { SQL_IMPORT_MESSAGES };
