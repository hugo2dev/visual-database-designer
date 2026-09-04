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
  keepMinimum = 0,
): CanvasPosition[] {
  const compact: CanvasPosition[] = [];
  for (const point of points) {
    pushUnique(compact, point);
    while (compact.length >= 3) {
      if (keepMinimum > 0 && compact.length <= keepMinimum) {
        break;
      }
      const a = compact[compact.length - 3];
      const b = compact[compact.length - 2];
      const c = compact[compact.length - 1];
      if (!a || !b || !c || !isCollinear(a, b, c) || !isBetween(a, b, c)) {
        break;
      }
      if (keepMinimum > 0 && compact.length - 1 < keepMinimum) {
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

export function longestSegmentMidpoint(points: readonly CanvasPosition[]): CanvasPosition {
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

  const compact = compactOrthogonalPoints(points, 4);
  const label = longestSegmentMidpoint(compact);

  return {
    path: roundedOrthogonalPath(compact, input.borderRadius ?? 8),
    label,
    points: compact,
  };
}

export function buildRelationshipRoute(input: {
  source: CanvasPosition;
  target: CanvasPosition;
  sourceSide: HandleSide;
  targetSide: HandleSide;
  waypoints?: readonly CanvasPosition[];
  offset?: number;
  borderRadius?: number;
}): { path: string; label: CanvasPosition; points: CanvasPosition[] } {
  return buildRoutedRelationshipPath(input);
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

export function translatePositions(
  points: readonly CanvasPosition[],
  delta: CanvasPosition,
): CanvasPosition[] {
  return points.map((point) =>
    roundPosition({
      x: point.x + delta.x,
      y: point.y + delta.y,
    }),
  );
}

export function channelWaypointFromPath(
  waypoints: readonly CanvasPosition[],
  fallback: CanvasPosition,
): CanvasPosition {
  if (waypoints.length === 1 && waypoints[0]) {
    return roundPosition(waypoints[0]);
  }
  if (waypoints.length >= 2) {
    const first = waypoints[0];
    const last = waypoints[waypoints.length - 1];
    if (first && last) {
      return roundPosition(midpoint(first, last));
    }
  }
  return roundPosition(fallback);
}

export function stubAlongSide(
  point: CanvasPosition,
  side: HandleSide,
  amount = 24,
): CanvasPosition {
  return roundPosition(offsetAlongHandle(point, side, amount));
}

const HANDLE_STUB = 20;
const BEND_OFFSET = 24;

export function isHorizontalSegment(
  from: CanvasPosition,
  to: CanvasPosition,
): boolean {
  return Math.abs(to.x - from.x) >= Math.abs(to.y - from.y);
}

function isOrthogonalPolyline(points: readonly CanvasPosition[]): boolean {
  for (let index = 0; index < points.length - 1; index += 1) {
    const from = points[index];
    const to = points[index + 1];
    if (!from || !to) {
      return false;
    }
    if (!almostEqual(from.x, to.x) && !almostEqual(from.y, to.y)) {
      return false;
    }
  }
  return true;
}

export function routeInterior(points: readonly CanvasPosition[]): CanvasPosition[] {
  const compact = compactOrthogonalPoints(
    points.map((point) => roundPosition(point)),
  );
  if (compact.length <= 4) {
    return [];
  }
  return compact.slice(2, -2);
}

function withHandleStubs(
  points: readonly CanvasPosition[],
  sourceSide: HandleSide,
  targetSide: HandleSide,
  offset = HANDLE_STUB,
): CanvasPosition[] {
  if (points.length >= 4) {
    return points.map((point) => ({ ...point }));
  }
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) {
    return points.map((point) => ({ ...point }));
  }
  return [
    { ...first },
    roundPosition(offsetAlongHandle(first, sourceSide, offset)),
    roundPosition(offsetAlongHandle(last, targetSide, offset)),
    { ...last },
  ];
}

export function slideOrthogonalSegment(input: {
  points: readonly CanvasPosition[];
  segmentIndex: number;
  pointer: CanvasPosition;
  sourceSide: HandleSide;
  targetSide: HandleSide;
  sourceTable: { x: number; width: number };
  targetTable: { x: number; width: number };
}): {
  points: CanvasPosition[];
  sourceSide: HandleSide;
  targetSide: HandleSide;
} {
  const expandedFromShort = input.points.length < 4;
  const original = withHandleStubs(
    input.points,
    input.sourceSide,
    input.targetSide,
  );
  const count = original.length;
  if (count < 2) {
    return {
      points: original,
      sourceSide: input.sourceSide,
      targetSide: input.targetSide,
    };
  }

  let index = Math.max(0, Math.min(input.segmentIndex, count - 2));
  if (expandedFromShort) {
    index = Math.min(Math.max(index, 1), Math.max(1, count - 3));
  }
  const start = original[index];
  const end = original[index + 1];
  if (!start || !end) {
    return {
      points: original,
      sourceSide: input.sourceSide,
      targetSide: input.targetSide,
    };
  }

  const route = original.map((point) => ({ ...point }));
  let sourceSide = input.sourceSide;
  let targetSide = input.targetSide;
  const horizontal = isHorizontalSegment(start, end);

  if (horizontal) {
    const y = Math.round(input.pointer.y);
    route[index] = { x: start.x, y };
    route[index + 1] = { x: end.x, y };
  } else {
    let x = Math.round(input.pointer.x);
    const sourceAdjacent = index <= 1;
    const targetAdjacent = index >= count - 3;

    if (sourceAdjacent && (sourceSide === "left" || sourceSide === "right")) {
      const left = input.sourceTable.x;
      const right = input.sourceTable.x + input.sourceTable.width;
      if (x < left) {
        sourceSide = "left";
      } else if (x > right) {
        sourceSide = "right";
      }
      x =
        sourceSide === "left"
          ? Math.min(x, left - HANDLE_STUB)
          : Math.max(x, right + HANDLE_STUB);
    }

    if (targetAdjacent && (targetSide === "left" || targetSide === "right")) {
      const left = input.targetTable.x;
      const right = input.targetTable.x + input.targetTable.width;
      if (x < left) {
        targetSide = "left";
      } else if (x > right) {
        targetSide = "right";
      }
      x =
        targetSide === "left"
          ? Math.min(x, left - HANDLE_STUB)
          : Math.max(x, right + HANDLE_STUB);
    }

    route[index] = { x, y: start.y };
    route[index + 1] = { x, y: end.y };
  }

  const first = original[0];
  const last = original[count - 1];
  if (first && sourceSide === input.sourceSide) {
    route[0] = { ...first };
  }
  if (last && targetSide === input.targetSide) {
    route[count - 1] = { ...last };
  }

  if (first && sourceSide !== input.sourceSide && (sourceSide === "left" || sourceSide === "right")) {
    route[0] = {
      x:
        sourceSide === "left"
          ? input.sourceTable.x
          : input.sourceTable.x + input.sourceTable.width,
      y: first.y,
    };
  }

  if (last && targetSide !== input.targetSide && (targetSide === "left" || targetSide === "right")) {
    route[count - 1] = {
      x:
        targetSide === "left"
          ? input.targetTable.x
          : input.targetTable.x + input.targetTable.width,
      y: last.y,
    };
  }

  if (!isOrthogonalPolyline(route)) {
    const expanded = expandLockedSegment(
      original,
      index,
      input.pointer,
      horizontal,
    );
    if (expanded) {
      return {
        points: compactOrthogonalPoints(expanded, 4),
        sourceSide,
        targetSide,
      };
    }
    return {
      points: original,
      sourceSide: input.sourceSide,
      targetSide: input.targetSide,
    };
  }

  return {
    points: compactOrthogonalPoints(route, 4),
    sourceSide,
    targetSide,
  };
}

function expandLockedSegment(
  points: readonly CanvasPosition[],
  segmentIndex: number,
  pointer: CanvasPosition,
  horizontal: boolean,
): CanvasPosition[] | null {
  if (segmentIndex < 0 || segmentIndex > points.length - 2) {
    return null;
  }

  const start = points[segmentIndex];
  const end = points[segmentIndex + 1];
  const first = points[0];
  const last = points[points.length - 1];
  if (!start || !end || !first || !last) {
    return null;
  }

  const extra = horizontal
    ? [
        { x: start.x, y: Math.round(pointer.y) },
        { x: end.x, y: Math.round(pointer.y) },
      ]
    : [
        { x: Math.round(pointer.x), y: start.y },
        { x: Math.round(pointer.x), y: end.y },
      ];

  const expanded = [
    ...points.slice(0, segmentIndex + 1).map((point) => ({ ...point })),
    ...extra,
    ...points.slice(segmentIndex + 1).map((point) => ({ ...point })),
  ];
  expanded[0] = { ...first };
  expanded[expanded.length - 1] = { ...last };

  if (!isOrthogonalPolyline(expanded)) {
    return null;
  }

  return expanded;
}

export function moveOrthogonalSegment(
  points: readonly CanvasPosition[],
  segmentIndex: number,
  pointer: CanvasPosition,
): CanvasPosition[] {
  return slideOrthogonalSegment({
    points,
    segmentIndex,
    pointer,
    sourceSide: "right",
    targetSide: "left",
    sourceTable: { x: -10_000, width: 1 },
    targetTable: { x: 10_000, width: 1 },
  }).points;
}

export function insertOrthogonalBend(
  points: readonly CanvasPosition[],
  segmentIndex: number,
  click: CanvasPosition,
  sourceSide: HandleSide = "right",
  targetSide: HandleSide = "left",
): CanvasPosition[] {
  if (points.length < 2) {
    return points.map((point) => ({ ...point }));
  }

  const expandedFromShort = points.length < 4;
  const route = withHandleStubs(points, sourceSide, targetSide);
  let index = Math.max(0, Math.min(segmentIndex, route.length - 2));
  if (expandedFromShort) {
    index = Math.min(Math.max(index, 1), Math.max(1, route.length - 3));
  }
  const from = route[index];
  const to = route[index + 1];
  if (!from || !to) {
    return route;
  }

  const projected = projectOnSegment(click, from, to);
  const horizontal = isHorizontalSegment(from, to);
  const pointer = horizontal
    ? {
        x: Math.round(click.x),
        y: Math.round(
          almostEqual(click.y, projected.y)
            ? projected.y + (click.y >= projected.y ? BEND_OFFSET : -BEND_OFFSET)
            : click.y,
        ),
      }
    : {
        x: Math.round(
          almostEqual(click.x, projected.x)
            ? projected.x + (click.x >= projected.x ? BEND_OFFSET : -BEND_OFFSET)
            : click.x,
        ),
        y: Math.round(click.y),
      };

  const expanded = expandLockedSegment(route, index, pointer, horizontal);
  return expanded ? compactOrthogonalPoints(expanded, 4) : route;
}

export function moveRouteVertex(
  points: readonly CanvasPosition[],
  vertexIndex: number,
  pointer: CanvasPosition,
): CanvasPosition[] {
  if (vertexIndex <= 0 || vertexIndex >= points.length - 1) {
    return points.map((point) => ({ ...point }));
  }
  const route = points.map((point) => ({ ...point }));
  route[vertexIndex] = roundPosition(pointer);
  return compactOrthogonalPoints(route);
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
