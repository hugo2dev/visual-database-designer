"use client";

import { BaseEdge, EdgeLabelRenderer, type EdgeProps } from "@xyflow/react";

import {
  crossingsOver,
  orthogonalPathWithJumps,
} from "@/lib/edge-jumps";
import {
  relationshipKindLabel,
  type RelationshipFlowEdge,
} from "@/lib/flow-adapter";
import { longestSegmentMidpoint } from "@/lib/orthogonal-path";
import { routeProjectRelationships } from "@/lib/relationship-routes";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/state/project-store";

export function RelationshipEdge({
  id,
  sourceY,
  targetY,
  data,
  selected,
}: EdgeProps<RelationshipFlowEdge>) {
  const tables = useEditorStore((state) => state.project.tables);
  const relationships = useEditorStore((state) => state.project.relationships);
  const selectedRelationshipId = useEditorStore(
    (state) => state.selectedRelationshipId,
  );
  const routes = routeProjectRelationships(
    { tables, relationships },
    { id, sourceY, targetY },
  );
  const self = routes.find((route) => route.id === id);
  const points = self?.points ?? [
    { x: 0, y: sourceY },
    { x: 0, y: targetY },
  ];
  const jumps = crossingsOver(id, routes, selectedRelationshipId);
  const { path, hopPath } = orthogonalPathWithJumps(points, jumps);
  const label = longestSegmentMidpoint(points);
  const kind = data?.kind ?? "ONE_TO_MANY";
  const stroke = selected ? 2.5 : 1.5;

  return (
    <>
      {hopPath ? (
        <path
          d={hopPath}
          fill="none"
          stroke="#fff"
          strokeWidth={stroke + 5}
          strokeLinecap="round"
          pointerEvents="none"
        />
      ) : null}
      <BaseEdge
        id={id}
        path={path}
        interactionWidth={24}
        className={selected ? "stroke-primary" : "stroke-muted-foreground"}
        style={{ strokeWidth: stroke }}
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
            transform: `translate(-50%, -50%) translate(${label.x}px, ${label.y}px)`,
            pointerEvents: "all",
            zIndex: 1001,
          }}
        >
          {relationshipKindLabel(kind)}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
