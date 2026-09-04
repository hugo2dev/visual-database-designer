import { describe, expect, it } from "vitest";

import {
  autoRouteRelationship,
  chooseAutoHandleSides,
  pickBestAutoRoute,
  tableBox,
} from "@/lib/auto-route";
import { createTable } from "@/domain/factories";

describe("auto relationship routing", () => {
  it("connects facing sides when tables sit left to right", () => {
    const source = tableBox(
      createTable({ id: "a", name: "a", position: { x: 0, y: 0 } }),
    );
    const target = tableBox(
      createTable({ id: "b", name: "b", position: { x: 400, y: 0 } }),
    );
    expect(chooseAutoHandleSides(source, target)).toEqual({
      sourceSide: "right",
      targetSide: "left",
    });
  });

  it("wraps around the right when tables are stacked", () => {
    const source = tableBox(
      createTable({ id: "a", name: "a", position: { x: 0, y: 0 } }),
    );
    const target = tableBox(
      createTable({ id: "b", name: "b", position: { x: 10, y: 220 } }),
    );
    expect(chooseAutoHandleSides(source, target)).toEqual({
      sourceSide: "right",
      targetSide: "right",
    });
  });

  it("routes around a table sitting between the endpoints", () => {
    const blocker = {
      id: "mid",
      x: 140,
      y: 0,
      width: 240,
      height: 120,
    };
    const path = autoRouteRelationship({
      source: { x: 80, y: 40 },
      target: { x: 460, y: 40 },
      sourceSide: "right",
      targetSide: "left",
      obstacles: [blocker],
    });

    const crossesBlocker = path.some((point, index) => {
      const next = path[index + 1];
      if (!next) {
        return false;
      }
      const horizontal = point.y === next.y;
      if (horizontal && point.y > 0 && point.y < 120) {
        const lo = Math.min(point.x, next.x);
        const hi = Math.max(point.x, next.x);
        return hi > 140 && lo < 380;
      }
      return false;
    });

    expect(crossesBlocker).toBe(false);
    expect(path[0]).toEqual({ x: 80, y: 40 });
    expect(path[path.length - 1]).toEqual({ x: 460, y: 40 });
    expect(path.some((point) => point.y < 0 || point.y > 120)).toBe(true);
  });

  it("switches column side when the facing side would cross a table", () => {
    const source = {
      id: "a",
      x: 0,
      y: 0,
      width: 240,
      height: 140,
    };
    const target = {
      id: "b",
      x: 40,
      y: 220,
      width: 240,
      height: 140,
    };
    const routed = pickBestAutoRoute({
      sourceBox: source,
      targetBox: target,
      sourceY: 50,
      targetY: 270,
      obstacles: [source, target],
    });

    const hitsOwnTable = routed.points.some((point, index) => {
      const next = routed.points[index + 1];
      if (!next || index === 0 || index === routed.points.length - 2) {
        return false;
      }
      const y = point.y;
      if (point.y !== next.y) {
        return false;
      }
      if (y <= 0 || y >= 140) {
        return false;
      }
      const lo = Math.min(point.x, next.x);
      const hi = Math.max(point.x, next.x);
      return hi > 0 && lo < 240;
    });

    expect(hitsOwnTable).toBe(false);
    expect(routed.sourceSide === routed.targetSide || routed.sourceSide === "right").toBe(
      true,
    );
  });

  it("offsets parallel routes so they do not share the same channel", () => {
    const first = autoRouteRelationship({
      source: { x: 80, y: 40 },
      target: { x: 400, y: 40 },
      sourceSide: "right",
      targetSide: "left",
      obstacles: [],
      lane: 0,
      laneCount: 2,
    });
    const second = autoRouteRelationship({
      source: { x: 80, y: 40 },
      target: { x: 400, y: 40 },
      sourceSide: "right",
      targetSide: "left",
      obstacles: [],
      lane: 1,
      laneCount: 2,
    });

    const firstMid = first.map((point) => `${point.x},${point.y}`).join("|");
    const secondMid = second.map((point) => `${point.x},${point.y}`).join("|");
    expect(firstMid).not.toBe(secondMid);
  });
});
