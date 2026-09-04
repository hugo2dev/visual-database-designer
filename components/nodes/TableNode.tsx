"use client";

import { memo, useEffect, useState, type DragEvent } from "react";
import { createPortal } from "react-dom";
import { Handle, Position, type NodeProps } from "@xyflow/react";

import {
  copyColumns,
  copySelectedColumns,
  pasteCopiedColumns,
} from "@/components/editor/use-editor-actions";
import { ColumnRow } from "@/components/nodes/ColumnRow";
import { TableNodeHeader } from "@/components/nodes/TableNodeHeader";
import { COLUMN_DRAG_MIME, hasCopiedColumns } from "@/lib/column-clipboard";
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

interface TableMenuState {
  x: number;
  y: number;
  columnId: string | null;
}

function TableContextMenu({
  menu,
  tableId,
  onClose,
}: {
  menu: TableMenuState;
  tableId: string;
  onClose: () => void;
}) {
  const canPaste = useEditorStore((state) => state.columnClipboardCount > 0);

  useEffect(() => {
    function close() {
      onClose();
    }
    window.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [onClose]);

  return createPortal(
    <div
      role="menu"
      data-testid="column-context-menu"
      className="fixed z-50 min-w-44 rounded-md border bg-popover p-1 text-sm shadow-md"
      style={{ left: menu.x, top: menu.y }}
      onClick={(event) => event.stopPropagation()}
      onContextMenu={(event) => event.preventDefault()}
    >
      {menu.columnId ? (
        <button
          type="button"
          role="menuitem"
          className="flex w-full rounded-sm px-2 py-1.5 text-left hover:bg-accent"
          onClick={() => {
            copySelectedColumns();
            onClose();
          }}
        >
          Copiar columna
        </button>
      ) : null}
      <button
        type="button"
        role="menuitem"
        className="flex w-full rounded-sm px-2 py-1.5 text-left hover:bg-accent"
        onClick={() => {
          copySelectedColumns({ all: true });
          onClose();
        }}
      >
        Copiar todas
      </button>
      <button
        type="button"
        role="menuitem"
        className="flex w-full rounded-sm px-2 py-1.5 text-left hover:bg-accent disabled:opacity-50"
        disabled={!canPaste}
        onClick={() => {
          pasteCopiedColumns(tableId);
          onClose();
        }}
      >
        Pegar columnas
      </button>
    </div>,
    document.body,
  );
}

function TableNodeComponent({ data, selected }: NodeProps<TableFlowNode>) {
  const selectedColumnId = useEditorStore((state) => state.selectedColumnId);
  const [dropActive, setDropActive] = useState(false);
  const [menu, setMenu] = useState<TableMenuState | null>(null);

  function isColumnDrag(event: DragEvent) {
    return [...event.dataTransfer.types].includes(COLUMN_DRAG_MIME);
  }

  return (
    <article
      data-testid="table-node"
      data-table-name={data.name}
      data-table-color={data.color ?? ""}
      className={cn(
        "overflow-visible rounded-xl border bg-card shadow-md",
        selected ? "border-primary ring-2 ring-primary/20" : "border-border",
        dropActive ? "ring-2 ring-primary" : null,
      )}
      style={{
        width: TABLE_NODE_WIDTH,
        ...(!selected && data.color ? { borderColor: data.color } : {}),
      }}
      onDragEnter={(event) => {
        if (!isColumnDrag(event)) {
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        setDropActive(true);
      }}
      onDragOver={(event) => {
        if (!isColumnDrag(event)) {
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        event.dataTransfer.dropEffect = "copy";
      }}
      onDragLeave={(event) => {
        if (event.currentTarget.contains(event.relatedTarget as Node)) {
          return;
        }
        setDropActive(false);
      }}
      onDrop={(event) => {
        if (!isColumnDrag(event) && !hasCopiedColumns()) {
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        setDropActive(false);
        pasteCopiedColumns(data.tableId);
      }}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
        setMenu({ x: event.clientX, y: event.clientY, columnId: null });
      }}
    >
      <div className="relative">
        <Handle
          type="source"
          position={Position.Left}
          id={TABLE_SOURCE_LEFT_HANDLE}
          data-handle-kind="table-source"
          data-handle-side="left"
          data-handle-table={data.name}
          className="nodrag nopan !absolute !top-1/2 !left-0 !h-3 !w-3 !-translate-x-1/2 !-translate-y-1/2 !border-2 !border-primary !bg-background"
        />
        <Handle
          type="target"
          position={Position.Left}
          id={TABLE_TARGET_HANDLE}
          isConnectable={false}
          className="nodrag nopan !absolute !top-1/2 !left-0 !h-3 !w-3 !-translate-x-1/2 !-translate-y-1/2 opacity-0"
          style={{ pointerEvents: "none" }}
        />
        <TableNodeHeader
          tableId={data.tableId}
          name={data.name}
          description={data.description}
          selected={Boolean(selected)}
          color={data.color}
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
      <ul className="py-1">
        {data.columns.map((column) => (
          <ColumnRow
            key={column.id}
            tableId={data.tableId}
            tableName={data.name}
            column={column}
            selected={column.id === selectedColumnId}
            onContextMenu={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setMenu({
                x: event.clientX,
                y: event.clientY,
                columnId: column.id,
              });
            }}
            onCopyColumn={() => {
              const table = useEditorStore
                .getState()
                .project.tables.find((item) => item.id === data.tableId);
              const fullColumn = table?.columns.find(
                (item) => item.id === column.id,
              );
              if (fullColumn) {
                copyColumns([fullColumn]);
              }
            }}
          />
        ))}
      </ul>
      {menu ? (
        <TableContextMenu
          menu={menu}
          tableId={data.tableId}
          onClose={() => setMenu(null)}
        />
      ) : null}
    </article>
  );
}

export const TableNode = memo(TableNodeComponent);
