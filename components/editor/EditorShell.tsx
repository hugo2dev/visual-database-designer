"use client";

import dynamic from "next/dynamic";

import { EditorToolbar } from "@/components/editor/EditorToolbar";
import { LayersPanel } from "@/components/editor/LayersPanel";
import { KeyboardShortcuts } from "@/components/editor/KeyboardShortcuts";
import { StatusBar } from "@/components/editor/StatusBar";
import { TableInspector } from "@/components/inspector/TableInspector";

const EditorCanvas = dynamic(
  () =>
    import("@/components/editor/EditorCanvas").then((mod) => mod.EditorCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        Cargando lienzo…
      </div>
    ),
  },
);

export function EditorShell() {
  return (
    <div className="flex h-svh flex-col bg-background">
      <KeyboardShortcuts />
      <EditorToolbar />
      <main className="relative flex min-h-0 flex-1">
        <LayersPanel />
        <div className="relative min-h-0 min-w-0 flex-1">
          <EditorCanvas />
        </div>
        <TableInspector />
      </main>
      <StatusBar />
    </div>
  );
}
