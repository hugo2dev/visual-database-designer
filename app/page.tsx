import { EditorShell } from "@/components/editor/EditorShell";
import { PersistenceController } from "@/components/editor/PersistenceController";

export default function HomePage() {
  return (
    <>
      <PersistenceController />
      <EditorShell />
    </>
  );
}
