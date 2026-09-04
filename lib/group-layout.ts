import type { CanvasPosition, DatabaseTable, TableGroup } from "@/domain/types";
import { estimateTableHeight, TABLE_NODE_WIDTH } from "@/lib/layout";

export const GROUP_PADDING = 28;
export const GROUP_HEADER = 36;
export const GROUP_COL_GAP = 32;
export const GROUP_ROW_GAP = 24;
export const DEFAULT_GROUP_WIDTH = 832;
export const DEFAULT_GROUP_HEIGHT = 420;

export function groupContainsPoint(
  group: TableGroup,
  point: CanvasPosition,
): boolean {
  return (
    point.x >= group.position.x &&
    point.x <= group.position.x + group.width &&
    point.y >= group.position.y &&
    point.y <= group.position.y + group.height
  );
}

export function findGroupAtPoint(
  groups: readonly TableGroup[],
  point: CanvasPosition,
): TableGroup | undefined {
  return [...groups].reverse().find((group) => groupContainsPoint(group, point));
}

export function findGroupForTable(
  groups: readonly TableGroup[],
  tableId: string,
): TableGroup | undefined {
  return groups.find((group) => group.tableIds.includes(tableId));
}

export function relativeToAbsolute(
  relative: CanvasPosition,
  origin: Pick<TableGroup, "position">,
): CanvasPosition {
  return {
    x: relative.x + origin.position.x,
    y: relative.y + origin.position.y,
  };
}

export function tableCenter(table: DatabaseTable): CanvasPosition {
  return {
    x: table.position.x + TABLE_NODE_WIDTH / 2,
    y: table.position.y + estimateTableHeight(table.columns.length) / 2,
  };
}

function membersOf(
  group: TableGroup,
  tables: readonly DatabaseTable[],
): DatabaseTable[] {
  return group.tableIds
    .map((tableId) => tables.find((table) => table.id === tableId))
    .filter((table): table is DatabaseTable => Boolean(table));
}

function columnsForCount(count: number): number {
  if (count <= 1) {
    return 1;
  }
  return Math.min(count, Math.max(2, Math.ceil(Math.sqrt(count))));
}

export function packTablesInGroup(
  group: TableGroup,
  tables: readonly DatabaseTable[],
): { group: TableGroup; tables: DatabaseTable[] } {
  const members = membersOf(group, tables);
  if (members.length === 0) {
    return { group, tables: [...tables] };
  }

  const columns = columnsForCount(members.length);
  const contentWidth =
    columns * TABLE_NODE_WIDTH + Math.max(0, columns - 1) * GROUP_COL_GAP;
  const innerLeft = group.position.x + GROUP_PADDING;
  const innerTop = group.position.y + GROUP_HEADER + GROUP_PADDING;

  let x = innerLeft;
  let y = innerTop;
  let column = 0;
  let rowHeight = 0;
  let maxY = innerTop;
  const positions = new Map<string, CanvasPosition>();

  for (const table of members) {
    const height = estimateTableHeight(table.columns.length);
    if (column >= columns) {
      column = 0;
      x = innerLeft;
      y += rowHeight + GROUP_ROW_GAP;
      rowHeight = 0;
    }
    positions.set(table.id, { x: Math.round(x), y: Math.round(y) });
    maxY = Math.max(maxY, y + height);
    x += TABLE_NODE_WIDTH + GROUP_COL_GAP;
    column += 1;
    rowHeight = Math.max(rowHeight, height);
  }

  return {
    group: {
      ...group,
      width: Math.max(
        group.width,
        Math.round(contentWidth + GROUP_PADDING * 2),
      ),
      height: Math.max(
        160,
        Math.round(maxY - group.position.y + GROUP_PADDING),
      ),
    },
    tables: tables.map((table) => {
      const position = positions.get(table.id);
      return position ? { ...table, position } : table;
    }),
  };
}

export function expandGroupToContain(
  group: TableGroup,
  tables: readonly DatabaseTable[],
): TableGroup {
  const members = membersOf(group, tables);
  if (members.length === 0) {
    return group;
  }

  let left = group.position.x;
  let top = group.position.y;
  let right = group.position.x + group.width;
  let bottom = group.position.y + group.height;

  for (const table of members) {
    const height = estimateTableHeight(table.columns.length);
    left = Math.min(left, table.position.x - GROUP_PADDING);
    top = Math.min(top, table.position.y - GROUP_HEADER - GROUP_PADDING);
    right = Math.max(right, table.position.x + TABLE_NODE_WIDTH + GROUP_PADDING);
    bottom = Math.max(bottom, table.position.y + height + GROUP_PADDING);
  }

  return {
    ...group,
    position: { x: Math.round(left), y: Math.round(top) },
    width: Math.max(240, Math.round(right - left)),
    height: Math.max(160, Math.round(bottom - top)),
  };
}

export function fitGroupToTables(
  group: TableGroup,
  tables: readonly DatabaseTable[],
): TableGroup {
  return expandGroupToContain(group, tables);
}
