import type { ReactFlowInstance } from "@xyflow/react";

let instance: ReactFlowInstance | null = null;

export function setReactFlowInstance(
  next: ReactFlowInstance | null,
): void {
  instance = next;
}

export function getReactFlowInstance(): ReactFlowInstance | null {
  return instance;
}
