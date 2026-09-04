import {
  getNodesBounds,
  getViewportForBounds,
} from "@xyflow/react";
import { toPng, toSvg } from "html-to-image";

import { getReactFlowInstance } from "@/lib/flow-instance";

export type DiagramImageFormat = "png" | "svg";

const MIN_SIZE = 640;
const MAX_SIZE = 3600;
const PADDING = 0.12;

export class DiagramExportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DiagramExportError";
  }
}

function slugFilename(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9áéíóúñü]+/gi, "-")
    .replace(/^-+|-+$/g, "");
  return slug.length > 0 ? slug : "diagrama";
}

function downloadDataUrl(filename: string, dataUrl: string): void {
  const anchor = document.createElement("a");
  anchor.href = dataUrl;
  anchor.download = filename;
  anchor.click();
}

function exportSize(width: number, height: number): { width: number; height: number } {
  const safeWidth = Math.max(width, 1);
  const safeHeight = Math.max(height, 1);
  const scale = Math.min(
    MAX_SIZE / safeWidth,
    MAX_SIZE / safeHeight,
    Math.max(MIN_SIZE / safeWidth, MIN_SIZE / safeHeight, 1),
  );
  return {
    width: Math.round(safeWidth * scale),
    height: Math.round(safeHeight * scale),
  };
}

async function waitForFlowInstance(attempts = 40): Promise<
  NonNullable<ReturnType<typeof getReactFlowInstance>>
> {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const flow = getReactFlowInstance();
    if (flow) {
      return flow;
    }
    await new Promise((resolve) => {
      window.setTimeout(resolve, 50);
    });
  }
  throw new DiagramExportError("El lienzo aún no está listo.");
}

export async function exportDiagramImage(
  format: DiagramImageFormat,
  projectName: string,
): Promise<void> {
  const flow = await waitForFlowInstance();
  const viewport = document.querySelector(
    ".react-flow__viewport",
  ) as HTMLElement | null;
  const wrapper = document.querySelector(
    "[data-testid='editor-canvas']",
  ) as HTMLElement | null;
  if (!viewport || !wrapper) {
    throw new DiagramExportError("El lienzo aún no está listo.");
  }

  const nodes = flow.getNodes();
  if (nodes.length === 0) {
    throw new DiagramExportError(
      "Agrega al menos una tabla para exportar el diagrama.",
    );
  }

  const bounds = getNodesBounds(nodes);
  const size = exportSize(bounds.width + 80, bounds.height + 80);
  const fitted = getViewportForBounds(
    bounds,
    size.width,
    size.height,
    0.2,
    2,
    PADDING,
  );
  const backgroundColor = getComputedStyle(document.body).backgroundColor;
  wrapper.classList.add("is-exporting");

  const style = {
    width: `${size.width}px`,
    height: `${size.height}px`,
    transform: `translate(${fitted.x}px, ${fitted.y}px) scale(${fitted.zoom})`,
  };

  try {
    const filename = `${slugFilename(projectName)}.diagrama.${format}`;
    if (format === "svg") {
      const dataUrl = await toSvg(viewport, {
        backgroundColor,
        width: size.width,
        height: size.height,
        style,
      });
      downloadDataUrl(filename, dataUrl);
      return;
    }
    const dataUrl = await toPng(viewport, {
      backgroundColor,
      width: size.width,
      height: size.height,
      pixelRatio: 2,
      cacheBust: true,
      style,
    });
    downloadDataUrl(filename, dataUrl);
  } catch {
    throw new DiagramExportError(
      "No se pudo generar la imagen. Prueba de nuevo o exporta JSON.",
    );
  } finally {
    wrapper.classList.remove("is-exporting");
  }
}
