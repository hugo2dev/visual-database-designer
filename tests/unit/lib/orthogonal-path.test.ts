import { describe, expect, it } from "vitest";

import {
  buildOrthogonalPath,
  buildRoutedRelationshipPath,
  channelWaypointFromPath,
  chooseHandleSides,
  insertOrthogonalBend,
  midpoint,
  moveOrthogonalSegment,
  moveRouteVertex,
  nearestSegmentIndex,
  roundPosition,
  routeInterior,
  slideOrthogonalSegment,
  stubAlongSide,
  translatePositions,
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

  it("translates every waypoint by the same delta", () => {
    expect(
      translatePositions(
        [
          { x: 10, y: 20 },
          { x: 40, y: 80 },
        ],
        { x: 5, y: -10 },
      ),
    ).toEqual([
      { x: 15, y: 10 },
      { x: 45, y: 70 },
    ]);
    expect(stubAlongSide({ x: 0, y: 10 }, "right")).toEqual({ x: 24, y: 10 });
  });

  it("collapses a route into a single channel point when dragging the line", () => {
    expect(
      channelWaypointFromPath(
        [
          { x: 40, y: 20 },
          { x: 80, y: 60 },
        ],
        { x: 0, y: 0 },
      ),
    ).toEqual({ x: 60, y: 40 });
    expect(channelWaypointFromPath([], { x: 12.4, y: 18.6 })).toEqual({
      x: 12,
      y: 19,
    });
  });

  it("slides a middle horizontal segment without adding corners", () => {
    const start = [
      { x: 0, y: 50 },
      { x: 20, y: 50 },
      { x: 20, y: 120 },
      { x: 280, y: 120 },
      { x: 280, y: 50 },
      { x: 300, y: 50 },
    ];
    const moved = slideOrthogonalSegment({
      points: start,
      segmentIndex: 2,
      pointer: { x: 150, y: 160 },
      sourceSide: "right",
      targetSide: "left",
      sourceTable: { x: 0, width: 240 },
      targetTable: { x: 280, width: 240 },
    });

    expect(moved.points).toHaveLength(6);
    expect(moved.points[2]).toEqual({ x: 20, y: 160 });
    expect(moved.points[3]).toEqual({ x: 280, y: 160 });
    expect(moved.points[0]).toEqual({ x: 0, y: 50 });
    expect(moved.points[5]).toEqual({ x: 300, y: 50 });
  });

  it("slides a vertical segment sideways without adding corners", () => {
    const start = [
      { x: 240, y: 50 },
      { x: 260, y: 50 },
      { x: 260, y: 120 },
      { x: 500, y: 120 },
      { x: 500, y: 80 },
      { x: 520, y: 80 },
    ];
    const moved = slideOrthogonalSegment({
      points: start,
      segmentIndex: 1,
      pointer: { x: 300, y: 80 },
      sourceSide: "right",
      targetSide: "left",
      sourceTable: { x: 0, width: 240 },
      targetTable: { x: 520, width: 240 },
    });

    expect(moved.points).toHaveLength(6);
    expect(moved.points[1]?.x).toBe(300);
    expect(moved.points[2]?.x).toBe(300);
    expect(moved.sourceSide).toBe("right");
  });

  it("does not detach a handle when bending the adjacent stub", () => {
    const start = [
      { x: 0, y: 50 },
      { x: 20, y: 50 },
      { x: 280, y: 50 },
      { x: 300, y: 50 },
    ];
    const moved = moveOrthogonalSegment(start, 0, { x: 10, y: 120 });
    expect(moved[0]).toEqual({ x: 0, y: 50 });
    expect(moved[moved.length - 1]).toEqual({ x: 300, y: 50 });
    expect(moved.some((point) => point.y === 120)).toBe(true);
  });

  it("opens a U when pulling a collapsed two-point connection", () => {
    const moved = moveOrthogonalSegment(
      [
        { x: 0, y: 50 },
        { x: 300, y: 50 },
      ],
      0,
      { x: 150, y: 140 },
    );
    expect(moved[0]).toEqual({ x: 0, y: 50 });
    expect(moved[moved.length - 1]).toEqual({ x: 300, y: 50 });
    expect(moved.some((point) => point.y === 140)).toBe(true);
    expect(moved.length).toBeGreaterThan(4);
  });

  it("opens a U when pulling the middle of a straight connection", () => {
    const moved = slideOrthogonalSegment({
      points: [
        { x: 0, y: 50 },
        { x: 20, y: 50 },
        { x: 280, y: 50 },
        { x: 300, y: 50 },
      ],
      segmentIndex: 1,
      pointer: { x: 150, y: 140 },
      sourceSide: "right",
      targetSide: "left",
      sourceTable: { x: 0, width: 240 },
      targetTable: { x: 280, width: 240 },
    });

    expect(moved.points[0]).toEqual({ x: 0, y: 50 });
    expect(moved.points[moved.points.length - 1]).toEqual({ x: 300, y: 50 });
    expect(moved.points.some((point) => point.y === 140)).toBe(true);
    expect(moved.points.length).toBeGreaterThan(4);
  });

  it("flips to the left side when a vertical is pulled past the table", () => {
    const moved = slideOrthogonalSegment({
      points: [
        { x: 240, y: 50 },
        { x: 260, y: 50 },
        { x: 260, y: 120 },
        { x: 400, y: 120 },
        { x: 400, y: 80 },
        { x: 420, y: 80 },
      ],
      segmentIndex: 1,
      pointer: { x: -40, y: 80 },
      sourceSide: "right",
      targetSide: "left",
      sourceTable: { x: 0, width: 240 },
      targetTable: { x: 400, width: 240 },
    });

    expect(moved.sourceSide).toBe("left");
    expect(moved.points[0]?.x).toBe(0);
  });

  it("inserts a bend on double click without following the pointer as a new node", () => {
    const bent = insertOrthogonalBend(
      [
        { x: 0, y: 50 },
        { x: 20, y: 50 },
        { x: 280, y: 50 },
        { x: 300, y: 50 },
      ],
      1,
      { x: 150, y: 50 },
    );
    expect(bent.length).toBeGreaterThan(4);
    expect(bent.some((point) => point.y === 74 || point.y === 26)).toBe(true);
  });

  it("moves an interior vertex", () => {
    expect(
      moveRouteVertex(
        [
          { x: 0, y: 50 },
          { x: 20, y: 50 },
          { x: 20, y: 120 },
          { x: 300, y: 120 },
        ],
        2,
        { x: 40, y: 160 },
      ),
    ).toEqual([
      { x: 0, y: 50 },
      { x: 20, y: 50 },
      { x: 40, y: 160 },
      { x: 300, y: 120 },
    ]);
  });

  it("stores only the inner corners as waypoints after opening a U", () => {
    expect(
      routeInterior([
        { x: 0, y: 50 },
        { x: 20, y: 50 },
        { x: 20, y: 140 },
        { x: 280, y: 140 },
        { x: 280, y: 50 },
        { x: 300, y: 50 },
      ]),
    ).toEqual([
      { x: 20, y: 140 },
      { x: 280, y: 140 },
    ]);
  });
});
