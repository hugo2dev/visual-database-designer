export const THEME_STORAGE_KEY = "vdd-theme";

export type ThemeId =
  | "light"
  | "dark"
  | "ocean"
  | "forest"
  | "sunset"
  | "paper"
  | "slate";

export interface AppTheme {
  id: ThemeId;
  label: string;
  hint: string;
  appearance: "light" | "dark";
  swatch: string;
}

export const APP_THEMES: readonly AppTheme[] = [
  {
    id: "light",
    label: "Claro",
    hint: "Lienzo blanco, ideal para trabajar de día",
    appearance: "light",
    swatch: "#f8fafc",
  },
  {
    id: "paper",
    label: "Papel",
    hint: "Fondo crema para documentación",
    appearance: "light",
    swatch: "#f4ecd8",
  },
  {
    id: "ocean",
    label: "Océano",
    hint: "Azules suaves",
    appearance: "light",
    swatch: "#dbeafe",
  },
  {
    id: "forest",
    label: "Bosque",
    hint: "Verdes calmados",
    appearance: "light",
    swatch: "#dcfce7",
  },
  {
    id: "sunset",
    label: "Atardecer",
    hint: "Cálido, con acentos ámbar",
    appearance: "light",
    swatch: "#ffedd5",
  },
  {
    id: "dark",
    label: "Oscuro",
    hint: "Menos brillo en el monitor",
    appearance: "dark",
    swatch: "#1e293b",
  },
  {
    id: "slate",
    label: "Pizarra",
    hint: "Contraste alto para proyectar",
    appearance: "dark",
    swatch: "#0f172a",
  },
];

export function isThemeId(value: string | null | undefined): value is ThemeId {
  return APP_THEMES.some((theme) => theme.id === value);
}

export function getTheme(id: ThemeId): AppTheme {
  return APP_THEMES.find((theme) => theme.id === id) ?? APP_THEMES[0]!;
}

export function applyTheme(id: ThemeId): void {
  if (typeof document === "undefined") {
    return;
  }
  const root = document.documentElement;
  root.dataset.theme = id;
  root.classList.toggle("dark", getTheme(id).appearance === "dark");
  root.style.colorScheme = getTheme(id).appearance;
}

export function loadStoredTheme(): ThemeId {
  if (typeof window === "undefined") {
    return "light";
  }
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemeId(stored) ? stored : "light";
  } catch {
    return "light";
  }
}

export function persistTheme(id: ThemeId): void {
  applyTheme(id);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, id);
  } catch {
    // ignore quota / private mode
  }
  window.dispatchEvent(new Event("vdd-theme"));
}
