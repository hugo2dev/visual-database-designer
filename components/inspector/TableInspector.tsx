"use client";

import { useEffect, useRef } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { X } from "lucide-react";

import { CommandError } from "@/commands/errors";
import { ColumnEditor } from "@/components/inspector/ColumnEditor";
import { ColumnList } from "@/components/inspector/ColumnList";
import { FormField } from "@/components/inspector/FormField";
import { TableColorPicker } from "@/components/inspector/TableColorPicker";
import { GroupInspector } from "@/components/inspector/GroupInspector";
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
    defaultValues: {
      name: table.name,
      description: table.description ?? "",
    },
    mode: "onBlur",
  });
  const tableRef = useRef(table);
  const formRef = useRef(form);
  tableRef.current = table;
  formRef.current = form;

  function save(values: TableInspectorInput) {
    const current = tableRef.current;
    const description = values.description.trim();
    const nextDescription = description.length > 0 ? description : undefined;
    if (
      values.name === current.name &&
      nextDescription === current.description
    ) {
      return;
    }

    try {
      dispatch({
        type: "UpdateTable",
        payload: {
          tableId: current.id,
          patch: {
            name: values.name,
            description: nextDescription ?? "",
          },
        },
      });
      form.reset(values);
    } catch (error) {
      if (error instanceof CommandError) {
        form.setError("name", { type: "manual", message: error.message });
        return;
      }
      throw error;
    }
  }

  useEffect(() => {
    if (form.formState.isDirty) {
      return;
    }
    form.reset({
      name: table.name,
      description: table.description ?? "",
    });
  }, [form, table.description, table.name]);

  useEffect(() => {
    return () => {
      const parsed = tableInspectorSchema.safeParse(formRef.current.getValues());
      if (!parsed.success) {
        return;
      }
      try {
        save(parsed.data);
      } catch (error) {
        if (error instanceof CommandError) {
          return;
        }
        console.error(error);
      }
    };
  }, [table.id]);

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
        <TableColorPicker tableId={table.id} value={table.color} />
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
  const selectedGroupId = useEditorStore((state) => state.selectedGroupId);
  const table = useEditorStore((state) =>
    state.project.tables.find((item) => item.id === state.selectedTableId),
  );
  const relationship = useEditorStore((state) =>
    state.project.relationships.find(
      (item) => item.id === state.selectedRelationshipId,
    ),
  );
  const group = useEditorStore((state) =>
    state.project.groups.find((item) => item.id === state.selectedGroupId),
  );
  const dispatch = useEditorStore((state) => state.dispatch);
  const addColumnToTable = useEditorStore((state) => state.addColumn);
  const selectTable = useEditorStore((state) => state.selectTable);
  const selectColumn = useEditorStore((state) => state.selectColumn);
  const selectGroup = useEditorStore((state) => state.selectGroup);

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
      className={`flex h-full w-80 shrink-0 flex-col border-l bg-sidebar text-sidebar-foreground max-md:absolute max-md:inset-y-0 max-md:right-0 max-md:z-20 max-md:shadow-lg ${
        table || relationship || group ? "" : "max-md:hidden"
      }`}
    >
      <div className="flex h-10 items-center justify-between border-b px-3">
        <h2 className="text-sm font-medium">Propiedades</h2>
        {selectedTableId || selectedRelationshipId || selectedGroupId ? (
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            aria-label="Cerrar inspector"
            onClick={() => {
              selectTable(null);
              selectGroup(null);
            }}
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
            <TableFields key={table.id} table={table} />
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
                <ColumnEditor
                  key={`${table.id}:${selectedColumn.id}`}
                  tableId={table.id}
                  column={selectedColumn}
                />
              </>
            ) : null}
          </div>
        </ScrollArea>
      ) : group ? (
        <ScrollArea className="min-h-0 flex-1">
          <div className="grid gap-4 p-3">
            <GroupInspector key={group.id} group={group} />
          </div>
        </ScrollArea>
      ) : (
        <p className="px-3 py-6 text-sm text-muted-foreground">
          Selecciona una tabla, un contenedor o una relación para editar sus
          propiedades.
        </p>
      )}
    </aside>
  );
}
