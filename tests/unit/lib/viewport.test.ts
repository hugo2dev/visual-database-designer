import { afterEach, describe, expect, it } from "vitest";

import { nudgeAwayFromOccupied } from "@/lib/layout";
import {
  clearCanvasViewport,
  setCanvasViewport,
  tablePositionAtViewportCenter,
  groupPositionAtViewport,
  viewportCenterFlowPosition,
} from "@/lib/viewport";

describe("viewport table placement", () => {
  afterEach(() => {
    clearCanvasViewport();
  });

  it("converts the visible pane center to flow coordinates", () => {
    expect(
      viewportCenterFlowPosition({
        x: 40,
        y: 40,
        zoom: 1,
        width: 1000,
        height: 800,
      }),
    ).toEqual({ x: 460, y: 360 });
  });

  it("places a new table at the current view center", () => {
    setCanvasViewport({
      x: 40,
      y: 40,
      zoom: 1,
      width: 1000,
      height: 800,
    });

    expect(tablePositionAtViewportCenter()).toEqual({ x: 340, y: 328 });
  });

  it("nudges the table when another one already sits at the center", () => {
    setCanvasViewport({
      x: 40,
      y: 40,
      zoom: 1,
      width: 1000,
      height: 800,
    });

    expect(tablePositionAtViewportCenter([{ x: 340, y: 328 }])).toEqual({
      x: 660,
      y: 328,
    });
  });

  it("places a new group below existing tables", () => {
    setCanvasViewport({
      x: 40,
      y: 40,
      zoom: 1,
      width: 1000,
      height: 800,
    });

    expect(groupPositionAtViewport([{ x: 340, y: 328 }])).toEqual({
      x: 340,
      y: 456,
    });
  });

  it("returns null when the canvas size is unknown", () => {
    expect(tablePositionAtViewportCenter()).toBeNull();
  });
});

describe("nudgeAwayFromOccupied", () => {
  it("keeps the original point when the spot is free", () => {
    expect(nudgeAwayFromOccupied({ x: 10, y: 20 }, [])).toEqual({
      x: 10,
      y: 20,
    });
  });
});
