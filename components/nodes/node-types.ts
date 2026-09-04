"use client";

import type { NodeTypes } from "@xyflow/react";

import { GroupNode } from "@/components/nodes/GroupNode";
import { TableNode } from "@/components/nodes/TableNode";
import { GROUP_NODE_TYPE, TABLE_NODE_TYPE } from "@/lib/flow-adapter";

export const editorNodeTypes = {
  [TABLE_NODE_TYPE]: TableNode,
  [GROUP_NODE_TYPE]: GroupNode,
} satisfies NodeTypes;
