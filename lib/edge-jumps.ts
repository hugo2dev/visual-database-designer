import type { CanvasPosition } from "@/domain/types";

export const JUMP_RADIUS = 8;
export const PARALLEL_GAP = 12;

function almostEqual(left: number, right: number): boolean {
  return Math.abs(left - right) < 1.5;
}

function formatCoord(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function distance(from: CanvasPosition, to: CanvasPosition): number {
  return Math.hypot(to.x - from.x, to.y - from.y);
}

function isHorizontal(from: CanvasPosition, to: CanvasPosition): boolean {
  return almostEqual(from.y, to.y);
}

function isVertical(from: CanvasPosition, to: CanvasPosition): boolean {
  return almostEqual(from.x, to.x);
}

function strictlyBetween(value: number, start: number, end: number): boolean {
  const lo = Math.min(start, end);
  const hi = Math.max(start, end);
  return value > lo + 1 && value < hi - 1;
}

function rangesOverlap(
  a1: number,
  a2: number,
  b1: number,
  b2: number,
  min = 8,
): boolean {
  const overlap =
    Math.min(Math.max(a1, a2), Math.max(b1, b2)) -
    Math.max(Math.min(a1, a2), Math.min(b1, b2));
  return overlap >= min;
}

export function orthogonalCrossing(
  a1: CanvasPosition,
  a2: CanvasPosition,
  b1: CanvasPosition,
  b2: CanvasPosition,
): CanvasPosition | null {
  if (isHorizontal(a1, a2) && isVertical(b1, b2)) {
    const point = { x: b1.x, y: a1.y };
    if (
      strictlyBetween(point.x, a1.x, a2.x) &&
      strictlyBetween(point.y, b1.y, b2.y)
    ) {
      return point;
    }
  }
  if (isVertical(a1, a2) && isHorizontal(b1, b2)) {
    const point = { x: a1.x, y: b1.y };
    if (
      strictlyBetween(point.y, a1.y, a2.y) &&
      strictlyBetween(point.x, b1.x, b2.x)
    ) {
      return point;
    }
  }
  return null;
}

export interface RoutedEdge {
  id: string;
  points: CanvasPosition[];
}

function cloneRoutes(routes: readonly RoutedEdge[]): RoutedEdge[] {
  return routes.map((route) => ({
    id: route.id,
    points: route.points.map((point) => ({ x: point.x, y: point.y })),
  }));
}

function shiftSegment(
  points: CanvasPosition[],
  index: number,
  dx: number,
  dy: number,
): void {
  const from = points[index];
  const to = points[index + 1];
  if (!from || !to) {
    return;
  }
  from.x += dx;
  from.y += dy;
  to.x += dx;
  to.y += dy;
}

export function separateParallelRoutes(
  routes: readonly RoutedEdge[],
  gap = PARALLEL_GAP,
): RoutedEdge[] {
  const next = cloneRoutes(routes);
  for (let pass = 0; pass < 5; pass += 1) {
    let moved = false;
    for (let left = 0; left < next.length; left += 1) {
      for (let right = left + 1; right < next.length; right += 1) {
        const a = next[left];
        const b = next[right];
        if (!a || !b) {
          continue;
        }
        for (let ai = 1; ai < a.points.length - 2; ai += 1) {
          const a1 = a.points[ai];
          const a2 = a.points[ai + 1];
          if (!a1 || !a2) {
            continue;
          }
          for (let bi = 1; bi < b.points.length - 2; bi += 1) {
            const b1 = b.points[bi];
            const b2 = b.points[bi + 1];
            if (!b1 || !b2) {
              continue;
            }
            if (
              isHorizontal(a1, a2) &&
              isHorizontal(b1, b2) &&
              almostEqual(a1.y, b1.y) &&
              rangesOverlap(a1.x, a2.x, b1.x, b2.x)
            ) {
              shiftSegment(b.points, bi, 0, gap);
              moved = true;
            }
            if (
              isVertical(a1, a2) &&
              isVertical(b1, b2) &&
              almostEqual(a1.x, b1.x) &&
              rangesOverlap(a1.y, a2.y, b1.y, b2.y)
            ) {
              shiftSegment(b.points, bi, gap, 0);
              moved = true;
            }
          }
        }
      }
    }
    if (!moved) {
      break;
    }
  }
  return next;
}

export function crossingsOver(
  edgeId: string,
  routes: readonly RoutedEdge[],
  selectedId?: string | null,
): CanvasPosition[] {
  const self = routes.find((route) => route.id === edgeId);
  if (!self) {
    return [];
  }
  const hops: CanvasPosition[] = [];
  for (const other of routes) {
    if (other.id === edgeId) {
      continue;
    }
    const selfOnTop =
      selectedId === edgeId ||
      (selectedId !== other.id && edgeId > other.id);
    if (!selfOnTop) {
      continue;
    }
    for (let si = 0; si < self.points.length - 1; si += 1) {
      const s1 = self.points[si];
      const s2 = self.points[si + 1];
      if (!s1 || !s2) {
        continue;
      }
      for (let oi = 0; oi < other.points.length - 1; oi += 1) {
        const o1 = other.points[oi];
        const o2 = other.points[oi + 1];
        if (!o1 || !o2) {
          continue;
        }
        const point = orthogonalCrossing(s1, s2, o1, o2);
        if (point) {
          hops.push(point);
        }
      }
    }
  }
  return hops;
}

function hopSweep(from: CanvasPosition, to: CanvasPosition): 0 | 1 {
  if (isHorizontal(from, to)) {
    return from.x <= to.x ? 0 : 1;
  }
  return from.y <= to.y ? 1 : 0;
}

export function orthogonalPathWithJumps(
  points: readonly CanvasPosition[],
  jumps: readonly CanvasPosition[],
  radius = JUMP_RADIUS,
): { path: string; hopPath: string } {
  const start = points[0];
  if (!start) {
    return { path: "", hopPath: "" };
  }

  let path = `M ${formatCoord(start.x)} ${formatCoord(start.y)}`;
  let hopPath = "";

  for (let index = 0; index < points.length - 1; index += 1) {
    const from = points[index];
    const to = points[index + 1];
    if (!from || !to) {
      continue;
    }
    const length = distance(from, to);
    if (length < 1) {
      continue;
    }
    const ux = (to.x - from.x) / length;
    const uy = (to.y - from.y) / length;
    const onSegment = jumps
      .map((jump) => ({
        jump,
        t: (jump.x - from.x) * ux + (jump.y - from.y) * uy,
      }))
      .filter(
        (item) =>
          item.t > radius + 2 &&
          item.t < length - radius - 2 &&
          Math.abs((item.jump.x - from.x) * uy - (item.jump.y - from.y) * ux) < 1.5,
      )
      .sort((left, right) => left.t - right.t);

    const sweep = hopSweep(from, to);
    let cursor = 0;
    for (const item of onSegment) {
      const enterT = item.t - radius;
      const exitT = item.t + radius;
      if (enterT > cursor) {
        path += ` L ${formatCoord(from.x + ux * enterT)} ${formatCoord(from.y + uy * enterT)}`;
      }
      const exitX = from.x + ux * exitT;
      const exitY = from.y + uy * exitT;
      const enterX = from.x + ux * enterT;
      const enterY = from.y + uy * enterT;
      const arc = ` A ${radius} ${radius} 0 0 ${sweep} ${formatCoord(exitX)} ${formatCoord(exitY)}`;
      hopPath += `M ${formatCoord(enterX)} ${formatCoord(enterY)}${arc}`;
      path += arc;
      cursor = exitT;
    }
    path += ` L ${formatCoord(to.x)} ${formatCoord(to.y)}`;
  }

  return { path, hopPath };
}
