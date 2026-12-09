import { describe, expect, it } from 'vitest';
import type { LauncherConfig, Tile } from '../config/types';
import { favoriteIds, groupTiles, startupFocusId } from './sections';

const tile = (id: string, group?: string): Tile => ({
  id,
  label: id.toUpperCase(),
  ...(group ? { group } : {}),
  action: { type: 'launchApp', appId: id },
});

const config = (over: Partial<LauncherConfig> = {}): LauncherConfig => ({
  version: 1,
  tiles: [tile('a'), tile('b'), tile('c')],
  ...over,
});

describe('groupTiles', () => {
  it('puts ungrouped tiles in a single untitled group', () => {
    const groups = groupTiles([tile('a'), tile('b')]);
    expect(groups).toHaveLength(1);
    expect(groups[0].title).toBeUndefined();
    expect(groups[0].tiles.map((t) => t.id)).toEqual(['a', 'b']);
  });

  it('groups by label in order of first appearance, not alphabetically', () => {
    const groups = groupTiles([tile('a', 'Watch'), tile('b', 'Inputs'), tile('c', 'Watch')]);
    expect(groups.map((g) => g.title)).toEqual(['Watch', 'Inputs']);
    expect(groups[0].tiles.map((t) => t.id)).toEqual(['a', 'c']);
    expect(groups[1].tiles.map((t) => t.id)).toEqual(['b']);
  });

  it('keeps an untitled group in its own position among named ones', () => {
    const groups = groupTiles([tile('a'), tile('b', 'Watch')]);
    expect(groups.map((g) => g.title)).toEqual([undefined, 'Watch']);
  });

  it('handles an empty tile list', () => {
    expect(groupTiles([])).toEqual([]);
  });
});

describe('favoriteIds', () => {
  it('keeps config order and drops ids that name no tile', () => {
    expect(favoriteIds(config({ favorites: ['c', 'ghost', 'a'] }))).toEqual(['c', 'a']);
  });

  it('is empty when favorites are absent', () => {
    expect(favoriteIds(config())).toEqual([]);
  });
});

describe('startupFocusId', () => {
  it('points at the configured tile in the grid', () => {
    expect(startupFocusId(config({ startup: { focusTileId: 'b' } }))).toBe('tile-b');
  });

  it('points into the Favorites row when the configured tile is pinned', () => {
    const cfg = config({ favorites: ['a', 'b'], startup: { focusTileId: 'b' } });
    expect(startupFocusId(cfg)).toBe('fav-b');
  });

  it('falls back to the first grid tile when the configured id is unknown', () => {
    expect(startupFocusId(config({ startup: { focusTileId: 'ghost' } }))).toBe('tile-a');
  });

  it('skips favorites when choosing the fallback, since they leave the grid', () => {
    expect(startupFocusId(config({ favorites: ['a'] }))).toBe('tile-b');
  });

  it('falls back into Favorites only when every tile is pinned', () => {
    expect(startupFocusId(config({ favorites: ['a', 'b', 'c'] }))).toBe('fav-a');
  });

  it('never returns a Recent focus id', () => {
    const ids = [
      startupFocusId(config()),
      startupFocusId(config({ favorites: ['a'] })),
      startupFocusId(config({ startup: { focusTileId: 'ghost' } })),
    ];
    for (const id of ids) expect(id).not.toMatch(/^recent-/);
  });

  it('is undefined when there are no tiles to focus', () => {
    expect(startupFocusId({ version: 1, tiles: [] })).toBeUndefined();
  });
});
