import { withUpdatedTimestamp } from "@/commands/clone";
import { COMMAND_MESSAGES, CommandError } from "@/commands/errors";
import { replaceTable, requireColumn, requireTable } from "@/commands/helpers";
import { nextUniqueName } from "@/commands/naming";
import type {
  AddRelationshipPayload,
  RelationshipIdPayload,
  UpdateRelationshipPayload,
} from "@/commands/types";
import { createColumn, createRelationship, createTable } from "@/domain/factories";
import type {
  DatabaseColumn,
  DatabaseProject,
  DatabaseRelationship,
  DatabaseTable,
} from "@/domain/types";
import { TABLE_NODE_WIDTH } from "@/lib/layout";
import { chooseHandleSides } from "@/lib/orthogonal-path";
import { normalizeName } from "@/validators/uniqueness";

function requireRelationship(project: DatabaseProject, relationshipId: string) {
  const relationship = project.relationships.find(
    (item) => item.id === relationshipId,
  );
  if (!relationship) {
    throw new CommandError(COMMAND_MESSAGES.relationshipNotFound);
  }
  return relationship;
}

function primaryOrFirstColumn(table: DatabaseTable): DatabaseColumn | undefined {
  return table.columns.find((column) => column.primaryKey) ?? table.columns[0];
}

export function foreignKeyColumnName(
  sourceTable: DatabaseTable,
  sourceColumn: DatabaseColumn,
): string {
  return `${sourceTable.name}_${sourceColumn.name}`;
}

function findColumnByName(table: DatabaseTable, name: string) {
  const normalized = normalizeName(name);
  return table.columns.find(
    (column) => normalizeName(column.name) === normalized,
  );
}

function createForeignKeyColumn(
  sourceColumn: DatabaseColumn,
  name: string,
  unique: boolean,
): DatabaseColumn {
  return createColumn({
    name,
    dataType: sourceColumn.dataType,
    ...(sourceColumn.length !== undefined ? { length: sourceColumn.length } : {}),
    ...(sourceColumn.precision !== undefined
      ? { precision: sourceColumn.precision }
      : {}),
    ...(sourceColumn.scale !== undefined ? { scale: sourceColumn.scale } : {}),
    primaryKey: false,
    nullable: true,
    unique,
    autoIncrement: false,
  });
}

export function addRelationship(
  project: DatabaseProject,
  payload: AddRelationshipPayload,
): DatabaseProject {
  const sourceTable = requireTable(project, payload.sourceTableId);
  const targetTable = requireTable(project, payload.targetTableId);
  const requestedSourceId = payload.sourceColumnIds?.[0];
  const sourceColumn = requestedSourceId
    ? requireColumn(sourceTable, requestedSourceId)
    : primaryOrFirstColumn(sourceTable);

  if (!sourceColumn) {
    throw new CommandError(COMMAND_MESSAGES.sourceColumnRequired);
  }

  const requestedTargetId = payload.targetColumnIds?.[0];
  const shouldCreateForeignKey =
    payload.createForeignKey === true || requestedTargetId === undefined;

  let nextProject = project;
  let targetColumnId = requestedTargetId;

  if (shouldCreateForeignKey && requestedTargetId === undefined) {
    const baseName = foreignKeyColumnName(sourceTable, sourceColumn);
    const existing = findColumnByName(targetTable, baseName);
    if (existing) {
      targetColumnId = existing.id;
    } else {
      const unique = payload.kind === "ONE_TO_ONE";
      const foreignKey = createForeignKeyColumn(
        sourceColumn,
        nextUniqueName(
          targetTable.columns.map((column) => column.name),
          baseName,
        ),
        unique,
      );
      nextProject = replaceTable(project, {
        ...targetTable,
        columns: [...targetTable.columns, foreignKey],
      });
      targetColumnId = foreignKey.id;
    }
  } else if (targetColumnId) {
    requireColumn(targetTable, targetColumnId);
  }

  const alreadyExists = nextProject.relationships.some(
    (item) =>
      item.sourceTableId === payload.sourceTableId &&
      item.targetTableId === payload.targetTableId &&
      item.sourceColumnIds[0] === sourceColumn.id &&
      item.targetColumnIds[0] === targetColumnId,
  );
  if (alreadyExists) {
    return project;
  }

  const sides = chooseHandleSides({
    sourceTable: { x: sourceTable.position.x, width: TABLE_NODE_WIDTH },
    targetTable: { x: targetTable.position.x, width: TABLE_NODE_WIDTH },
    waypoints: [],
  });
  const relationship = createRelationship({
    sourceTableId: payload.sourceTableId,
    targetTableId: payload.targetTableId,
    sourceColumnIds: [sourceColumn.id],
    targetColumnIds: targetColumnId ? [targetColumnId] : [],
    kind: payload.kind,
    name: payload.name,
    onDelete: payload.onDelete,
    onUpdate: payload.onUpdate,
    sourceSide: payload.sourceSide ?? sides.sourceSide,
    targetSide: payload.targetSide ?? sides.targetSide,
  });

  return withUpdatedTimestamp({
    ...nextProject,
    relationships: [...nextProject.relationships, relationship],
  });
}

export function updateRelationship(
  project: DatabaseProject,
  payload: UpdateRelationshipPayload,
): DatabaseProject {
  const relationship = requireRelationship(project, payload.relationshipId);

  if (
    payload.patch.kind === "MANY_TO_MANY" &&
    relationship.kind !== "MANY_TO_MANY"
  ) {
    return promoteToJunctionTable(project, relationship);
  }

  return withUpdatedTimestamp({
    ...project,
    relationships: project.relationships.map((item) => {
      if (item.id !== relationship.id) {
        return item;
      }

      const next = { ...item, ...payload.patch };
      if (payload.patch.name === undefined) {
        return next;
      }

      const trimmedName = payload.patch.name.trim();
      return {
        ...next,
        ...(trimmedName.length > 0
          ? { name: trimmedName }
          : { name: undefined }),
      };
    }),
  });
}

function junctionPosition(left: DatabaseTable, right: DatabaseTable) {
  return {
    x: Math.round((left.position.x + right.position.x) / 2),
    y: Math.round((left.position.y + right.position.y) / 2 + 160),
  };
}

function addUniqueForeignKeyColumn(
  table: DatabaseTable,
  sourceTable: DatabaseTable,
  sourceColumn: DatabaseColumn,
): { table: DatabaseTable; column: DatabaseColumn } {
  const name = nextUniqueName(
    table.columns.map((column) => column.name),
    foreignKeyColumnName(sourceTable, sourceColumn),
  );
  const column = createForeignKeyColumn(sourceColumn, name, false);
  return {
    table: {
      ...table,
      columns: [...table.columns, column],
    },
    column,
  };
}

function removeUnusedAutoForeignKey(
  project: DatabaseProject,
  table: DatabaseTable,
  columnId: string | undefined,
  expectedName: string,
): DatabaseProject {
  if (!columnId) {
    return project;
  }

  const column = table.columns.find((item) => item.id === columnId);
  if (!column || column.primaryKey) {
    return project;
  }
  if (normalizeName(column.name) !== normalizeName(expectedName)) {
    return project;
  }

  const stillUsed = project.relationships.some(
    (item) =>
      item.sourceColumnIds.includes(columnId) ||
      item.targetColumnIds.includes(columnId),
  );
  if (stillUsed) {
    return project;
  }

  return replaceTable(project, {
    ...table,
    columns: table.columns.filter((item) => item.id !== columnId),
    indexes: table.indexes
      .map((index) => ({
        ...index,
        columnIds: index.columnIds.filter((id) => id !== columnId),
      }))
      .filter((index) => index.columnIds.length > 0),
  });
}

function promoteToJunctionTable(
  project: DatabaseProject,
  relationship: DatabaseRelationship,
): DatabaseProject {
  const sourceTable = requireTable(project, relationship.sourceTableId);
  const targetTable = requireTable(project, relationship.targetTableId);
  const sourceKey = primaryOrFirstColumn(sourceTable);
  const targetKey = primaryOrFirstColumn(targetTable);

  if (!sourceKey || !targetKey) {
    throw new CommandError(COMMAND_MESSAGES.sourceColumnRequired);
  }

  const originalTargetColumnId = relationship.targetColumnIds[0];
  const originalFkName = foreignKeyColumnName(sourceTable, sourceKey);

  let withoutOriginal: DatabaseProject = {
    ...project,
    relationships: project.relationships.filter(
      (item) => item.id !== relationship.id,
    ),
  };
  withoutOriginal = removeUnusedAutoForeignKey(
    withoutOriginal,
    requireTable(withoutOriginal, targetTable.id),
    originalTargetColumnId,
    originalFkName,
  );

  const junctionName = nextUniqueName(
    withoutOriginal.tables.map((table) => table.name),
    `${sourceTable.name}_${targetTable.name}`,
  );
  const junctionIdColumn = createColumn({
    name: "id",
    dataType: "UUID",
    primaryKey: true,
    nullable: false,
  });
  let junction = createTable({
    name: junctionName,
    position: junctionPosition(sourceTable, targetTable),
    columns: [junctionIdColumn],
  });

  const sourceFk = addUniqueForeignKeyColumn(junction, sourceTable, sourceKey);
  junction = sourceFk.table;
  const targetFk = addUniqueForeignKeyColumn(junction, targetTable, targetKey);
  junction = targetFk.table;

  const sourceLink = createRelationship({
    sourceTableId: sourceTable.id,
    targetTableId: junction.id,
    sourceColumnIds: [sourceKey.id],
    targetColumnIds: [sourceFk.column.id],
    kind: "ONE_TO_MANY",
    ...chooseHandleSides({
      sourceTable: { x: sourceTable.position.x, width: TABLE_NODE_WIDTH },
      targetTable: { x: junction.position.x, width: TABLE_NODE_WIDTH },
      waypoints: [],
    }),
  });
  const targetLink = createRelationship({
    sourceTableId: targetTable.id,
    targetTableId: junction.id,
    sourceColumnIds: [targetKey.id],
    targetColumnIds: [targetFk.column.id],
    kind: "ONE_TO_MANY",
    ...chooseHandleSides({
      sourceTable: { x: targetTable.position.x, width: TABLE_NODE_WIDTH },
      targetTable: { x: junction.position.x, width: TABLE_NODE_WIDTH },
      waypoints: [],
    }),
  });

  return withUpdatedTimestamp({
    ...withoutOriginal,
    tables: [...withoutOriginal.tables, junction],
    relationships: [...withoutOriginal.relationships, sourceLink, targetLink],
  });
}

export function deleteRelationship(
  project: DatabaseProject,
  payload: RelationshipIdPayload,
): DatabaseProject {
  requireRelationship(project, payload.relationshipId);

  return withUpdatedTimestamp({
    ...project,
    relationships: project.relationships.filter(
      (item) => item.id !== payload.relationshipId,
    ),
    tables: project.tables.map((table) => ({
      ...table,
      constraints: table.constraints.filter(
        (constraint) => constraint.relationshipId !== payload.relationshipId,
      ),
    })),
  });
}
