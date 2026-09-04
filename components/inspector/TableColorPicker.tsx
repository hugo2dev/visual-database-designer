"use client";

import { TABLE_COLOR_SWATCHES } from "@/domain/catalog/table-colors";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/state/project-store";

interface TableColorPickerProps {
  tableId: string;
  value?: string;
}

export function TableColorPicker({ tableId, value }: TableColorPickerProps) {
  const dispatch = useEditorStore((state) => state.dispatch);

  function apply(color: string | undefined) {
    const next = color ?? "";
    if ((value ?? "") === next) {
      return;
    }
    dispatch({
      type: "UpdateTable",
      payload: {
        tableId,
        patch: { color: next },
      },
    });
  }

  return (
    <div className="grid gap-1.5">
      <p className="text-xs text-muted-foreground">Color</p>
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          data-testid="table-color-none"
          aria-label="Sin color"
          title="Sin color"
          aria-pressed={!value}
          className={cn(
            "size-6 rounded-full border border-dashed border-muted-foreground/50 bg-background",
            !value ? "ring-2 ring-ring ring-offset-2" : "hover:border-foreground/50",
          )}
          onClick={() => apply(undefined)}
        />
        {TABLE_COLOR_SWATCHES.map((swatch) => {
          const selected = value === swatch.value;
          return (
            <button
              key={swatch.id}
              type="button"
              data-testid={`table-color-${swatch.id}`}
              aria-label={swatch.label}
              title={swatch.label}
              aria-pressed={selected}
              className={cn(
                "size-6 rounded-full border border-black/10",
                selected
                  ? "ring-2 ring-ring ring-offset-2"
                  : "hover:scale-105",
              )}
              style={{ backgroundColor: swatch.value }}
              onClick={() => apply(swatch.value)}
            />
          );
        })}
      </div>
    </div>
  );
}
