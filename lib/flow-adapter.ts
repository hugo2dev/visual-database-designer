import type { Edge, Node } from "@xyflow/react";
import { MarkerType } from "@xyflow/react";

import type { AddRelationshipPayload } from "@/commands/types";
import type { NeutralDataType } from "@/domain/catalog/data-types";
import type {
  CanvasPosition,
  ConnectionSide,
  DatabaseProject,
  DatabaseRelationship,
  DatabaseTable,
  RelationshipKind,
} from "@/domain/types";

export const TABLE_NODE_TYPE = "table";
export const RELATIONSHIP_EDGE_TYPE = "relationship";
export const TABLE_SOURCE_HANDLE = "table-source";
export const TABLE_SOURCE_LEFT_HANDLE = "table-source-left";
export const TABLE_TARGET_HANDLE = "table-target";
export const TABLE_TARGET_RIGHT_HANDLE = "table-target-right";

const SOURCE_HANDLE_PREFIX = "source:";
const TARGET_HANDLE_PREFIX = "target:";

export interface TableNodeColumnData {
  id: string;
  name: string;
  dataType: NeutralDataType;
  primaryKey: boolean;
  nullable: boolean;
  unique: boolean;
}

export interface TableNodeData extends Record<string, unknown> {
  tableId: string;
  name: string;
  description?: string;
  columns: TableNodeColumnData[];
}

export interface RelationshipEdgeData extends Record<string, unknown> {
  kind: RelationshipKind;
  waypoints: CanvasPosition[];
  sourceSide: ConnectionSide;
  targetSide: ConnectionSide;
}

export type TableFlowNode = Node<TableNodeData, typeof TABLE_NODE_TYPE>;
export type RelationshipFlowEdge = Edge<
  RelationshipEdgeData,
  typeof RELATIONSHIP_EDGE_TYPE
>;

export const RELATIONSHIP_KIND_LABELS: Record<RelationshipKind, string> = {
  ONE_TO_ONE: "1:1",
  ONE_TO_MANY: "1:N",
  MANY_TO_MANY: "N:N",
};

export function relationshipKindLabel(kind: RelationshipKind): string {
  return RELATIONSHIP_KIND_LABELS[kind];
}

export function columnSourceHandleId(
  columnId: string,
  side: ConnectionSide = "right",
): string {
  return side === "left" ? `source-left:${columnId}` : `${SOURCE_HANDLE_PREFIX}${columnId}`;
}

export function columnTargetHandleId(
  columnId: string,
  side: ConnectionSide = "left",
): string {
  return side === "right"
    ? `target-right:${columnId}`
    : `${TARGET_HANDLE_PREFIX}${columnId}`;
}

const COLUMN_HANDLE_PREFIXES = [
  "source-left:",
  "target-right:",
  SOURCE_HANDLE_PREFIX,
  TARGET_HANDLE_PREFIX,
] as const;

export function parseColumnHandleId(
  handleId: string | null | undefined,
): string | null {
  if (!handleId) {
    return null;
  }
  for (const prefix of COLUMN_HANDLE_PREFIXES) {
    if (handleId.startsWith(prefix)) {
      return handleId.slice(prefix.length);
    }
  }
  return null;
}

export type ConnectionEndpoint =
  | { type: "table"; side: ConnectionSide }
  | { type: "column"; columnId: string; side: ConnectionSide };

export function parseConnectionHandle(
  handleId: string | null | undefined,
): ConnectionEndpoint | null {
  if (!handleId) {
    return null;
  }
  if (handleId === TABLE_SOURCE_HANDLE || handleId === TABLE_TARGET_RIGHT_HANDLE) {
    return { type: "table", side: "right" };
  }
  if (handleId === TABLE_TARGET_HANDLE || handleId === TABLE_SOURCE_LEFT_HANDLE) {
    return { type: "table", side: "left" };
  }
  const columnId = parseColumnHandleId(handleId);
  if (!columnId) {
    return null;
  }
  return {
    type: "column",
    columnId,
    side: columnHandleSide(handleId),
  };
}

function columnHandleSide(handleId: string): ConnectionSide {
  if (handleId.startsWith("source-left:") || handleId.startsWith("target:")) {
    return handleId.startsWith("target-right:") ? "right" : "left";
  }
  return "right";
}

export function tableToFlowNode(
  table: DatabaseTable,
  selectedTableId: string | null,
): TableFlowNode {
  return {
    id: table.id,
    type: TABLE_NODE_TYPE,
    position: { x: table.position.x, y: table.position.y },
    selected: table.id === selectedTableId,
    dragHandle: ".table-node-drag-handle",
    data: {
      tableId: table.id,
      name: table.name,
      ...(table.description ? { description: table.description } : {}),
      columns: table.columns.map((column) => ({
        id: column.id,
        name: column.name,
        dataType: column.dataType,
        primaryKey: column.primaryKey,
        nullable: column.nullable,
        unique: column.unique,
      })),
    },
  };
}

export function tablesToFlowNodes(
  tables: readonly DatabaseTable[],
  selectedTableId: string | null,
): TableFlowNode[] {
  return tables.map((table) => tableToFlowNode(table, selectedTableId));
}

export function relationshipToFlowEdge(
  relationship: DatabaseRelationship,
  selectedRelationshipId: string | null,
): RelationshipFlowEdge | null {
  const sourceColumnId = relationship.sourceColumnIds[0];
  const targetColumnId = relationship.targetColumnIds[0];
  if (!sourceColumnId || !targetColumnId) {
    return null;
  }

  return {
    id: relationship.id,
    type: RELATIONSHIP_EDGE_TYPE,
    source: relationship.sourceTableId,
    target: relationship.targetTableId,
    sourceHandle: columnSourceHandleId(
      sourceColumnId,
      relationship.sourceSide ?? "right",
    ),
    targetHandle: columnTargetHandleId(
      targetColumnId,
      relationship.targetSide ?? "left",
    ),
    selected: relationship.id === selectedRelationshipId,
    markerEnd: {
      type: MarkerType.ArrowClosed,
      width: 16,
      height: 16,
    },
    data: {
      kind: relationship.kind,
      waypoints: relationship.waypoints ? [...relationship.waypoints] : [],
      sourceSide: relationship.sourceSide ?? "right",
      targetSide: relationship.targetSide ?? "left",
    },
  };
}

export function projectToFlowEdges(
  project: DatabaseProject,
  selectedRelationshipId: string | null,
): RelationshipFlowEdge[] {
  return project.relationships.flatMap((relationship) => {
    const edge = relationshipToFlowEdge(relationship, selectedRelationshipId);
    return edge ? [edge] : [];
  });
}

export function connectionToAddRelationship(connection: {
  source: string | null | undefined;
  target: string | null | undefined;
  sourceHandle?: string | null;
  targetHandle?: string | null;
}): AddRelationshipPayload | null {
  if (!connection.source || !connection.target) {
    return null;
  }

  const sourceEnd = parseConnectionHandle(connection.sourceHandle);
  const targetEnd = parseConnectionHandle(connection.targetHandle);
  if (!sourceEnd || !targetEnd) {
    return null;
  }

  if (
    connection.source === connection.target &&
    sourceEnd.type === "column" &&
    targetEnd.type === "column" &&
    sourceEnd.columnId === targetEnd.columnId
  ) {
    return null;
  }

  return {
    sourceTableId: connection.source,
    targetTableId: connection.target,
    ...(sourceEnd.type === "column"
      ? { sourceColumnIds: [sourceEnd.columnId] }
      : {}),
    ...(targetEnd.type === "column"
      ? { targetColumnIds: [targetEnd.columnId] }
      : {}),
    createForeignKey: targetEnd.type === "table",
    kind: "ONE_TO_MANY",
    sourceSide: sourceEnd.side,
    targetSide: targetEnd.side,
  };
}

export function hasEquivalentRelationship(
  project: DatabaseProject,
  payload: AddRelationshipPayload,
): boolean {
  const sourceColumnId = payload.sourceColumnIds?.[0];
  const targetColumnId = payload.targetColumnIds?.[0];

  return project.relationships.some(
    (relationship) =>
      relationship.sourceTableId === payload.sourceTableId &&
      relationship.targetTableId === payload.targetTableId &&
      relationship.sourceColumnIds[0] === sourceColumnId &&
      relationship.targetColumnIds[0] === targetColumnId,
  );
}

export function isValidColumnConnection(connection: {
  source: string | null | undefined;
  target: string | null | undefined;
  sourceHandle?: string | null;
  targetHandle?: string | null;
}): boolean {
  return connectionToAddRelationship(connection) !== null;
}
