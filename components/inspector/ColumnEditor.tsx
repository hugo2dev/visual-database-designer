"use client";

import { useEffect, useRef } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";

import { CommandError } from "@/commands/errors";
import { FormField } from "@/components/inspector/FormField";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { DATA_TYPE_CATALOG, getDataTypeMeta } from "@/domain/catalog/data-types";
import type { DatabaseColumn } from "@/domain/types";
import { useEditorStore } from "@/state/project-store";
import {
  columnInspectorSchema,
  type ColumnInspectorInput,
  type ColumnInspectorOutput,
} from "@/validators/inspector.schema";

function toInputValues(column: DatabaseColumn): ColumnInspectorInput {
  return {
    name: column.name,
    dataType: column.dataType,
    length: column.length?.toString() ?? "",
    precision: column.precision?.toString() ?? "",
    scale: column.scale?.toString() ?? "",
    primaryKey: column.primaryKey,
    nullable: column.nullable,
    unique: column.unique,
    autoIncrement: column.autoIncrement,
    defaultValue: column.defaultValue ?? "",
    description: column.description ?? "",
  };
}

function toPatch(values: ColumnInspectorOutput) {
  const meta = getDataTypeMeta(values.dataType);
  const defaultValue = values.defaultValue.trim();
  const description = values.description.trim();

  return {
    name: values.name,
    dataType: values.dataType,
    length: meta.supportsLength ? values.length : undefined,
    precision: meta.supportsPrecision ? values.precision : undefined,
    scale: meta.supportsScale ? values.scale : undefined,
    primaryKey: values.primaryKey,
    nullable: values.primaryKey ? false : values.nullable,
    unique: values.unique,
    autoIncrement: meta.supportsAutoIncrement ? values.autoIncrement : false,
    defaultValue: defaultValue.length > 0 ? defaultValue : undefined,
    description: description.length > 0 ? description : undefined,
  };
}

function snapshot(column: DatabaseColumn): string {
  const meta = getDataTypeMeta(column.dataType);
  const defaultValue = column.defaultValue?.trim();
  const description = column.description?.trim();

  return JSON.stringify({
    name: column.name,
    dataType: column.dataType,
    length: meta.supportsLength ? column.length : undefined,
    precision: meta.supportsPrecision ? column.precision : undefined,
    scale: meta.supportsScale ? column.scale : undefined,
    primaryKey: column.primaryKey,
    nullable: column.primaryKey ? false : column.nullable,
    unique: column.unique,
    autoIncrement: meta.supportsAutoIncrement ? column.autoIncrement : false,
    defaultValue: defaultValue && defaultValue.length > 0 ? defaultValue : undefined,
    description: description && description.length > 0 ? description : undefined,
  });
}

interface ColumnEditorProps {
  tableId: string;
  column: DatabaseColumn;
}

export function ColumnEditor({ tableId, column }: ColumnEditorProps) {
  const dispatch = useEditorStore((state) => state.dispatch);
  const form = useForm<ColumnInspectorInput, unknown, ColumnInspectorOutput>({
    resolver: zodResolver(columnInspectorSchema),
    defaultValues: toInputValues(column),
    mode: "onBlur",
  });
  const columnRef = useRef(column);
  const formRef = useRef(form);
  columnRef.current = column;
  formRef.current = form;
  const dataType = useWatch({ control: form.control, name: "dataType" });
  const primaryKey = useWatch({ control: form.control, name: "primaryKey" });
  const meta = getDataTypeMeta(dataType ?? column.dataType);

  function save(values: ColumnInspectorOutput) {
    const current = columnRef.current;
    const patch = toPatch(values);
    if (JSON.stringify(patch) === snapshot(current)) {
      return;
    }

    try {
      dispatch({
        type: "UpdateColumn",
        payload: { tableId, columnId: current.id, patch },
      });
      form.reset(toInputValues({ ...current, ...patch }));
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
    form.reset(toInputValues(column));
  }, [column, form]);

  useEffect(() => {
    return () => {
      const parsed = columnInspectorSchema.safeParse(formRef.current.getValues());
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
  }, [column.id, tableId]);

  return (
    <form
      className="grid gap-3"
      onBlur={form.handleSubmit(save)}
      onSubmit={(event) => event.preventDefault()}
    >
      <FormField
        label="Nombre"
        htmlFor="column-name"
        error={form.formState.errors.name?.message}
      >
        <Input id="column-name" {...form.register("name")} />
      </FormField>

      <FormField
        label="Tipo"
        htmlFor="column-type"
        error={form.formState.errors.dataType?.message}
      >
        <Controller
          control={form.control}
          name="dataType"
          render={({ field }) => (
            <Select
              value={field.value}
              onValueChange={(value) => {
                if (typeof value === "string") {
                  field.onChange(value);
                  void form.handleSubmit(save)();
                }
              }}
            >
              <SelectTrigger id="column-type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DATA_TYPE_CATALOG.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>

      {meta.supportsLength ? (
        <FormField
          label="Longitud"
          htmlFor="column-length"
          error={form.formState.errors.length?.message}
        >
          <Input
            id="column-length"
            type="number"
            min={1}
            {...form.register("length")}
          />
        </FormField>
      ) : null}

      {meta.supportsPrecision ? (
        <FormField
          label="Precisión"
          htmlFor="column-precision"
          error={form.formState.errors.precision?.message}
        >
          <Input
            id="column-precision"
            type="number"
            min={1}
            {...form.register("precision")}
          />
        </FormField>
      ) : null}

      {meta.supportsScale ? (
        <FormField
          label="Escala"
          htmlFor="column-scale"
          error={form.formState.errors.scale?.message}
        >
          <Input
            id="column-scale"
            type="number"
            min={0}
            {...form.register("scale")}
          />
        </FormField>
      ) : null}

      <div className="grid grid-cols-2 gap-2">
        <Controller
          control={form.control}
          name="primaryKey"
          render={({ field }) => (
            <label className="flex items-center gap-2 text-xs">
              <Checkbox
                checked={field.value}
                onCheckedChange={(checked) => {
                  const isChecked = checked === true;
                  field.onChange(isChecked);
                  if (isChecked) {
                    form.setValue("nullable", false);
                  }
                  void form.handleSubmit(save)();
                }}
              />
              PK
            </label>
          )}
        />
        <Controller
          control={form.control}
          name="nullable"
          render={({ field }) => (
            <label className="flex items-center gap-2 text-xs">
              <Checkbox
                checked={field.value}
                disabled={primaryKey}
                onCheckedChange={(checked) => {
                  field.onChange(checked === true);
                  void form.handleSubmit(save)();
                }}
              />
              Nullable
            </label>
          )}
        />
        <Controller
          control={form.control}
          name="unique"
          render={({ field }) => (
            <label className="flex items-center gap-2 text-xs">
              <Checkbox
                checked={field.value}
                onCheckedChange={(checked) => {
                  field.onChange(checked === true);
                  void form.handleSubmit(save)();
                }}
              />
              Unique
            </label>
          )}
        />
        {meta.supportsAutoIncrement ? (
          <Controller
            control={form.control}
            name="autoIncrement"
            render={({ field }) => (
              <label className="flex items-center gap-2 text-xs">
                <Checkbox
                  checked={field.value}
                  onCheckedChange={(checked) => {
                    field.onChange(checked === true);
                    void form.handleSubmit(save)();
                  }}
                />
                Auto increment
              </label>
            )}
          />
        ) : null}
      </div>

      <FormField label="Valor por defecto" htmlFor="column-default">
        <Input id="column-default" {...form.register("defaultValue")} />
      </FormField>

      <FormField label="Descripción" htmlFor="column-description">
        <Textarea
          id="column-description"
          rows={2}
          className="min-h-16"
          {...form.register("description")}
        />
      </FormField>
    </form>
  );
}
