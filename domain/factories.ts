import { normalizeTableColor } from "@/domain/catalog/table-colors";
import { createId } from "@/domain/ids";
import { PROJECT_DOCUMENT_VERSION } from "@/domain/types";
import type {
  DatabaseColumn,
  DatabaseConstraint,
  DatabaseIndex,
  DatabaseProject,
  DatabaseRelationship,
  DatabaseTable,
  TableGroup,
} from "@/domain/types";

export const DEFAULT_PROJECT_NAME = "Proyecto sin título";

type ColumnOverrides = Partial<Omit<DatabaseColumn, "id">> & { id?: string };

type TableOverrides = Partial<
  Omit<DatabaseTable, "id" | "columns" | "indexes" | "constraints">
> & {
  id?: string;
  columns?: DatabaseColumn[];
  indexes?: DatabaseIndex[];
  constraints?: DatabaseConstraint[];
};

type RelationshipOverrides = Partial<Omit<DatabaseRelationship, "id">> & {
  id?: string;
  sourceTableId: string;
  targetTableId: string;
};

type IndexOverrides = Partial<Omit<DatabaseIndex, "id">> & {
  id?: string;
  name: string;
  columnIds: string[];
};

type ConstraintOverrides = Partial<Omit<DatabaseConstraint, "id">> & {
  id?: string;
  name: string;
  type: DatabaseConstraint["type"];
};

function trimOptional(value: string | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function nowIso(): string {
  return new Date().toISOString();
}

export function createColumn(overrides: ColumnOverrides = {}): DatabaseColumn {
  const dataType = overrides.dataType ?? "VARCHAR";
  const primaryKey = overrides.primaryKey ?? false;
  const length =
    overrides.length ?? (dataType === "VARCHAR" ? 255 : undefined);

  return {
    id: overrides.id ?? createId(),
    name: (overrides.name ?? "columna").trim(),
    dataType,
    ...(length !== undefined ? { length } : {}),
    ...(overrides.precision !== undefined
      ? { precision: overrides.precision }
      : {}),
    ...(overrides.scale !== undefined ? { scale: overrides.scale } : {}),
    primaryKey,
    nullable: overrides.nullable ?? !primaryKey,
    unique: overrides.unique ?? false,
    autoIncrement: overrides.autoIncrement ?? false,
    ...(trimOptional(overrides.defaultValue)
      ? { defaultValue: trimOptional(overrides.defaultValue) }
      : {}),
    ...(trimOptional(overrides.description)
      ? { description: trimOptional(overrides.description) }
      : {}),
  };
}

export function createTable(overrides: TableOverrides = {}): DatabaseTable {
  const color = normalizeTableColor(overrides.color ?? "");

  return {
    id: overrides.id ?? createId(),
    name: (overrides.name ?? "tabla").trim(),
    ...(trimOptional(overrides.description)
      ? { description: trimOptional(overrides.description) }
      : {}),
    position: overrides.position ?? { x: 0, y: 0 },
    columns: overrides.columns ?? [
      createColumn({
        name: "id",
        dataType: "UUID",
        primaryKey: true,
        nullable: false,
      }),
    ],
    indexes: overrides.indexes ?? [],
    constraints: overrides.constraints ?? [],
    ...(color ? { color } : {}),
  };
}

export function createRelationship(
  overrides: RelationshipOverrides,
): DatabaseRelationship {
  return {
    id: overrides.id ?? createId(),
    ...(trimOptional(overrides.name) ? { name: trimOptional(overrides.name) } : {}),
    kind: overrides.kind ?? "ONE_TO_MANY",
    sourceTableId: overrides.sourceTableId,
    targetTableId: overrides.targetTableId,
    sourceColumnIds: [...(overrides.sourceColumnIds ?? [])],
    targetColumnIds: [...(overrides.targetColumnIds ?? [])],
    ...(overrides.onDelete ? { onDelete: overrides.onDelete } : {}),
    ...(overrides.onUpdate ? { onUpdate: overrides.onUpdate } : {}),
    ...(overrides.sourceSide ? { sourceSide: overrides.sourceSide } : {}),
    ...(overrides.targetSide ? { targetSide: overrides.targetSide } : {}),
    ...(overrides.waypoints && overrides.waypoints.length > 0
      ? {
          waypoints: overrides.waypoints.map((point) => ({
            x: point.x,
            y: point.y,
          })),
        }
      : {}),
  };
}

export function createIndex(overrides: IndexOverrides): DatabaseIndex {
  return {
    id: overrides.id ?? createId(),
    name: overrides.name.trim(),
    columnIds: [...overrides.columnIds],
    unique: overrides.unique ?? false,
    ...(overrides.method ? { method: overrides.method } : {}),
  };
}

export function createConstraint(
  overrides: ConstraintOverrides,
): DatabaseConstraint {
  return {
    id: overrides.id ?? createId(),
    name: overrides.name.trim(),
    type: overrides.type,
    ...(trimOptional(overrides.expression)
      ? { expression: trimOptional(overrides.expression) }
      : {}),
    ...(overrides.columnIds ? { columnIds: [...overrides.columnIds] } : {}),
    ...(overrides.relationshipId
      ? { relationshipId: overrides.relationshipId }
      : {}),
  };
}

type GroupOverrides = Partial<Omit<TableGroup, "id">> & { id?: string };

export function createTableGroup(overrides: GroupOverrides = {}): TableGroup {
  const color = normalizeTableColor(overrides.color ?? "#93C5FD");
  return {
    id: overrides.id ?? createId(),
    name: (overrides.name ?? "unidad").trim(),
    position: overrides.position ?? { x: 40, y: 40 },
    width: overrides.width ?? 832,
    height: overrides.height ?? 420,
    tableIds: [...(overrides.tableIds ?? [])],
    ...(color ? { color } : {}),
  };
}

export function createEmptyProject(
  name: string = DEFAULT_PROJECT_NAME,
): DatabaseProject {
  const timestamp = nowIso();
  const trimmedName = name.trim();

  return {
    id: createId(),
    name: trimmedName.length > 0 ? trimmedName : DEFAULT_PROJECT_NAME,
    version: PROJECT_DOCUMENT_VERSION,
    tables: [],
    relationships: [],
    groups: [],
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}
