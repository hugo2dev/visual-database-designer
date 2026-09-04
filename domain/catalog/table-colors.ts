export const TABLE_COLOR_SWATCHES = [
  { id: "sky", value: "#0284c7", label: "Azul" },
  { id: "teal", value: "#0d9488", label: "Turquesa" },
  { id: "emerald", value: "#059669", label: "Verde" },
  { id: "amber", value: "#d97706", label: "Ámbar" },
  { id: "orange", value: "#ea580c", label: "Naranja" },
  { id: "rose", value: "#e11d48", label: "Rosa" },
  { id: "violet", value: "#7c3aed", label: "Violeta" },
  { id: "slate", value: "#475569", label: "Gris" },
] as const;

export type TableColorValue = (typeof TABLE_COLOR_SWATCHES)[number]["value"];

const TABLE_COLOR_SET = new Set<string>(
  TABLE_COLOR_SWATCHES.map((swatch) => swatch.value),
);

const HEX_COLOR = /^#[0-9a-f]{6}$/;

export function normalizeTableColor(value: string): string | undefined {
  const trimmed = value.trim().toLowerCase();
  if (!HEX_COLOR.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}

export function isTableColor(value: string): value is TableColorValue {
  return TABLE_COLOR_SET.has(value.toLowerCase());
}

export function contrastTextColor(hex: string): "#0f172a" | "#ffffff" {
  const normalized = normalizeTableColor(hex);
  if (!normalized) {
    return "#0f172a";
  }
  const red = Number.parseInt(normalized.slice(1, 3), 16);
  const green = Number.parseInt(normalized.slice(3, 5), 16);
  const blue = Number.parseInt(normalized.slice(5, 7), 16);
  const luminance = (0.299 * red + 0.587 * green + 0.114 * blue) / 255;
  return luminance > 0.55 ? "#0f172a" : "#ffffff";
}
