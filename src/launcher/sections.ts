import type { LauncherConfig, Tile } from '../config/types';

/**
 * Focus-id prefixes, one per section. A tile can render in more than one
 * section (a favorite also shows in Recent once it is used), so its focus id
 * is namespaced by the section rather than being the bare tile id.
 */
export const GRID_PREFIX = 'tile';
export const FAV_PREFIX = 'fav';
export const RECENT_PREFIX = 'recent';

export interface TileGroup {
  title?: string;
  tiles: Tile[];
}

export interface Section {
  key: string;
  title?: string;
  /** Prefix on each tile's focus id, so a tile can appear in more than one section. */
  prefix: string;
  tiles: Tile[];
}

/** How many tiles can carry a number-key shortcut: keys 1-9 then 0. */
export const MAX_SHORTCUTS = 10;

/** The digit shown on the Nth shortcut tile: 1-9, then 0 for the tenth. */
export function shortcutLabel(index: number): string {
  return index === MAX_SHORTCUTS - 1 ? '0' : String(index + 1);
}

/**
 * Which focus id each number key jumps to, as `focusId -> index`.
 *
 * Favorites first, then the group rows, in render order. The Recent row is
 * skipped on purpose: it reorders itself as the TV is used, so including it
 * would silently change what every digit does from one day to the next.
 */
export function shortcutIndexByFocusId(sections: Section[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const s of sections) {
    if (s.prefix === RECENT_PREFIX) continue;
    for (const t of s.tiles) {
      if (out.size >= MAX_SHORTCUTS) return out;
      out.set(`${s.prefix}-${t.id}`, out.size);
    }
  }
  return out;
}

/** The tiles the number keys fire, in key order. */
export function shortcutTiles(sections: Section[]): Tile[] {
  return sections
    .filter((s) => s.prefix !== RECENT_PREFIX)
    .reduce<Tile[]>((acc, s) => acc.concat(s.tiles), [])
    .slice(0, MAX_SHORTCUTS);
}

/** Groups tiles by their `group` field, preserving each group's first-appearance order. */
export function groupTiles(tiles: Tile[]): TileGroup[] {
  const order: string[] = [];
  const byGroup = new Map<string, Tile[]>();
  for (const t of tiles) {
    const g = t.group ?? '';
    if (!byGroup.has(g)) {
      byGroup.set(g, []);
      order.push(g);
    }
    byGroup.get(g)!.push(t);
  }
  return order.map((g) => ({ title: g || undefined, tiles: byGroup.get(g)! }));
}

/** Favorite ids that actually name a tile, in config order. */
export function favoriteIds(config: LauncherConfig): string[] {
  const ids = new Set(config.tiles.map((t) => t.id));
  return (config.favorites ?? []).filter((id) => ids.has(id));
}

/**
 * The focus id that should hold focus when the launcher opens: the configured
 * startup tile wherever it renders, else the first tile of the grid, else the
 * first favorite.
 *
 * Never a Recent tile. Recent is ordered by use, so falling back into it would
 * make the opening focus drift every time the TV is used — and because Recent
 * renders above the grid, it is what the focus engine's own
 * "first element registered" fallback would otherwise pick.
 */
export function startupFocusId(config: LauncherConfig): string | undefined {
  const favorites = favoriteIds(config);
  const favSet = new Set(favorites);

  const want = config.startup?.focusTileId;
  if (want && config.tiles.some((t) => t.id === want)) {
    return `${favSet.has(want) ? FAV_PREFIX : GRID_PREFIX}-${want}`;
  }

  const firstGrid = config.tiles.find((t) => !favSet.has(t.id));
  if (firstGrid) return `${GRID_PREFIX}-${firstGrid.id}`;
  return favorites.length ? `${FAV_PREFIX}-${favorites[0]}` : undefined;
}
