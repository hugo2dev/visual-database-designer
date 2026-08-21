"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { X } from "lucide-react";

import { CommandError } from "@/commands/errors";
import { ColumnEditor } from "@/components/inspector/ColumnEditor";
import { ColumnList } from "@/components/inspector/ColumnList";
import { FormField } from "@/components/inspector/FormField";
import { RelationshipInspector } from "@/components/inspector/RelationshipInspector";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import type { DatabaseTable } from "@/domain/types";
import { useEditorStore } from "@/state/project-store";
import {
  tableInspectorSchema,
  type TableInspectorInput,
} from "@/validators/inspector.schema";

function TableFields({ table }: { table: DatabaseTable }) {
  const dispatch = useEditorStore((state) => state.dispatch);
  const form = useForm<TableInspectorInput>({
    resolver: zodResolver(tableInspectorSchema),
    values: {
      name: table.name,
      description: table.description ?? "",
    },
    mode: "onBlur",
  });

  function save(values: TableInspectorInput) {
    const description = values.description.trim();
    const nextDescription = description.length > 0 ? description : undefined;
    if (
      values.name === table.name &&
      nextDescription === table.description
    ) {
      return;
    }

    try {
      dispatch({
        type: "UpdateTable",
        payload: {
          tableId: table.id,
          patch: {
            name: values.name,
            description: nextDescription ?? "",
          },
        },
      });
    } catch (error) {
      if (error instanceof CommandError) {
        form.setError("name", { type: "manual", message: error.message });
        return;
      }
      throw error;
    }
  }

  return (
    <form
      className="grid gap-3"
      onBlur={form.handleSubmit(save)}
      onSubmit={(event) => event.preventDefault()}
    >
      <FormField
        label="Nombre de la tabla"
        htmlFor="table-name"
        error={form.formState.errors.name?.message}
      >
        <Input id="table-name" {...form.register("name")} />
      </FormField>
      <FormField
        label="Descripción"
        htmlFor="table-description"
        error={form.formState.errors.description?.message}
      >
        <Textarea
          id="table-description"
          rows={2}
          className="min-h-16"
          {...form.register("description")}
        />
      </FormField>
    </form>
  );
}

export function TableInspector() {
  const selectedTableId = useEditorStore((state) => state.selectedTableId);
  const selectedColumnId = useEditorStore((state) => state.selectedColumnId);
  const selectedRelationshipId = useEditorStore(
    (state) => state.selectedRelationshipId,
  );
  const table = useEditorStore((state) =>
    state.project.tables.find((item) => item.id === state.selectedTableId),
  );
  const relationship = useEditorStore((state) =>
    state.project.relationships.find(
      (item) => item.id === state.selectedRelationshipId,
    ),
  );
  const dispatch = useEditorStore((state) => state.dispatch);
  const addColumnToTable = useEditorStore((state) => state.addColumn);
  const selectTable = useEditorStore((state) => state.selectTable);
  const selectColumn = useEditorStore((state) => state.selectColumn);

  useEffect(() => {
    if (!table || relationship) {
      return;
    }
    const columnExists = table.columns.some(
      (column) => column.id === selectedColumnId,
    );
    const firstColumn = table.columns[0];
    if (!columnExists && firstColumn) {
      selectColumn(table.id, firstColumn.id);
    }
  }, [relationship, selectColumn, selectedColumnId, table]);

  const selectedColumn = table?.columns.find(
    (column) => column.id === selectedColumnId,
  );

  function addColumn() {
    if (!table) {
      return;
    }
    addColumnToTable(table.id);
  }

  function deleteColumn(columnId: string) {
    if (!table) {
      return;
    }
    dispatch({
      type: "DeleteColumn",
      payload: { tableId: table.id, columnId },
    });
  }

  function moveColumn(columnId: string, direction: -1 | 1) {
    if (!table) {
      return;
    }
    const ids = table.columns.map((column) => column.id);
    const index = ids.indexOf(columnId);
    const nextIndex = index + direction;
    if (index < 0 || nextIndex < 0 || nextIndex >= ids.length) {
      return;
    }
    const current = ids[index];
    const swapWith = ids[nextIndex];
    if (!current || !swapWith) {
      return;
    }
    const nextIds = [...ids];
    nextIds[index] = swapWith;
    nextIds[nextIndex] = current;
    dispatch({
      type: "ReorderColumns",
      payload: { tableId: table.id, columnIds: nextIds },
    });
  }

  return (
    <aside
      data-testid="table-inspector"
      className={`flex h-full w-80 shrink-0 flex-col border-l bg-background max-md:absolute max-md:inset-y-0 max-md:right-0 max-md:z-20 max-md:shadow-lg ${
        table || relationship ? "" : "max-md:hidden"
      }`}
    >
      <div className="flex h-10 items-center justify-between border-b px-3">
        <h2 className="text-sm font-medium">Propiedades</h2>
        {selectedTableId || selectedRelationshipId ? (
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            aria-label="Cerrar inspector"
            onClick={() => selectTable(null)}
          >
            <X />
          </Button>
        ) : null}
      </div>
      {relationship ? (
        <ScrollArea className="min-h-0 flex-1">
          <div className="grid gap-4 p-3">
            <RelationshipInspector relationship={relationship} />
          </div>
        </ScrollArea>
      ) : table ? (
        <ScrollArea className="min-h-0 flex-1">
          <div className="grid gap-4 p-3">
            <TableFields table={table} />
            <Separator />
            <ColumnList
              columns={table.columns}
              selectedColumnId={selectedColumnId}
              onSelect={(columnId) => selectColumn(table.id, columnId)}
              onAdd={addColumn}
              onDelete={deleteColumn}
              onMove={moveColumn}
            />
            {selectedColumn ? (
              <>
                <Separator />
                <ColumnEditor tableId={table.id} column={selectedColumn} />
              </>
            ) : null}
          </div>
        </ScrollArea>
      ) : (
        <p className="px-3 py-6 text-sm text-muted-foreground">
          Selecciona una tabla o una relación para editar sus propiedades.
        </p>
      )}
    </aside>
  );
}
