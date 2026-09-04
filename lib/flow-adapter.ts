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
  TableGroup,
} from "@/domain/types";
import { columnAnchorY, pickBestAutoRoute, tableBox } from "@/lib/auto-route";
import { crossingsOver } from "@/lib/edge-jumps";
import { routeProjectRelationships } from "@/lib/relationship-routes";

export const TABLE_NODE_TYPE = "table";
export const GROUP_NODE_TYPE = "table-group";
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
  color?: string;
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
    zIndex: 3,
    data: {
      tableId: table.id,
      name: table.name,
      ...(table.description ? { description: table.description } : {}),
      ...(table.color ? { color: table.color } : {}),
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

export function groupToFlowNode(
  group: TableGroup,
  selectedGroupId: string | null,
): Node<{ name: string; color?: string }, typeof GROUP_NODE_TYPE> {
  return {
    id: group.id,
    type: GROUP_NODE_TYPE,
    position: { x: group.position.x, y: group.position.y },
    selected: group.id === selectedGroupId,
    dragHandle: ".group-node-drag-handle",
    className: "table-group-node",
    style: {
      width: group.width,
      height: group.height,
      overflow: "visible",
      background: "transparent",
      padding: 0,
    },
    width: group.width,
    height: group.height,
    zIndex: 0,
    connectable: false,
    data: {
      name: group.name,
      ...(group.color ? { color: group.color } : {}),
    },
  };
}

export function projectToFlowNodes(
  project: DatabaseProject,
  selectedTableId: string | null,
  selectedGroupId: string | null,
): Node[] {
  const groups = project.groups ?? [];
  return [
    ...groups.map((group) => groupToFlowNode(group, selectedGroupId)),
    ...project.tables.map((table) => tableToFlowNode(table, selectedTableId)),
  ];
}

export function relationshipToFlowEdge(
  relationship: DatabaseRelationship,
  selectedRelationshipId: string | null,
  tables: readonly DatabaseTable[] = [],
  paintZIndex = 2,
): RelationshipFlowEdge | null {
  const sourceColumnId = relationship.sourceColumnIds[0];
  const targetColumnId = relationship.targetColumnIds[0];
  if (!sourceColumnId || !targetColumnId) {
    return null;
  }

  const sourceTable = tables.find((table) => table.id === relationship.sourceTableId);
  const targetTable = tables.find((table) => table.id === relationship.targetTableId);
  const sides =
    sourceTable && targetTable
      ? pickBestAutoRoute({
          sourceBox: tableBox(sourceTable),
          targetBox: tableBox(targetTable),
          sourceY: columnAnchorY(sourceTable, sourceColumnId),
          targetY: columnAnchorY(targetTable, targetColumnId),
          obstacles: tables.map(tableBox),
        })
      : {
          sourceSide: relationship.sourceSide ?? "right",
          targetSide: relationship.targetSide ?? "left",
        };

  return {
    id: relationship.id,
    type: RELATIONSHIP_EDGE_TYPE,
    source: relationship.sourceTableId,
    target: relationship.targetTableId,
    sourceHandle: columnSourceHandleId(sourceColumnId, sides.sourceSide),
    targetHandle: columnTargetHandleId(targetColumnId, sides.targetSide),
    selected: relationship.id === selectedRelationshipId,
    zIndex: relationship.id === selectedRelationshipId ? 1001 : paintZIndex,
    markerEnd: {
      type: MarkerType.ArrowClosed,
      width: 16,
      height: 16,
    },
    data: {
      kind: relationship.kind,
      waypoints: [],
      sourceSide: sides.sourceSide,
      targetSide: sides.targetSide,
    },
  };
}

export function projectToFlowEdges(
  project: DatabaseProject,
  selectedRelationshipId: string | null,
): RelationshipFlowEdge[] {
  const routes = routeProjectRelationships(project);
  return project.relationships.flatMap((relationship) => {
    const hops = crossingsOver(
      relationship.id,
      routes,
      selectedRelationshipId,
    );
    const edge = relationshipToFlowEdge(
      relationship,
      selectedRelationshipId,
      project.tables,
      hops.length > 0 ? 12 : 2,
    );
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

  if (connection.source === connection.target) {
    if (sourceEnd.type !== "column" || targetEnd.type !== "column") {
      return null;
    }
    if (sourceEnd.columnId === targetEnd.columnId) {
      return null;
    }
  }

  if (sourceEnd.type === "table") {
    return {
      sourceTableId: connection.target,
      targetTableId: connection.source,
      ...(targetEnd.type === "column"
        ? { sourceColumnIds: [targetEnd.columnId] }
        : {}),
      createForeignKey: true,
      kind: "ONE_TO_MANY",
      sourceSide: targetEnd.side,
      targetSide: sourceEnd.side,
    };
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
