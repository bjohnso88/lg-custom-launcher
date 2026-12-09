import Ajv, { type ErrorObject } from 'ajv';
import schema from './schema.json';
import type { LauncherConfig } from './types';

const ajv = new Ajv({ allErrors: true, useDefaults: true, discriminator: true, strict: false });
const check = ajv.compile<LauncherConfig>(schema);

export type ValidationResult =
  | { ok: true; config: LauncherConfig }
  | { ok: false; errors: string[] };

function describe(e: ErrorObject): string {
  const where = e.instancePath || '(root)';
  if (e.keyword === 'additionalProperties') {
    return `${where}: unknown property "${(e.params as { additionalProperty: string }).additionalProperty}"`;
  }
  if (e.keyword === 'discriminator') {
    const allowed = where.includes('/action') ? 'launchApp, switchInput' : 'clock, weather, feed';
    return `${where}: unknown type "${(e.params as { tagValue: unknown }).tagValue}" (expected one of ${allowed})`;
  }
  if (e.keyword === 'enum') {
    return `${where}: must be one of ${(e.params as { allowedValues: unknown[] }).allowedValues.join(', ')}`;
  }
  return `${where}: ${e.message ?? 'is invalid'}`;
}

/** Validates (and fills schema defaults into) a parsed config object. */
export function validateConfig(input: unknown): ValidationResult {
  const copy = JSON.parse(JSON.stringify(input ?? null));
  if (check(copy)) {
    const dupes = findDuplicateIds(copy);
    if (dupes.length) return { ok: false, errors: dupes.map((id) => `/tiles: duplicate tile id "${id}"`) };
    const unknown = findUnknownFavorites(copy);
    if (unknown.length) return { ok: false, errors: unknown.map((id) => `/favorites: no tile has id "${id}"`) };
    return { ok: true, config: copy };
  }
  // oneOf failures produce one error per branch; keep the list short and readable.
  const msgs = (check.errors ?? []).filter((e) => e.keyword !== 'oneOf').map(describe);
  return { ok: false, errors: Array.from(new Set(msgs)).slice(0, 12) };
}

function findDuplicateIds(cfg: LauncherConfig): string[] {
  const seen = new Set<string>();
  const dupes = new Set<string>();
  for (const t of cfg.tiles) (seen.has(t.id) ? dupes : seen).add(t.id);
  return [...dupes];
}

function findUnknownFavorites(cfg: LauncherConfig): string[] {
  const ids = new Set(cfg.tiles.map((t) => t.id));
  return (cfg.favorites ?? []).filter((id) => !ids.has(id));
}
