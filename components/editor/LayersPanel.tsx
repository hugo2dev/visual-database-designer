"use client";

import { useState, type DragEvent, type MouseEvent } from "react";
import { BoxSelect, Layers } from "lucide-react";

import { useEditorStore } from "@/state/project-store";
import { cn } from "@/lib/utils";

const LAYER_TABLES_MIME = "application/x-vdd-layer-tables";

export function LayersPanel() {
  const groups = useEditorStore((state) => state.project.groups);
  const tables = useEditorStore((state) => state.project.tables);
  const selectedGroupId = useEditorStore((state) => state.selectedGroupId);
  const selectedTableId = useEditorStore((state) => state.selectedTableId);
  const selectGroup = useEditorStore((state) => state.selectGroup);
  const selectTable = useEditorStore((state) => state.selectTable);
  const dispatch = useEditorStore((state) => state.dispatch);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [dropTarget, setDropTarget] = useState<string | null>(null);

  const groupedIds = new Set(groups.flatMap((group) => group.tableIds));
  const ungrouped = tables.filter((table) => !groupedIds.has(table.id));

  function idsForDrag(tableId: string): string[] {
    if (pickedIds.includes(tableId)) {
      return pickedIds;
    }
    return [tableId];
  }

  function onTableClick(event: MouseEvent, tableId: string) {
    if (event.ctrlKey || event.metaKey) {
      setPickedIds((current) =>
        current.includes(tableId)
          ? current.filter((id) => id !== tableId)
          : [...current, tableId],
      );
      selectTable(tableId);
      return;
    }
    setPickedIds([tableId]);
    selectTable(tableId);
  }

  function onTableDragStart(event: DragEvent, tableId: string) {
    const ids = idsForDrag(tableId);
    setPickedIds(ids);
    event.dataTransfer.setData(LAYER_TABLES_MIME, JSON.stringify(ids));
    event.dataTransfer.setData("text/plain", JSON.stringify(ids));
    event.dataTransfer.effectAllowed = "move";
  }

  function readDraggedIds(event: DragEvent): string[] {
    const raw =
      event.dataTransfer.getData(LAYER_TABLES_MIME) ||
      event.dataTransfer.getData("text/plain");
    if (!raw) {
      return pickedIds;
    }
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((item): item is string => typeof item === "string")
        : [];
    } catch {
      return pickedIds;
    }
  }

  function onDropOnGroup(event: DragEvent, groupId: string | null) {
    event.preventDefault();
    setDropTarget(null);
    const tableIds = readDraggedIds(event);
    if (tableIds.length === 0) {
      return;
    }
    moveTables(tableIds, groupId);
  }

  function moveTables(tableIds: string[], groupId: string | null) {
    dispatch({
      type: "AssignTablesToGroup",
      payload: {
        tableIds,
        groupId,
        pack: groupId !== null,
      },
    });
    setPickedIds([]);
  }

  function TableLayerButton({
    tableId,
    name,
  }: {
    tableId: string;
    name: string;
  }) {
    const picked = pickedIds.includes(tableId);
    return (
      <button
        type="button"
        draggable
        data-testid="layer-table"
        className={cn(
          "w-full cursor-grab truncate rounded-md px-2 py-0.5 text-left text-xs hover:bg-muted",
          (selectedTableId === tableId || picked) && "bg-muted font-medium",
        )}
        onClick={(event) => onTableClick(event, tableId)}
        onDragStart={(event) => onTableDragStart(event, tableId)}
      >
        {name}
      </button>
    );
  }

  return (
    <aside
      data-testid="layers-panel"
      className="flex h-full w-56 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground"
    >
      <div className="flex h-10 items-center gap-2 border-b px-3">
        <Layers className="size-3.5 text-muted-foreground" />
        <h2 className="text-sm font-medium">Capas</h2>
      </div>
      <p className="border-b px-3 py-1.5 text-[11px] leading-snug text-muted-foreground">
        Arrastra tablas a una unidad. Ctrl+clic para varias.
      </p>
      <div className="min-h-0 flex-1 overflow-auto p-2 text-sm">
        {groups.length === 0 && ungrouped.length === 0 ? (
          <p className="px-1 py-4 text-xs text-muted-foreground">
            Encapsula tablas por unidad de negocio para verlas aquí como capas.
          </p>
        ) : null}
        {groups.map((group) => (
          <div
            key={group.id}
            className={cn(
              "mb-2 rounded-md p-0.5",
              dropTarget === group.id && "ring-2 ring-primary",
            )}
            onDragOver={(event) => {
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              setDropTarget(group.id);
            }}
            onDragLeave={(event) => {
              const next = event.relatedTarget;
              if (!(next instanceof Element) || !event.currentTarget.contains(next)) {
                setDropTarget((current) => (current === group.id ? null : current));
              }
            }}
            onDrop={(event) => onDropOnGroup(event, group.id)}
          >
            <div className="flex items-center gap-1">
            <button
              type="button"
              data-testid="layer-group"
              className={cn(
                "flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-2 py-1 text-left font-medium hover:bg-muted",
                selectedGroupId === group.id && "bg-muted",
              )}
              onClick={() => selectGroup(group.id)}
            >
              <BoxSelect
                className="size-3.5 shrink-0"
                style={{ color: group.color ?? "#0284c7" }}
              />
              <span className="truncate">{group.name}</span>
            </button>
              {pickedIds.length > 0 ? (
                <button
                  type="button"
                  data-testid="move-to-group"
                  className="shrink-0 rounded bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground"
                  onClick={() => moveTables(pickedIds, group.id)}
                >
                  Mover aquí
                </button>
              ) : null}
            </div>
            <ul className="ml-4 border-l pl-2">
              {group.tableIds.length === 0 ? (
                <li className="px-2 py-1 text-xs text-muted-foreground">
                  Vacío — suelta tablas aquí
                </li>
              ) : (
                group.tableIds.map((tableId) => {
                  const table = tables.find((item) => item.id === tableId);
                  if (!table) {
                    return null;
                  }
                  return (
                    <li key={table.id}>
                      <TableLayerButton tableId={table.id} name={table.name} />
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        ))}
        {ungrouped.length > 0 || groups.length > 0 ? (
          <div
            data-testid="layer-ungrouped"
            className={cn(
              "rounded-md p-1",
              dropTarget === "ungrouped" && "ring-2 ring-primary",
            )}
            onDragOver={(event) => {
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              setDropTarget("ungrouped");
            }}
            onDragLeave={() => {
              setDropTarget((current) => (current === "ungrouped" ? null : current));
            }}
            onDrop={(event) => onDropOnGroup(event, null)}
          >
            <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Sin encapsular
            </p>
            <ul>
              {ungrouped.map((table) => (
                <li key={table.id}>
                  <TableLayerButton tableId={table.id} name={table.name} />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
