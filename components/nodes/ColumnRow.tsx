"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { Handle, Position } from "@xyflow/react";
import { KeyRound } from "lucide-react";

import { CommandError } from "@/commands/errors";
import {
  cycleNeutralDataType,
  isNeutralDataType,
} from "@/domain/catalog/data-types";
import {
  columnSourceHandleId,
  columnTargetHandleId,
  type TableNodeColumnData,
} from "@/lib/flow-adapter";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/state/project-store";

const HANDLE_CLASS =
  "nodrag nopan !h-2.5 !w-2.5 !translate-none !transform-none !border-2 !border-primary !bg-background";

function AnchorHandle({
  type,
  position,
  id,
}: {
  type: "source" | "target";
  position: Position;
  id: string;
}) {
  return (
    <Handle
      type={type}
      position={position}
      id={id}
      isConnectable={false}
      className={cn(HANDLE_CLASS, "!absolute !inset-0 opacity-0")}
      style={{ pointerEvents: "none" }}
    />
  );
}

function ColumnSideHandles({
  columnId,
  columnName,
  tableName,
  side,
}: {
  columnId: string;
  columnName: string;
  tableName: string;
  side: "left" | "right";
}) {
  const position = side === "left" ? Position.Left : Position.Right;

  return (
    <div className="relative size-2.5 shrink-0">
      <Handle
        type={side === "left" ? "target" : "source"}
        position={position}
        id={
          side === "left"
            ? columnTargetHandleId(columnId, "left")
            : columnSourceHandleId(columnId, "right")
        }
        data-handle-kind={side === "left" ? "target" : "source"}
        data-handle-side={side}
        data-handle-table={tableName}
        data-handle-column={columnName}
        className={cn(HANDLE_CLASS, "!static")}
      />
      <AnchorHandle
        type={side === "left" ? "source" : "target"}
        position={position}
        id={
          side === "left"
            ? columnSourceHandleId(columnId, "left")
            : columnTargetHandleId(columnId, "right")
        }
      />
    </div>
  );
}

interface ColumnRowProps {
  tableId: string;
  tableName: string;
  column: TableNodeColumnData;
  selected: boolean;
}

export function ColumnRow({
  tableId,
  tableName,
  column,
  selected,
}: ColumnRowProps) {
  const dispatch = useEditorStore((state) => state.dispatch);
  const addColumn = useEditorStore((state) => state.addColumn);
  const selectColumn = useEditorStore((state) => state.selectColumn);
  const shouldFocus = useEditorStore(
    (state) => state.focusColumnId === column.id,
  );
  const clearColumnFocus = useEditorStore((state) => state.clearColumnFocus);
  const inputRef = useRef<HTMLInputElement>(null);
  const [draftName, setDraftName] = useState(column.name);
  const [nameFromProject, setNameFromProject] = useState(column.name);

  if (nameFromProject !== column.name) {
    setNameFromProject(column.name);
    setDraftName(column.name);
  }

  useLayoutEffect(() => {
    if (!shouldFocus) {
      return;
    }

    const timeout = window.setTimeout(() => {
      const input = inputRef.current;
      if (!input) {
        return;
      }
      input.focus();
      input.select();
      clearColumnFocus();
    }, 0);

    return () => window.clearTimeout(timeout);
  }, [shouldFocus, clearColumnFocus]);

  function commitName(): boolean {
    const nextName = draftName.trim();
    if (nextName.length === 0) {
      setDraftName(column.name);
      return true;
    }
    if (nextName === column.name) {
      return true;
    }

    try {
      dispatch({
        type: "UpdateColumn",
        payload: {
          tableId,
          columnId: column.id,
          patch: { name: nextName },
        },
      });
      return true;
    } catch (error) {
      if (error instanceof CommandError) {
        setDraftName(column.name);
        return false;
      }
      throw error;
    }
  }

  function cycleType(step: 1 | -1) {
    const current = isNeutralDataType(column.dataType)
      ? column.dataType
      : "VARCHAR";
    const dataType = cycleNeutralDataType(current, step);
    if (dataType === column.dataType) {
      return;
    }

    const nextName = draftName.trim();

    try {
      dispatch({
        type: "UpdateColumn",
        payload: {
          tableId,
          columnId: column.id,
          patch: {
            dataType,
            ...(nextName.length > 0 && nextName !== column.name
              ? { name: nextName }
              : {}),
          },
        },
      });
    } catch (error) {
      if (error instanceof CommandError) {
        setDraftName(column.name);
        return;
      }
      throw error;
    }
  }

  function addColumnAfter() {
    if (!commitName()) {
      return;
    }
    addColumn(tableId);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      addColumnAfter();
      return;
    }

    if (event.key === "Tab") {
      event.preventDefault();
      event.stopPropagation();
      cycleType(event.shiftKey ? -1 : 1);
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setDraftName(column.name);
      inputRef.current?.blur();
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLElement>) {
    event.stopPropagation();
    selectColumn(tableId, column.id);
  }

  return (
    <li className="relative flex items-center">
      <ColumnSideHandles
        columnId={column.id}
        columnName={column.name}
        tableName={tableName}
        side="left"
      />
      <div
        className={cn(
          "nodrag nopan nowheel flex min-w-0 flex-1 items-center gap-1.5 px-1 py-0.5 text-[11px] leading-4",
          selected ? "bg-primary/10" : "hover:bg-muted/80",
        )}
        onPointerDown={handlePointerDown}
        onKeyDown={handleKeyDown}
      >
        <span className="flex size-3.5 shrink-0 items-center justify-center">
          {column.primaryKey ? (
            <KeyRound
              className="size-3 text-amber-500"
              aria-label="Clave primaria"
            />
          ) : null}
        </span>
        <input
          ref={inputRef}
          data-testid="column-name-input"
          data-selected={selected ? "true" : "false"}
          aria-label="Nombre de la columna"
          className="nodrag nopan nowheel h-5 min-w-0 flex-1 bg-transparent px-0.5 font-medium outline-none"
          maxLength={64}
          value={draftName}
          onChange={(event) => setDraftName(event.target.value)}
          onBlur={() => {
            commitName();
          }}
          onFocus={() => selectColumn(tableId, column.id)}
        />
        <button
          type="button"
          data-testid="column-type"
          aria-label="Cambiar tipo de dato"
          title="Tab para cambiar el tipo"
          className="nodrag nopan shrink-0 font-mono text-[10px] text-muted-foreground hover:text-foreground"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            cycleType(1);
            inputRef.current?.focus();
          }}
        >
          {column.dataType}
        </button>
      </div>
      <ColumnSideHandles
        columnId={column.id}
        columnName={column.name}
        tableName={tableName}
        side="right"
      />
    </li>
  );
}
