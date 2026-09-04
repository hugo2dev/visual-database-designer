import { withUpdatedTimestamp } from "@/commands/clone";
import { COMMAND_MESSAGES, CommandError } from "@/commands/errors";
import { replaceTable, requireTable } from "@/commands/helpers";
import { nextUniqueName } from "@/commands/naming";
import type {
  AddTablePayload,
  MoveTablePayload,
  TableIdPayload,
  UpdateTablePayload,
} from "@/commands/types";
import { normalizeTableColor } from "@/domain/catalog/table-colors";
import { createId } from "@/domain/ids";
import { createColumn, createConstraint, createIndex, createTable } from "@/domain/factories";
import type { DatabaseProject, DatabaseTable } from "@/domain/types";
import { isTableNameTaken } from "@/validators/uniqueness";

function defaultTablePosition(project: DatabaseProject) {
  const offset = project.tables.length * 280;
  return { x: 80 + offset, y: 80 };
}

export function addTable(
  project: DatabaseProject,
  payload: AddTablePayload = {},
): DatabaseProject {
  const name = nextUniqueName(
    project.tables.map((table) => table.name),
    payload.name ?? "tabla",
  );

  const table = createTable({
    name,
    position: payload.position ?? defaultTablePosition(project),
    description: payload.description,
  });

  return withUpdatedTimestamp({
    ...project,
    tables: [...project.tables, table],
  });
}

export function updateTable(
  project: DatabaseProject,
  payload: UpdateTablePayload,
): DatabaseProject {
  const table = requireTable(project, payload.tableId);
  const name = payload.patch.name?.trim();

  if (name && isTableNameTaken(project, name, table.id)) {
    throw new CommandError(COMMAND_MESSAGES.duplicateTableName);
  }

  const nextTable: DatabaseTable = {
    ...table,
    ...(name ? { name } : {}),
    ...(payload.patch.description !== undefined
      ? {
          description:
            payload.patch.description.trim().length > 0
              ? payload.patch.description.trim()
              : undefined,
        }
      : {}),
    ...(payload.patch.color !== undefined
      ? {
          color: normalizeTableColor(payload.patch.color),
        }
      : {}),
  };

  return withUpdatedTimestamp(replaceTable(project, nextTable));
}

export function deleteTable(
  project: DatabaseProject,
  payload: TableIdPayload,
): DatabaseProject {
  requireTable(project, payload.tableId);

  const relationships = project.relationships.filter(
    (relationship) =>
      relationship.sourceTableId !== payload.tableId &&
      relationship.targetTableId !== payload.tableId,
  );
  const removedRelationshipIds = new Set(
    project.relationships
      .filter(
        (relationship) =>
          relationship.sourceTableId === payload.tableId ||
          relationship.targetTableId === payload.tableId,
      )
      .map((relationship) => relationship.id),
  );

  return withUpdatedTimestamp({
    ...project,
    tables: project.tables
      .filter((table) => table.id !== payload.tableId)
      .map((table) => ({
        ...table,
        constraints: table.constraints.filter(
          (constraint) =>
            !constraint.relationshipId ||
            !removedRelationshipIds.has(constraint.relationshipId),
        ),
      })),
    relationships,
    groups: (project.groups ?? []).map((group) => ({
      ...group,
      tableIds: group.tableIds.filter((tableId) => tableId !== payload.tableId),
    })),
  });
}

export function duplicateTable(
  project: DatabaseProject,
  payload: TableIdPayload,
): DatabaseProject {
  const table = requireTable(project, payload.tableId);
  const columnIdMap = new Map<string, string>();

  const columns = table.columns.map((column) => {
    const nextId = createId();
    columnIdMap.set(column.id, nextId);
    return createColumn({
      ...column,
      id: nextId,
    });
  });

  const duplicated = createTable({
    name: nextUniqueName(
      project.tables.map((item) => item.name),
      `${table.name}_copia`,
    ),
    description: table.description,
    position: { x: table.position.x + 40, y: table.position.y + 40 },
    color: table.color,
    columns,
    indexes: table.indexes.map((index) =>
      createIndex({
        ...index,
        id: createId(),
        columnIds: index.columnIds.flatMap((columnId) => {
          const mapped = columnIdMap.get(columnId);
          return mapped ? [mapped] : [];
        }),
      }),
    ),
    constraints: table.constraints
      .filter((constraint) => constraint.type !== "FOREIGN_KEY")
      .map((constraint) =>
        createConstraint({
          ...constraint,
          id: createId(),
          columnIds: constraint.columnIds?.flatMap((columnId) => {
            const mapped = columnIdMap.get(columnId);
            return mapped ? [mapped] : [];
          }),
          relationshipId: undefined,
        }),
      ),
  });

  return withUpdatedTimestamp({
    ...project,
    tables: [...project.tables, duplicated],
  });
}

export function moveTable(
  project: DatabaseProject,
  payload: MoveTablePayload,
): DatabaseProject {
  const table = requireTable(project, payload.tableId);

  return withUpdatedTimestamp(
    replaceTable(project, {
      ...table,
      position: payload.position,
    }),
  );
}
