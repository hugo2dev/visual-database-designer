import type { DatabaseProject } from "@/domain/types";
import {
  columnAnchorY,
  pickBestAutoRoute,
  tableBox,
  type TableBox,
} from "@/lib/auto-route";
import {
  separateParallelRoutes,
  type RoutedEdge,
} from "@/lib/edge-jumps";

export function routeProjectRelationships(
  project: Pick<DatabaseProject, "tables" | "relationships">,
  current?: { id: string; sourceY: number; targetY: number },
): RoutedEdge[] {
  const obstacles: TableBox[] = project.tables.map(tableBox);
  const pairBuckets = new Map<string, string[]>();

  for (const relationship of project.relationships) {
    const key = [relationship.sourceTableId, relationship.targetTableId]
      .sort()
      .join(":");
    const bucket = pairBuckets.get(key) ?? [];
    bucket.push(relationship.id);
    pairBuckets.set(key, bucket);
  }

  const routed: RoutedEdge[] = [];
  for (const relationship of project.relationships) {
    const sourceColumnId = relationship.sourceColumnIds[0];
    const targetColumnId = relationship.targetColumnIds[0];
    const sourceTable = project.tables.find(
      (table) => table.id === relationship.sourceTableId,
    );
    const targetTable = project.tables.find(
      (table) => table.id === relationship.targetTableId,
    );
    if (!sourceColumnId || !targetColumnId || !sourceTable || !targetTable) {
      continue;
    }
    const key = [relationship.sourceTableId, relationship.targetTableId]
      .sort()
      .join(":");
    const siblings = pairBuckets.get(key) ?? [relationship.id];
    const lane = Math.max(0, siblings.indexOf(relationship.id));
    const sourceY =
      current?.id === relationship.id
        ? current.sourceY
        : columnAnchorY(sourceTable, sourceColumnId);
    const targetY =
      current?.id === relationship.id
        ? current.targetY
        : columnAnchorY(targetTable, targetColumnId);
    const best = pickBestAutoRoute({
      sourceBox: tableBox(sourceTable),
      targetBox: tableBox(targetTable),
      sourceY,
      targetY,
      obstacles,
      lane,
      laneCount: Math.max(siblings.length, 1),
    });
    routed.push({ id: relationship.id, points: best.points });
  }

  return separateParallelRoutes(routed);
}
