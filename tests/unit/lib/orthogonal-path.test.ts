import { describe, expect, it } from "vitest";

import {
  buildOrthogonalPath,
  buildRoutedRelationshipPath,
  chooseHandleSides,
  midpoint,
  nearestSegmentIndex,
  roundPosition,
} from "@/lib/orthogonal-path";

describe("orthogonal path", () => {
  it("builds a stepped path through waypoints", () => {
    expect(
      buildOrthogonalPath([
        { x: 0, y: 0 },
        { x: 40, y: 20 },
        { x: 80, y: 20 },
      ]),
    ).toBe("M 0 0 L 40 0 L 40 20 L 80 20");
  });

  it("routes a relationship through a dragged point so the line grows", () => {
    const routed = buildRoutedRelationshipPath({
      source: { x: 0, y: 50 },
      target: { x: 300, y: 80 },
      sourceSide: "right",
      targetSide: "left",
      waypoints: [{ x: 150, y: 200 }],
      borderRadius: 0,
    });

    expect(routed.points).toEqual([
      { x: 0, y: 50 },
      { x: 20, y: 50 },
      { x: 20, y: 200 },
      { x: 280, y: 200 },
      { x: 280, y: 80 },
      { x: 300, y: 80 },
    ]);
    expect(routed.label).toEqual({ x: 150, y: 200 });
    expect(routed.path).toContain("L 20 200");
    expect(routed.path).toContain("L 280 200");
  });

  it("flips the detour when the waypoint is on the other side", () => {
    const routed = buildRoutedRelationshipPath({
      source: { x: 0, y: 50 },
      target: { x: 300, y: 80 },
      sourceSide: "right",
      targetSide: "left",
      waypoints: [{ x: 150, y: -40 }],
      borderRadius: 0,
    });

    expect(routed.points.some((point) => point.y === -40)).toBe(true);
    expect(routed.label).toEqual({ x: 150, y: -40 });
  });

  it("switches connection sides when the line is pulled around a table", () => {
    const aroundSource = chooseHandleSides({
      sourceTable: { x: 0, width: 240 },
      targetTable: { x: 400, width: 240 },
      waypoints: [{ x: -40, y: 80 }],
    });
    expect(aroundSource.sourceSide).toBe("left");
    expect(aroundSource.targetSide).toBe("left");

    const aroundTarget = chooseHandleSides({
      sourceTable: { x: 0, width: 240 },
      targetTable: { x: 400, width: 240 },
      waypoints: [{ x: 700, y: 80 }],
    });
    expect(aroundTarget.sourceSide).toBe("right");
    expect(aroundTarget.targetSide).toBe("right");
  });

  it("rounds pointer positions used while dragging a relationship", () => {
    expect(roundPosition({ x: 12.4, y: 18.6 })).toEqual({ x: 12, y: 19 });
    expect(midpoint({ x: 0, y: 0 }, { x: 10, y: 4 })).toEqual({ x: 5, y: 2 });
    expect(
      nearestSegmentIndex({ x: 75, y: 20 }, [
        { x: 0, y: 0 },
        { x: 40, y: 20 },
        { x: 80, y: 20 },
      ]),
    ).toBe(1);
  });
});
