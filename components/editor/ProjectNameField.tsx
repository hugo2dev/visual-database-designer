"use client";

import { useState } from "react";

import { renameProject } from "@/components/editor/use-editor-actions";
import { Input } from "@/components/ui/input";
import { useEditorStore } from "@/state/project-store";

export function ProjectNameField() {
  const name = useEditorStore((state) => state.project.name);
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? name;

  function commit() {
    renameProject(value);
    setDraft(null);
  }

  return (
    <Input
      aria-label="Nombre del proyecto"
      value={value}
      className="h-8 max-w-48"
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.currentTarget.blur();
        }
      }}
    />
  );
}
