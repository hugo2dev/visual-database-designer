"use client";

import { useEffect, useRef } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { CommandError } from "@/commands/errors";
import { FormField } from "@/components/inspector/FormField";
import { Input } from "@/components/ui/input";
import type { TableGroup } from "@/domain/types";
import { useEditorStore } from "@/state/project-store";
import { identifierNameSchema } from "@/validators/column.schema";

const groupInspectorSchema = z.object({
  name: identifierNameSchema,
});

type GroupInspectorInput = z.infer<typeof groupInspectorSchema>;

export function GroupInspector({ group }: { group: TableGroup }) {
  const dispatch = useEditorStore((state) => state.dispatch);
  const tables = useEditorStore((state) => state.project.tables);
  const form = useForm<GroupInspectorInput>({
    resolver: zodResolver(groupInspectorSchema),
    defaultValues: { name: group.name },
    mode: "onBlur",
  });
  const groupRef = useRef(group);
  groupRef.current = group;

  function save(values: GroupInspectorInput) {
    const current = groupRef.current;
    if (values.name === current.name) {
      return;
    }
    try {
      dispatch({
        type: "UpdateGroup",
        payload: { groupId: current.id, patch: { name: values.name } },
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
    form.reset({ name: group.name });
  }, [form, group.name]);

  const members = group.tableIds
    .map((tableId) => tables.find((table) => table.id === tableId))
    .filter((table): table is NonNullable<typeof table> => Boolean(table));

  return (
    <div className="grid gap-4">
      <form
        className="grid gap-3"
        onBlur={form.handleSubmit(save)}
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit(save)();
        }}
      >
        <FormField
          label="Nombre del contenedor"
          htmlFor="group-name"
          error={form.formState.errors.name?.message}
        >
          <Input id="group-name" data-testid="group-name-input" {...form.register("name")} />
        </FormField>
      </form>
      <div>
        <p className="mb-1 text-xs font-medium text-muted-foreground">Tablas en esta capa</p>
        {members.length === 0 ? (
          <p className="text-sm text-muted-foreground">Ninguna. Arrastra tablas al recuadro.</p>
        ) : (
          <ul className="grid gap-1 text-sm">
            {members.map((table) => (
              <li key={table.id} className="rounded-md bg-muted px-2 py-1">
                {table.name}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
