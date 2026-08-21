"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";

import { ColumnRow } from "@/components/nodes/ColumnRow";
import { TableNodeHeader } from "@/components/nodes/TableNodeHeader";
import {
  TABLE_SOURCE_HANDLE,
  TABLE_SOURCE_LEFT_HANDLE,
  TABLE_TARGET_HANDLE,
  TABLE_TARGET_RIGHT_HANDLE,
  type TableFlowNode,
} from "@/lib/flow-adapter";
import { TABLE_NODE_WIDTH } from "@/lib/layout";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/state/project-store";

function TableNodeComponent({ data, selected }: NodeProps<TableFlowNode>) {
  const selectedColumnId = useEditorStore((state) => state.selectedColumnId);

  return (
    <article
      data-testid="table-node"
      data-table-name={data.name}
      className={cn(
        "overflow-visible rounded-lg border bg-card shadow-sm",
        selected ? "border-primary ring-2 ring-primary/20" : "border-border",
      )}
      style={{ width: TABLE_NODE_WIDTH }}
    >
      <div className="relative">
        <Handle
          type="target"
          position={Position.Left}
          id={TABLE_TARGET_HANDLE}
          data-handle-kind="table-target"
          data-handle-side="left"
          data-handle-table={data.name}
          className="nodrag nopan !absolute !top-1/2 !left-0 !h-3 !w-3 !-translate-x-1/2 !-translate-y-1/2 !border-2 !border-primary !bg-background"
        />
        <Handle
          type="source"
          position={Position.Left}
          id={TABLE_SOURCE_LEFT_HANDLE}
          isConnectable={false}
          className="nodrag nopan !absolute !top-1/2 !left-0 !h-3 !w-3 !-translate-x-1/2 !-translate-y-1/2 opacity-0"
          style={{ pointerEvents: "none" }}
        />
        <TableNodeHeader
          name={data.name}
          description={data.description}
          selected={Boolean(selected)}
        />
        <Handle
          type="source"
          position={Position.Right}
          id={TABLE_SOURCE_HANDLE}
          data-handle-kind="table-source"
          data-handle-side="right"
          data-handle-table={data.name}
          className="nodrag nopan !absolute !top-1/2 !right-0 !h-3 !w-3 !translate-x-1/2 !-translate-y-1/2 !border-2 !border-primary !bg-background"
        />
        <Handle
          type="target"
          position={Position.Right}
          id={TABLE_TARGET_RIGHT_HANDLE}
          isConnectable={false}
          className="nodrag nopan !absolute !top-1/2 !right-0 !h-3 !w-3 !translate-x-1/2 !-translate-y-1/2 opacity-0"
          style={{ pointerEvents: "none" }}
        />
      </div>
      <ul className="max-h-64 overflow-y-auto py-1">
        {data.columns.map((column) => (
          <ColumnRow
            key={column.id}
            tableId={data.tableId}
            tableName={data.name}
            column={column}
            selected={column.id === selectedColumnId}
          />
        ))}
      </ul>
    </article>
  );
}

export const TableNode = memo(TableNodeComponent);
