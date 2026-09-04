"use client";

import { NodeResizer, type Node, type NodeProps } from "@xyflow/react";

import { GROUP_NODE_TYPE } from "@/lib/flow-adapter";
import { cn } from "@/lib/utils";

export { GROUP_NODE_TYPE };

export interface GroupNodeData extends Record<string, unknown> {
  name: string;
  color?: string;
}

export type GroupFlowNode = Node<GroupNodeData, typeof GROUP_NODE_TYPE>;

export function GroupNode({
  data,
  selected,
  width,
  height,
}: NodeProps<GroupFlowNode>) {
  const color = data.color ?? "#0284c7";
  return (
    <div
      data-testid="table-group"
      data-group-name={data.name}
      className={cn(
        "rounded-xl border-2 border-dashed bg-sky-500/[0.07]",
        selected ? "pointer-events-auto border-primary" : "pointer-events-none border-black/25",
      )}
      style={{
        width: width ?? 832,
        height: height ?? 420,
        overflow: "visible",
        borderColor: selected ? undefined : color,
      }}
    >
      <NodeResizer
        minWidth={280}
        minHeight={160}
        isVisible={selected}
        lineClassName="pointer-events-auto border-primary"
        handleClassName="pointer-events-auto border-primary bg-background"
      />
      <div
        className="group-node-drag-handle pointer-events-auto cursor-grab rounded-t-[10px] px-3 py-1.5 text-xs font-semibold tracking-wide uppercase"
        style={{ color }}
      >
        {data.name}
      </div>
    </div>
  );
}
