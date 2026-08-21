"use client";

import type { NodeTypes } from "@xyflow/react";

import { TableNode } from "@/components/nodes/TableNode";
import { TABLE_NODE_TYPE } from "@/lib/flow-adapter";

export const editorNodeTypes = {
  [TABLE_NODE_TYPE]: TableNode,
} satisfies NodeTypes;
