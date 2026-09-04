"use client";

import { ArrowDown, ArrowUp, ClipboardPaste, Copy, Plus, Trash2 } from "lucide-react";

import {
  copySelectedColumns,
  pasteCopiedColumns,
} from "@/components/editor/use-editor-actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DatabaseColumn } from "@/domain/types";
import { useEditorStore } from "@/state/project-store";

interface ColumnListProps {
  columns: DatabaseColumn[];
  selectedColumnId: string | null;
  onSelect: (columnId: string) => void;
  onAdd: () => void;
  onDelete: (columnId: string) => void;
  onMove: (columnId: string, direction: -1 | 1) => void;
}

export function ColumnList({
  columns,
  selectedColumnId,
  onSelect,
  onAdd,
  onDelete,
  onMove,
}: ColumnListProps) {
  const canPaste = useEditorStore((state) => state.columnClipboardCount > 0);

  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-1">
        <h3 className="text-xs font-medium text-muted-foreground">Columnas</h3>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            aria-label="Copiar columna"
            title="Copiar columna (Ctrl+C)"
            disabled={!selectedColumnId}
            onClick={() => copySelectedColumns()}
          >
            <Copy />
          </Button>
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            aria-label="Pegar columnas"
            title="Pegar columnas (Ctrl+V)"
            disabled={!canPaste}
            onClick={() => pasteCopiedColumns()}
          >
            <ClipboardPaste />
          </Button>
          <Button type="button" size="xs" variant="outline" onClick={onAdd}>
            <Plus />
            Agregar
          </Button>
        </div>
      </div>
      <ul className="grid gap-1">
        {columns.map((column, index) => {
          const selected = column.id === selectedColumnId;
          return (
            <li
              key={column.id}
              className={cn(
                "flex items-center gap-1 rounded-md border px-1 py-0.5",
                selected ? "border-primary bg-primary/5" : "border-transparent",
              )}
            >
              <button
                type="button"
                className="min-w-0 flex-1 truncate px-1 text-left text-xs"
                onClick={() => onSelect(column.id)}
              >
                <span className="font-medium">{column.name}</span>
                <span className="ml-1 font-mono text-[10px] text-muted-foreground">
                  {column.dataType}
                </span>
              </button>
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                aria-label="Subir columna"
                disabled={index === 0}
                onClick={() => onMove(column.id, -1)}
              >
                <ArrowUp />
              </Button>
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                aria-label="Bajar columna"
                disabled={index === columns.length - 1}
                onClick={() => onMove(column.id, 1)}
              >
                <ArrowDown />
              </Button>
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                aria-label="Eliminar columna"
                onClick={() => onDelete(column.id)}
              >
                <Trash2 />
              </Button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
