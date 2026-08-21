"use client";

import { useRef, type PointerEvent as ReactPointerEvent } from "react";
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  useReactFlow,
  type EdgeProps,
} from "@xyflow/react";

import type { CanvasPosition } from "@/domain/types";
import {
  relationshipKindLabel,
  type RelationshipFlowEdge,
} from "@/lib/flow-adapter";
import { MAX_RELATIONSHIP_WAYPOINTS, TABLE_NODE_WIDTH } from "@/lib/layout";
import {
  asHandleSide,
  buildRoutedRelationshipPath,
  chooseHandleSides,
  nearestSegmentIndex,
  roundPosition,
} from "@/lib/orthogonal-path";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/state/project-store";

function WaypointHandle({
  x,
  y,
  index,
  onDragStart,
  onRemove,
}: {
  x: number;
  y: number;
  index: number;
  onDragStart: (event: ReactPointerEvent, index: number) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <button
      type="button"
      data-testid="relationship-waypoint"
      aria-label="Mover vértice de la relación"
      className="nopan nodrag absolute size-3 rounded-full border-2 border-primary bg-background"
      style={{
        transform: `translate(-50%, -50%) translate(${x}px, ${y}px)`,
        pointerEvents: "all",
        cursor: "grab",
        zIndex: 1002,
      }}
      onPointerDown={(event) => onDragStart(event, index)}
      onDoubleClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onRemove(index);
      }}
    />
  );
}

export function RelationshipEdge({
  id,
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
}: EdgeProps<RelationshipFlowEdge>) {
  const { screenToFlowPosition } = useReactFlow();
  const dragIndex = useRef<number | null>(null);
  const pendingInsert = useRef<number | null>(null);
  const snapshotTaken = useRef(false);
  const waypoints = data?.waypoints ?? [];
  const kind = data?.kind ?? "ONE_TO_MANY";

  let path: string;
  let labelX: number;
  let labelY: number;

  if (waypoints.length > 0) {
    const routed = buildRoutedRelationshipPath({
      source: { x: sourceX, y: sourceY },
      target: { x: targetX, y: targetY },
      sourceSide: asHandleSide(sourcePosition),
      targetSide: asHandleSide(targetPosition),
      waypoints,
    });
    path = routed.path;
    labelX = routed.label.x;
    labelY = routed.label.y;
  } else {
    const smooth = getSmoothStepPath({
      sourceX,
      sourceY,
      targetX,
      targetY,
      sourcePosition,
      targetPosition,
      borderRadius: 8,
    });
    path = smooth[0] ?? "";
    labelX = smooth[1] ?? sourceX;
    labelY = smooth[2] ?? sourceY;
  }

  function flowPoint(event: { clientX: number; clientY: number }): CanvasPosition {
    return roundPosition(
      screenToFlowPosition({ x: event.clientX, y: event.clientY }),
    );
  }

  function persistWaypoints(next: CanvasPosition[], skipHistory: boolean) {
    const project = useEditorStore.getState().project;
    const sourceTable = project.tables.find((table) => table.id === source);
    const targetTable = project.tables.find((table) => table.id === target);
    const sides = chooseHandleSides({
      sourceTable: {
        x: sourceTable?.position.x ?? 0,
        width: TABLE_NODE_WIDTH,
      },
      targetTable: {
        x: targetTable?.position.x ?? 0,
        width: TABLE_NODE_WIDTH,
      },
      waypoints: next,
    });

    useEditorStore.getState().dispatch(
      {
        type: "UpdateRelationship",
        payload: {
          relationshipId: id,
          patch: {
            waypoints: next,
            sourceSide: sides.sourceSide,
            targetSide: sides.targetSide,
          },
        },
      },
      { skipHistory },
    );
  }

  function currentWaypoints(): CanvasPosition[] {
    const relationship = useEditorStore
      .getState()
      .project.relationships.find((item) => item.id === id);
    return relationship?.waypoints ? [...relationship.waypoints] : [];
  }

  function beginMove(
    event: ReactPointerEvent,
    index: number,
    insertOnMove = false,
  ) {
    if (event.button !== 0) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    dragIndex.current = index;
    pendingInsert.current = insertOnMove ? index : null;
    snapshotTaken.current = false;
    useEditorStore.getState().selectRelationship(id);

    const onMove = (moveEvent: PointerEvent) => {
      const movingIndex = dragIndex.current;
      if (movingIndex === null) {
        return;
      }
      if (!snapshotTaken.current) {
        useEditorStore.getState().captureHistorySnapshot();
        snapshotTaken.current = true;
      }
      const point = flowPoint(moveEvent);
      let next = currentWaypoints();
      if (pendingInsert.current !== null) {
        if (next.length >= MAX_RELATIONSHIP_WAYPOINTS) {
          pendingInsert.current = null;
        } else {
          const insertAt = pendingInsert.current;
          next = [...next.slice(0, insertAt), point, ...next.slice(insertAt)];
          pendingInsert.current = null;
          dragIndex.current = insertAt;
          persistWaypoints(next, true);
          return;
        }
      }
      next[movingIndex] = point;
      persistWaypoints(next, true);
    };

    const onUp = () => {
      dragIndex.current = null;
      pendingInsert.current = null;
      snapshotTaken.current = false;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  function beginInsertOrMove(event: ReactPointerEvent) {
    if (event.button !== 0) {
      return;
    }

    const point = flowPoint(event);
    const existing = currentWaypoints();
    const nearIndex = existing.findIndex(
      (waypoint) => Math.hypot(waypoint.x - point.x, waypoint.y - point.y) <= 16,
    );
    if (nearIndex >= 0) {
      beginMove(event, nearIndex);
      return;
    }

    const insertAt = nearestSegmentIndex(point, [
      { x: sourceX, y: sourceY },
      ...existing,
      { x: targetX, y: targetY },
    ]);
    beginMove(event, insertAt, true);
  }

  function removeWaypoint(index: number) {
    persistWaypoints(
      currentWaypoints().filter((_, waypointIndex) => waypointIndex !== index),
      false,
    );
  }

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        interactionWidth={0}
        className={selected ? "stroke-primary" : "stroke-muted-foreground"}
        style={{ strokeWidth: selected ? 2.5 : 1.5 }}
      />
      <path
        d={path}
        fill="none"
        strokeWidth={28}
        strokeOpacity={0}
        className="nopan nodrag"
        style={{ cursor: "grab", pointerEvents: "stroke" }}
        data-testid="relationship-path-handle"
        onPointerDown={beginInsertOrMove}
      />
      <EdgeLabelRenderer>
        <div
          data-testid="relationship-edge-label"
          className={cn(
            "nopan nodrag absolute rounded border bg-background px-1 py-px text-[10px] font-medium select-none",
            selected
              ? "border-primary text-primary"
              : "border-border text-muted-foreground",
          )}
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: "all",
            cursor: "grab",
            zIndex: 1001,
          }}
          onPointerDown={beginInsertOrMove}
          onDoubleClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            persistWaypoints([], false);
          }}
        >
          {relationshipKindLabel(kind)}
        </div>
        {selected
          ? waypoints.map((point, index) => (
              <WaypointHandle
                key={`${id}-waypoint-${index}`}
                x={point.x}
                y={point.y}
                index={index}
                onDragStart={beginMove}
                onRemove={removeWaypoint}
              />
            ))
          : null}
      </EdgeLabelRenderer>
    </>
  );
}
