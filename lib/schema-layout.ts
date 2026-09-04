import type {
  CanvasPosition,
  DatabaseRelationship,
  DatabaseTable,
} from "@/domain/types";
import { estimateTableHeight, TABLE_NODE_WIDTH } from "@/lib/layout";

const COLUMN_GAP = 120;
const ROW_GAP = 48;

export function layoutSchemaGraph(
  tables: readonly DatabaseTable[],
  relationships: readonly Pick<
    DatabaseRelationship,
    "sourceTableId" | "targetTableId"
  >[],
  origin: CanvasPosition,
): DatabaseTable[] {
  const ranks = new Map<string, number>();
  const visiting = new Set<string>();

  function rankOf(tableId: string): number {
    const cached = ranks.get(tableId);
    if (cached !== undefined) {
      return cached;
    }
    if (visiting.has(tableId)) {
      return 0;
    }
    visiting.add(tableId);
    const parents = relationships
      .filter((relationship) => relationship.targetTableId === tableId)
      .map((relationship) => relationship.sourceTableId);
    const rank =
      parents.length === 0
        ? 0
        : Math.max(...parents.map((parentId) => rankOf(parentId))) + 1;
    visiting.delete(tableId);
    ranks.set(tableId, rank);
    return rank;
  }

  for (const table of tables) {
    rankOf(table.id);
  }

  const columns = new Map<number, DatabaseTable[]>();
  for (const table of tables) {
    const rank = ranks.get(table.id) ?? 0;
    const column = columns.get(rank) ?? [];
    column.push(table);
    columns.set(rank, column);
  }

  const positioned = new Map<string, CanvasPosition>();
  const orderedRanks = [...columns.keys()].sort((left, right) => left - right);

  for (const rank of orderedRanks) {
    const column = columns.get(rank) ?? [];
    let y = origin.y;
    for (const table of column) {
      positioned.set(table.id, {
        x: Math.round(origin.x + rank * (TABLE_NODE_WIDTH + COLUMN_GAP)),
        y: Math.round(y),
      });
      y += estimateTableHeight(table.columns.length) + ROW_GAP;
    }
  }

  return tables.map((table) => ({
    ...table,
    position: positioned.get(table.id) ?? table.position,
  }));
}

export function importOriginForProject(
  tables: readonly DatabaseTable[],
  fallback: CanvasPosition,
): CanvasPosition {
  if (tables.length === 0) {
    return fallback;
  }
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  for (const table of tables) {
    maxX = Math.max(maxX, table.position.x);
    minY = Math.min(minY, table.position.y);
  }
  return {
    x: Math.round(maxX + TABLE_NODE_WIDTH + COLUMN_GAP),
    y: Math.round(Number.isFinite(minY) ? minY : fallback.y),
  };
}
