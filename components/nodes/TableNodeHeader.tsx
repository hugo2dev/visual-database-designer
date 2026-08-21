import { GripVertical } from "lucide-react";

interface TableNodeHeaderProps {
  name: string;
  description?: string;
  selected: boolean;
}

export function TableNodeHeader({
  name,
  description,
  selected,
}: TableNodeHeaderProps) {
  return (
    <div
      className={`table-node-drag-handle flex cursor-grab items-start gap-1.5 border-b px-2 py-1.5 active:cursor-grabbing ${
        selected ? "bg-primary/10" : "bg-muted/60"
      }`}
    >
      <GripVertical
        className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
        aria-hidden
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold leading-5">{name}</p>
        {description ? (
          <p className="truncate text-[11px] leading-4 text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
    </div>
  );
}
