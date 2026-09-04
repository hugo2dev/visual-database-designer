"use client";

import { useEffect, useRef, useState } from "react";
import { GripVertical } from "lucide-react";

import { CommandError } from "@/commands/errors";
import { contrastTextColor } from "@/domain/catalog/table-colors";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/state/project-store";

interface TableNodeHeaderProps {
  tableId: string;
  name: string;
  description?: string;
  selected: boolean;
  color?: string;
}

export function TableNodeHeader({
  tableId,
  name,
  description,
  selected,
  color,
}: TableNodeHeaderProps) {
  const textColor = color ? contrastTextColor(color) : undefined;
  const [draftName, setDraftName] = useState(name);
  const [nameFromProject, setNameFromProject] = useState(name);
  const draftRef = useRef(name);
  const savedNameRef = useRef(name);
  draftRef.current = draftName;
  savedNameRef.current = name;

  if (nameFromProject !== name) {
    setNameFromProject(name);
    setDraftName(name);
  }

  function commitName() {
    const nextName = draftRef.current.trim();
    if (nextName.length === 0) {
      setDraftName(savedNameRef.current);
      return;
    }
    if (nextName === savedNameRef.current) {
      return;
    }

    try {
      useEditorStore.getState().dispatch({
        type: "UpdateTable",
        payload: {
          tableId,
          patch: { name: nextName },
        },
      });
    } catch (error) {
      if (error instanceof CommandError) {
        setDraftName(savedNameRef.current);
        return;
      }
      throw error;
    }
  }

  useEffect(() => {
    return () => {
      commitName();
    };
  }, [tableId]);

  useEffect(() => {
    if (selected) {
      return;
    }
    commitName();
  }, [selected, tableId]);

  return (
    <div
      className={cn(
        "table-node-drag-handle flex cursor-grab items-start gap-1.5 border-b px-2 py-1.5 active:cursor-grabbing",
        color
          ? "border-black/10"
          : selected
            ? "bg-primary/10"
            : "bg-muted/60",
      )}
      style={color ? { backgroundColor: color, color: textColor } : undefined}
    >
      <GripVertical
        data-testid="table-drag-grip"
        className="mt-0.5 size-3.5 shrink-0 opacity-70"
        aria-hidden
      />
      <div className="min-w-0 flex-1">
        <input
          aria-label="Nombre en el lienzo"
          data-testid="table-name-input"
          className="nodrag nopan nowheel w-full truncate bg-transparent text-sm font-semibold leading-5 outline-none"
          maxLength={64}
          value={draftName}
          onChange={(event) => setDraftName(event.target.value)}
          onPointerDown={(event) => event.stopPropagation()}
          onBlur={commitName}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.currentTarget.blur();
            }
            if (event.key === "Escape") {
              event.preventDefault();
              setDraftName(name);
              event.currentTarget.blur();
            }
          }}
        />
        {description ? (
          <p
            className={cn(
              "truncate text-[11px] leading-4",
              color ? "opacity-80" : "text-muted-foreground",
            )}
          >
            {description}
          </p>
        ) : null}
      </div>
    </div>
  );
}
