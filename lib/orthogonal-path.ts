import type { CanvasPosition, ConnectionSide } from "@/domain/types";

export type HandleSide = "top" | "right" | "bottom" | "left";

const HANDLE_DIR: Record<HandleSide, CanvasPosition> = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  top: { x: 0, y: -1 },
  bottom: { x: 0, y: 1 },
};

function formatCoord(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function almostEqual(left: number, right: number): boolean {
  return Math.abs(left - right) < 0.5;
}

function isHorizontal(side: HandleSide): boolean {
  return side === "left" || side === "right";
}

function offsetAlongHandle(
  point: CanvasPosition,
  side: HandleSide,
  amount: number,
): CanvasPosition {
  const dir = HANDLE_DIR[side];
  return {
    x: point.x + dir.x * amount,
    y: point.y + dir.y * amount,
  };
}

function samePoint(left: CanvasPosition, right: CanvasPosition): boolean {
  return almostEqual(left.x, right.x) && almostEqual(left.y, right.y);
}

function pushUnique(points: CanvasPosition[], point: CanvasPosition) {
  const prev = points[points.length - 1];
  if (prev && samePoint(prev, point)) {
    return;
  }
  points.push(point);
}

function isCollinear(
  a: CanvasPosition,
  b: CanvasPosition,
  c: CanvasPosition,
): boolean {
  return (
    (almostEqual(a.x, b.x) && almostEqual(b.x, c.x)) ||
    (almostEqual(a.y, b.y) && almostEqual(b.y, c.y))
  );
}

function isBetween(a: CanvasPosition, b: CanvasPosition, c: CanvasPosition): boolean {
  const onX = Math.min(a.x, c.x) - 0.5 <= b.x && b.x <= Math.max(a.x, c.x) + 0.5;
  const onY = Math.min(a.y, c.y) - 0.5 <= b.y && b.y <= Math.max(a.y, c.y) + 0.5;
  return onX && onY;
}

function compactOrthogonalPoints(
  points: readonly CanvasPosition[],
): CanvasPosition[] {
  const compact: CanvasPosition[] = [];
  for (const point of points) {
    pushUnique(compact, point);
    while (compact.length >= 3) {
      const a = compact[compact.length - 3];
      const b = compact[compact.length - 2];
      const c = compact[compact.length - 1];
      if (!a || !b || !c || !isCollinear(a, b, c) || !isBetween(a, b, c)) {
        break;
      }
      compact.splice(compact.length - 2, 1);
    }
  }
  return compact;
}

function appendElbow(
  points: CanvasPosition[],
  destination: CanvasPosition,
  verticalFirst: boolean,
) {
  const from = points[points.length - 1];
  if (!from) {
    points.push(destination);
    return;
  }
  if (almostEqual(from.x, destination.x) || almostEqual(from.y, destination.y)) {
    pushUnique(points, destination);
    return;
  }
  if (verticalFirst) {
    pushUnique(points, { x: from.x, y: destination.y });
  } else {
    pushUnique(points, { x: destination.x, y: from.y });
  }
  pushUnique(points, destination);
}

function longestSegmentMidpoint(points: readonly CanvasPosition[]): CanvasPosition {
  const start = points[0];
  if (!start) {
    return { x: 0, y: 0 };
  }
  let bestFrom = start;
  let bestTo = points[1] ?? start;
  let bestLength = 0;

  for (let index = 0; index < points.length - 1; index += 1) {
    const from = points[index];
    const to = points[index + 1];
    if (!from || !to) {
      continue;
    }
    const length = Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
    if (length > bestLength) {
      bestLength = length;
      bestFrom = from;
      bestTo = to;
    }
  }

  return midpoint(bestFrom, bestTo);
}

function distance(a: CanvasPosition, b: CanvasPosition): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function midpoint(
  left: CanvasPosition,
  right: CanvasPosition,
): CanvasPosition {
  return {
    x: (left.x + right.x) / 2,
    y: (left.y + right.y) / 2,
  };
}

export function roundPosition(position: CanvasPosition): CanvasPosition {
  return {
    x: Math.round(position.x),
    y: Math.round(position.y),
  };
}

export function asHandleSide(value: string): HandleSide {
  if (
    value === "top" ||
    value === "right" ||
    value === "bottom" ||
    value === "left"
  ) {
    return value;
  }
  return "right";
}

export function roundedOrthogonalPath(
  points: readonly CanvasPosition[],
  radius = 8,
): string {
  const start = points[0];
  if (!start) {
    return "";
  }
  if (points.length === 1) {
    return `M ${formatCoord(start.x)} ${formatCoord(start.y)}`;
  }

  let path = `M ${formatCoord(start.x)} ${formatCoord(start.y)}`;
  for (let index = 1; index < points.length - 1; index += 1) {
    const prev = points[index - 1];
    const current = points[index];
    const next = points[index + 1];
    if (!prev || !current || !next) {
      continue;
    }
    const bend = Math.min(
      distance(prev, current) / 2,
      distance(current, next) / 2,
      radius,
    );
    if (
      (almostEqual(prev.x, current.x) && almostEqual(current.x, next.x)) ||
      (almostEqual(prev.y, current.y) && almostEqual(current.y, next.y)) ||
      bend < 1
    ) {
      path += ` L ${formatCoord(current.x)} ${formatCoord(current.y)}`;
      continue;
    }
    if (almostEqual(prev.y, current.y)) {
      const xDir = prev.x < next.x ? -1 : 1;
      const yDir = prev.y < next.y ? 1 : -1;
      path += ` L ${formatCoord(current.x + bend * xDir)} ${formatCoord(current.y)}`;
      path += ` Q ${formatCoord(current.x)} ${formatCoord(current.y)} ${formatCoord(current.x)} ${formatCoord(current.y + bend * yDir)}`;
      continue;
    }
    const xDir = prev.x < next.x ? 1 : -1;
    const yDir = prev.y < next.y ? -1 : 1;
    path += ` L ${formatCoord(current.x)} ${formatCoord(current.y + bend * yDir)}`;
    path += ` Q ${formatCoord(current.x)} ${formatCoord(current.y)} ${formatCoord(current.x + bend * xDir)} ${formatCoord(current.y)}`;
  }

  const last = points[points.length - 1];
  if (last) {
    path += ` L ${formatCoord(last.x)} ${formatCoord(last.y)}`;
  }
  return path;
}

export function buildOrthogonalPath(points: readonly CanvasPosition[]): string {
  const expanded: CanvasPosition[] = [];
  for (const point of points) {
    if (expanded.length === 0) {
      expanded.push(point);
      continue;
    }
    appendElbow(expanded, point, false);
  }
  return roundedOrthogonalPath(compactOrthogonalPoints(expanded), 0);
}

export function buildRoutedRelationshipPath(input: {
  source: CanvasPosition;
  target: CanvasPosition;
  sourceSide: HandleSide;
  targetSide: HandleSide;
  waypoints?: readonly CanvasPosition[];
  offset?: number;
  borderRadius?: number;
}): { path: string; label: CanvasPosition; points: CanvasPosition[] } {
  const offset = input.offset ?? 20;
  const waypoints = input.waypoints ?? [];
  const points: CanvasPosition[] = [{ ...input.source }];
  pushUnique(points, offsetAlongHandle(input.source, input.sourceSide, offset));

  for (const waypoint of waypoints) {
    appendElbow(points, waypoint, isHorizontal(input.sourceSide));
  }

  const targetEntry = offsetAlongHandle(input.target, input.targetSide, offset);
  if (waypoints.length > 0) {
    appendElbow(points, targetEntry, !isHorizontal(input.targetSide));
  } else {
    appendElbow(points, targetEntry, isHorizontal(input.sourceSide));
  }
  pushUnique(points, { ...input.target });

  const compact = compactOrthogonalPoints(points);
  const label = longestSegmentMidpoint(compact);

  return {
    path: roundedOrthogonalPath(compact, input.borderRadius ?? 8),
    label,
    points: compact,
  };
}

export function chooseHandleSides(input: {
  sourceTable: { x: number; width: number };
  targetTable: { x: number; width: number };
  waypoints: readonly CanvasPosition[];
}): { sourceSide: ConnectionSide; targetSide: ConnectionSide } {
  const sourceCenter = input.sourceTable.x + input.sourceTable.width / 2;
  const targetCenter = input.targetTable.x + input.targetTable.width / 2;
  const first = input.waypoints[0];
  const last = input.waypoints[input.waypoints.length - 1] ?? first;

  if (!first || !last) {
    const sourceIsLeft = sourceCenter <= targetCenter;
    return {
      sourceSide: sourceIsLeft ? "right" : "left",
      targetSide: sourceIsLeft ? "left" : "right",
    };
  }

  return {
    sourceSide: first.x < sourceCenter ? "left" : "right",
    targetSide: last.x > targetCenter ? "right" : "left",
  };
}

export function nearestSegmentIndex(
  point: CanvasPosition,
  pathPoints: readonly CanvasPosition[],
): number {
  let bestIndex = 0;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (let index = 0; index < pathPoints.length - 1; index += 1) {
    const from = pathPoints[index];
    const to = pathPoints[index + 1];
    if (!from || !to) {
      continue;
    }
    const projected = projectOnSegment(point, from, to);
    const distanceToSegment =
      (projected.x - point.x) ** 2 + (projected.y - point.y) ** 2;
    if (distanceToSegment < bestDistance) {
      bestDistance = distanceToSegment;
      bestIndex = index;
    }
  }

  return bestIndex;
}

function projectOnSegment(
  point: CanvasPosition,
  from: CanvasPosition,
  to: CanvasPosition,
): CanvasPosition {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared < 1) {
    return from;
  }
  const t = Math.max(
    0,
    Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / lengthSquared),
  );
  return {
    x: from.x + dx * t,
    y: from.y + dy * t,
  };
}
