import type { CanvasPosition } from "@/domain/types";

export const TABLE_NODE_WIDTH = 240;
export const TABLE_HEADER_HEIGHT = 36;
export const COLUMN_ROW_HEIGHT = 26;
export const DEFAULT_TABLE_NODE_HEIGHT = 64;
export const MAX_RELATIONSHIP_WAYPOINTS = 12;

export function estimateTableHeight(columnCount: number): number {
  return TABLE_HEADER_HEIGHT + Math.max(columnCount, 1) * COLUMN_ROW_HEIGHT + 8;
}

const OVERLAP_THRESHOLD = 16;
const OVERLAP_STEP = 32;

export function nudgeAwayFromOccupied(
  position: CanvasPosition,
  occupied: readonly CanvasPosition[],
): CanvasPosition {
  let next = position;
  for (let index = 0; index < 24; index += 1) {
    const overlaps = occupied.some(
      (item) =>
        Math.abs(item.x - next.x) < OVERLAP_THRESHOLD &&
        Math.abs(item.y - next.y) < OVERLAP_THRESHOLD,
    );
    if (!overlaps) {
      return next;
    }
    next = { x: next.x + OVERLAP_STEP, y: next.y + OVERLAP_STEP };
  }
  return next;
}
