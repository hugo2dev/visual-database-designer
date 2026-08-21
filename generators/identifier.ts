export function quoteIdentifier(identifier: string, quote: string): string {
  if (quote === "[") {
    return `[${identifier.replaceAll("]", "]]")}]`;
  }

  return `${quote}${identifier.replaceAll(quote, `${quote}${quote}`)}${quote}`;
}

export function quoteStringLiteral(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

export function sanitizeConstraintName(value: string): string {
  const cleaned = value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^A-Za-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60);

  return cleaned.length > 0 ? cleaned : "constraint";
}
