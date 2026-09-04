import { describe, expect, it } from "vitest";

import {
  crossingsOver,
  orthogonalCrossing,
  orthogonalPathWithJumps,
  separateParallelRoutes,
} from "@/lib/edge-jumps";

describe("edge jumps", () => {
  it("finds an interior crossing between a horizontal and a vertical segment", () => {
    expect(
      orthogonalCrossing(
        { x: 0, y: 40 },
        { x: 100, y: 40 },
        { x: 50, y: 0 },
        { x: 50, y: 80 },
      ),
    ).toEqual({ x: 50, y: 40 });
  });

  it("ignores T-junctions at a segment end", () => {
    expect(
      orthogonalCrossing(
        { x: 0, y: 40 },
        { x: 50, y: 40 },
        { x: 50, y: 0 },
        { x: 50, y: 80 },
      ),
    ).toBeNull();
  });

  it("separates overlapping parallel segments", () => {
    const separated = separateParallelRoutes([
      {
        id: "a",
        points: [
          { x: 0, y: 10 },
          { x: 20, y: 10 },
          { x: 20, y: 40 },
          { x: 120, y: 40 },
          { x: 120, y: 10 },
          { x: 140, y: 10 },
        ],
      },
      {
        id: "b",
        points: [
          { x: 0, y: 80 },
          { x: 20, y: 80 },
          { x: 20, y: 40 },
          { x: 120, y: 40 },
          { x: 120, y: 80 },
          { x: 140, y: 80 },
        ],
      },
    ]);
    const aBar = separated[0]?.points[2];
    const bBar = separated[1]?.points[2];
    expect(aBar && bBar).toBeTruthy();
    if (!aBar || !bBar) {
      return;
    }
    expect(Math.abs(aBar.y - bBar.y)).toBeGreaterThan(8);
  });

  it("draws a hop arc on the upper line at a crossing", () => {
    const routes = [
      {
        id: "under",
        points: [
          { x: 0, y: 40 },
          { x: 100, y: 40 },
        ],
      },
      {
        id: "over",
        points: [
          { x: 50, y: 0 },
          { x: 50, y: 80 },
        ],
      },
    ];
    const hops = crossingsOver("over", routes, "over");
    expect(hops).toEqual([{ x: 50, y: 40 }]);
    const { path, hopPath } = orthogonalPathWithJumps(routes[1]!.points, hops);
    expect(path).toContain("A 8 8");
    expect(hopPath).toContain("A 8 8");
  });
});
