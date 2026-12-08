/** Reads a dot path like "data.items" or "items.0.title"; "" returns the value itself. */
export function getPath(value: unknown, path: string): unknown {
  if (!path) return value;
  let cur: unknown = value;
  for (const key of path.split('.')) {
    if (cur === null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[key];
  }
  return cur;
}

/** Fills "{title} ({score})"-style templates from an item. Missing fields become "". */
export function renderTemplate(template: string, item: unknown): string {
  return template
    .replace(/\{([\w.]+)\}/g, (_, key: string) => {
      const v = getPath(item, key);
      return v === undefined || v === null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
    })
    .trim();
}

/** The feed's lines, or an error message explaining what's wrong with the response. */
export function feedLines(
  data: unknown,
  opts: { itemsPath?: string; template?: string; maxItems?: number },
): { lines: string[] } | { error: string } {
  const items = getPath(data, opts.itemsPath ?? '');
  if (!Array.isArray(items)) {
    return { error: opts.itemsPath ? `"${opts.itemsPath}" is not a list in the response` : 'response is not a list; set itemsPath' };
  }
  const lines = items
    .slice(0, opts.maxItems ?? 5)
    .map((it) => (typeof it === 'object' && it !== null ? renderTemplate(opts.template ?? '{title}', it) : String(it)))
    .filter((l) => l !== '');
  return { lines };
}
