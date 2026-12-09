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
