import { normalizeName } from "@/validators/uniqueness";

export function nextUniqueName(
  existingNames: readonly string[],
  baseName: string,
): string {
  const trimmed = baseName.trim();
  const base = trimmed.length > 0 ? trimmed : "item";
  const taken = new Set(existingNames.map((name) => normalizeName(name)));

  if (!taken.has(normalizeName(base))) {
    return base;
  }

  let suffix = 2;
  let candidate = `${base}_${suffix}`;
  while (taken.has(normalizeName(candidate))) {
    suffix += 1;
    candidate = `${base}_${suffix}`;
  }

  return candidate;
}
