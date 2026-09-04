import type { CanvasPosition } from "@/domain/types";
import { DEFAULT_TABLE_NODE_HEIGHT, TABLE_NODE_WIDTH } from "@/lib/layout";

export const DEFAULT_CANVAS_VIEWPORT = { x: 40, y: 40, zoom: 1 } as const;

export interface CanvasViewportSnapshot {
  x: number;
  y: number;
  zoom: number;
  width: number;
  height: number;
}

let snapshot: CanvasViewportSnapshot | null = null;

export function setCanvasViewport(next: CanvasViewportSnapshot): void {
  snapshot = next;
}

export function clearCanvasViewport(): void {
  snapshot = null;
}

export function getCanvasViewport(): CanvasViewportSnapshot | null {
  return snapshot;
}

export function viewportCenterFlowPosition(
  view: CanvasViewportSnapshot,
): CanvasPosition {
  const zoom = view.zoom === 0 ? 1 : view.zoom;
  return {
    x: (view.width / 2 - view.x) / zoom,
    y: (view.height / 2 - view.y) / zoom,
  };
}

export function tablePositionAtViewportCenter(
  occupied: readonly CanvasPosition[] = [],
): CanvasPosition | null {
  if (!snapshot || snapshot.width <= 0 || snapshot.height <= 0) {
    return null;
  }

  const center = viewportCenterFlowPosition(snapshot);
  const topLeft = {
    x: Math.round(center.x - TABLE_NODE_WIDTH / 2),
    y: Math.round(center.y - DEFAULT_TABLE_NODE_HEIGHT / 2),
  };

  if (occupied.length === 0) {
    return topLeft;
  }

  const rightmost = occupied.reduce((best, point) =>
    point.x >= best.x ? point : best,
  );
  return {
    x: Math.round(rightmost.x + TABLE_NODE_WIDTH + 80),
    y: Math.round(rightmost.y),
  };
}

export function groupPositionAtViewport(
  occupied: readonly CanvasPosition[] = [],
): CanvasPosition | null {
  const tableSpot = tablePositionAtViewportCenter([]);
  if (occupied.length === 0) {
    return tableSpot;
  }

  const leftmost = occupied.reduce((best, point) =>
    point.x <= best.x ? point : best,
  );
  const lowest = occupied.reduce((best, point) =>
    point.y >= best.y ? point : best,
  );
  return {
    x: Math.round(leftmost.x),
    y: Math.round(lowest.y + DEFAULT_TABLE_NODE_HEIGHT + 64),
  };
}
