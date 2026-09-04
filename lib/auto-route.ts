import type {
  CanvasPosition,
  ConnectionSide,
  DatabaseTable,
} from "@/domain/types";
import {
  COLUMN_ROW_HEIGHT,
  estimateTableHeight,
  TABLE_HEADER_HEIGHT,
  TABLE_NODE_WIDTH,
} from "@/lib/layout";

const STUB = 24;
const MARGIN = 28;
const LANE_GAP = 18;
const SIDES: ConnectionSide[] = ["left", "right"];

export interface TableBox {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export function tableBox(table: DatabaseTable): TableBox {
  return {
    id: table.id,
    x: table.position.x,
    y: table.position.y,
    width: TABLE_NODE_WIDTH,
    height: estimateTableHeight(table.columns.length),
  };
}

export function columnAnchorY(table: DatabaseTable, columnId: string): number {
  const index = Math.max(
    0,
    table.columns.findIndex((column) => column.id === columnId),
  );
  return (
    table.position.y +
    TABLE_HEADER_HEIGHT +
    index * COLUMN_ROW_HEIGHT +
    COLUMN_ROW_HEIGHT / 2
  );
}

export function portOnSide(
  box: TableBox,
  side: ConnectionSide,
  y: number,
): CanvasPosition {
  return {
    x: Math.round(side === "left" ? box.x : box.x + box.width),
    y: Math.round(y),
  };
}

export function chooseAutoHandleSides(
  source: TableBox,
  target: TableBox,
): { sourceSide: ConnectionSide; targetSide: ConnectionSide } {
  const sourceCenter = source.x + source.width / 2;
  const targetCenter = target.x + target.width / 2;
  const dx = targetCenter - sourceCenter;
  const horizontalGap = Math.abs(dx) - (source.width + target.width) / 2;

  if (horizontalGap > 12) {
    return dx > 0
      ? { sourceSide: "right", targetSide: "left" }
      : { sourceSide: "left", targetSide: "right" };
  }

  return { sourceSide: "right", targetSide: "right" };
}

function almostEqual(left: number, right: number): boolean {
  return Math.abs(left - right) < 0.5;
}

function inflate(box: TableBox, pad: number): TableBox {
  return {
    id: box.id,
    x: box.x - pad,
    y: box.y - pad,
    width: box.width + pad * 2,
    height: box.height + pad * 2,
  };
}

function stubOf(point: CanvasPosition, side: ConnectionSide, extra = 0): CanvasPosition {
  const amount = STUB + extra;
  return {
    x: Math.round(point.x + (side === "left" ? -amount : amount)),
    y: Math.round(point.y),
  };
}

function segmentHitsBox(
  from: CanvasPosition,
  to: CanvasPosition,
  box: TableBox,
): boolean {
  const left = box.x;
  const right = box.x + box.width;
  const top = box.y;
  const bottom = box.y + box.height;

  if (almostEqual(from.y, to.y)) {
    const y = from.y;
    if (y <= top || y >= bottom) {
      return false;
    }
    const lo = Math.min(from.x, to.x);
    const hi = Math.max(from.x, to.x);
    return hi > left && lo < right;
  }

  if (almostEqual(from.x, to.x)) {
    const x = from.x;
    if (x <= left || x >= right) {
      return false;
    }
    const lo = Math.min(from.y, to.y);
    const hi = Math.max(from.y, to.y);
    return hi > top && lo < bottom;
  }

  return true;
}

function pathHitsBoxes(
  points: readonly CanvasPosition[],
  boxes: readonly TableBox[],
  anchors?: { sourceId: string; targetId: string },
): boolean {
  const lastIndex = points.length - 2;
  for (let index = 0; index < points.length - 1; index += 1) {
    const from = points[index];
    const to = points[index + 1];
    if (!from || !to) {
      continue;
    }
    for (const box of boxes) {
      if (anchors && index === 0 && box.id === anchors.sourceId) {
        continue;
      }
      if (anchors && index === lastIndex && box.id === anchors.targetId) {
        continue;
      }
      if (segmentHitsBox(from, to, box)) {
        return true;
      }
    }
  }
  return false;
}

function manhattanLength(points: readonly CanvasPosition[]): number {
  let length = 0;
  for (let index = 0; index < points.length - 1; index += 1) {
    const from = points[index];
    const to = points[index + 1];
    if (!from || !to) {
      continue;
    }
    length += Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
  }
  return length;
}

function compact(points: readonly CanvasPosition[]): CanvasPosition[] {
  const next: CanvasPosition[] = [];
  for (const point of points) {
    const prev = next[next.length - 1];
    if (prev && almostEqual(prev.x, point.x) && almostEqual(prev.y, point.y)) {
      continue;
    }
    next.push({ x: Math.round(point.x), y: Math.round(point.y) });
  }
  return next;
}

function unionBoxes(boxes: readonly TableBox[]): TableBox | null {
  if (boxes.length === 0) {
    return null;
  }
  let left = Number.POSITIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;
  for (const box of boxes) {
    left = Math.min(left, box.x);
    top = Math.min(top, box.y);
    right = Math.max(right, box.x + box.width);
    bottom = Math.max(bottom, box.y + box.height);
  }
  return {
    id: "union",
    x: left,
    y: top,
    width: right - left,
    height: bottom - top,
  };
}

function candidatePaths(
  source: CanvasPosition,
  target: CanvasPosition,
  start: CanvasPosition,
  end: CanvasPosition,
  blockers: TableBox | null,
  laneShift: number,
): CanvasPosition[][] {
  const barY = Math.round((start.y + end.y) / 2 + laneShift);
  const paths: CanvasPosition[][] = [
    compact([
      source,
      start,
      { x: start.x, y: barY },
      { x: end.x, y: barY },
      end,
      target,
    ]),
  ];

  if (Math.abs(laneShift) < 1) {
    paths.push(
      compact([source, start, { x: end.x, y: start.y }, end, target]),
      compact([source, start, { x: start.x, y: end.y }, end, target]),
    );
  }

  if (!blockers) {
    return paths;
  }

  const top = blockers.y - MARGIN + laneShift;
  const bottom = blockers.y + blockers.height + MARGIN + laneShift;
  const left = blockers.x - MARGIN + laneShift;
  const right = blockers.x + blockers.width + MARGIN + laneShift;

  paths.push(
    compact([
      source,
      start,
      { x: start.x, y: top },
      { x: end.x, y: top },
      end,
      target,
    ]),
    compact([
      source,
      start,
      { x: start.x, y: bottom },
      { x: end.x, y: bottom },
      end,
      target,
    ]),
    compact([
      source,
      start,
      { x: left, y: start.y },
      { x: left, y: end.y },
      end,
      target,
    ]),
    compact([
      source,
      start,
      { x: right, y: start.y },
      { x: right, y: end.y },
      end,
      target,
    ]),
    compact([
      source,
      start,
      { x: start.x, y: top },
      { x: right, y: top },
      { x: right, y: end.y },
      end,
      target,
    ]),
    compact([
      source,
      start,
      { x: start.x, y: bottom },
      { x: left, y: bottom },
      { x: left, y: end.y },
      end,
      target,
    ]),
  );

  return paths;
}

export function autoRouteRelationship(input: {
  source: CanvasPosition;
  target: CanvasPosition;
  sourceSide: ConnectionSide;
  targetSide: ConnectionSide;
  obstacles: readonly TableBox[];
  sourceId?: string;
  targetId?: string;
  lane?: number;
  laneCount?: number;
}): CanvasPosition[] {
  const lane = input.lane ?? 0;
  const laneCount = Math.max(input.laneCount ?? 1, 1);
  const laneShift = (lane - (laneCount - 1) / 2) * LANE_GAP;
  const extraStub =
    input.sourceSide === input.targetSide ? Math.abs(laneShift) : 0;
  const start = stubOf(input.source, input.sourceSide, extraStub);
  const end = stubOf(input.target, input.targetSide, extraStub);
  const obstacles = input.obstacles.map((box) => inflate(box, 8));
  const blockers = unionBoxes(
    obstacles.filter(
      (box) => box.id !== input.sourceId && box.id !== input.targetId,
    ),
  );
  const anchors =
    input.sourceId && input.targetId
      ? { sourceId: input.sourceId, targetId: input.targetId }
      : undefined;

  const ranked = candidatePaths(
    input.source,
    input.target,
    start,
    end,
    blockers,
    laneShift,
  )
    .map((points) => ({
      points,
      blocked: pathHitsBoxes(points, obstacles, anchors),
      length: manhattanLength(points),
      corners: Math.max(0, points.length - 2),
    }))
    .sort((left, right) => {
      if (left.blocked !== right.blocked) {
        return left.blocked ? 1 : -1;
      }
      if (left.corners !== right.corners) {
        return left.corners - right.corners;
      }
      return left.length - right.length;
    });

  return (
    ranked[0]?.points ?? compact([input.source, start, end, input.target])
  );
}

export function pickBestAutoRoute(input: {
  sourceBox: TableBox;
  targetBox: TableBox;
  sourceY: number;
  targetY: number;
  obstacles: readonly TableBox[];
  lane?: number;
  laneCount?: number;
}): {
  points: CanvasPosition[];
  sourceSide: ConnectionSide;
  targetSide: ConnectionSide;
} {
  const preferred = chooseAutoHandleSides(input.sourceBox, input.targetBox);
  const scored = SIDES.flatMap((sourceSide) =>
    SIDES.map((targetSide) => {
      const points = autoRouteRelationship({
        source: portOnSide(input.sourceBox, sourceSide, input.sourceY),
        target: portOnSide(input.targetBox, targetSide, input.targetY),
        sourceSide,
        targetSide,
        obstacles: input.obstacles,
        sourceId: input.sourceBox.id,
        targetId: input.targetBox.id,
        lane: input.lane,
        laneCount: input.laneCount,
      });
      const blocked = pathHitsBoxes(
        points,
        input.obstacles.map((box) => inflate(box, 8)),
        { sourceId: input.sourceBox.id, targetId: input.targetBox.id },
      );
      return {
        points,
        sourceSide,
        targetSide,
        blocked,
        length: manhattanLength(points),
        preferred:
          sourceSide === preferred.sourceSide &&
          targetSide === preferred.targetSide,
      };
    }),
  ).sort((left, right) => {
    if (left.blocked !== right.blocked) {
      return left.blocked ? 1 : -1;
    }
    if (left.preferred !== right.preferred) {
      return left.preferred ? -1 : 1;
    }
    return left.length - right.length;
  });

  return (
    scored[0] ?? {
      points: autoRouteRelationship({
        source: portOnSide(input.sourceBox, preferred.sourceSide, input.sourceY),
        target: portOnSide(input.targetBox, preferred.targetSide, input.targetY),
        sourceSide: preferred.sourceSide,
        targetSide: preferred.targetSide,
        obstacles: input.obstacles,
        sourceId: input.sourceBox.id,
        targetId: input.targetBox.id,
        lane: input.lane,
        laneCount: input.laneCount,
      }),
      sourceSide: preferred.sourceSide,
      targetSide: preferred.targetSide,
    }
  );
}
