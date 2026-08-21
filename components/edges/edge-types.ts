"use client";

import type { EdgeTypes } from "@xyflow/react";

import { RelationshipEdge } from "@/components/edges/RelationshipEdge";
import { RELATIONSHIP_EDGE_TYPE } from "@/lib/flow-adapter";

export const editorEdgeTypes = {
  [RELATIONSHIP_EDGE_TYPE]: RelationshipEdge,
} satisfies EdgeTypes;
