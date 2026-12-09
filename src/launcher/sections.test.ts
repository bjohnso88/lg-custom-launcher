import { describe, expect, it } from 'vitest';
import type { LauncherConfig, Tile } from '../config/types';
import { keyToShortcutIndex } from '../platform/keys';
import {
  type Section,
  favoriteIds,
  groupTiles,
  shortcutIndexByFocusId,
  shortcutLabel,
  shortcutTiles,
  startupFocusId,
} from './sections';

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

describe('number-key shortcuts', () => {
  const section = (prefix: string, ...ids: string[]): Section => ({
    key: prefix,
    prefix,
    tiles: ids.map((id) => tile(id)),
  });

  it('maps 1-9 then 0 to the ten slots, and ignores other keys', () => {
    expect(keyToShortcutIndex(49)).toBe(0); // "1"
    expect(keyToShortcutIndex(57)).toBe(8); // "9"
    expect(keyToShortcutIndex(48)).toBe(9); // "0" is the tenth
    expect(keyToShortcutIndex(13)).toBeNull(); // OK
    expect(keyToShortcutIndex(403)).toBeNull(); // red
  });

  it('labels the slots 1-9 then 0, matching the keys', () => {
    expect([0, 8, 9].map(shortcutLabel)).toEqual(['1', '9', '0']);
  });

  it('numbers favorites first, then the grid', () => {
    const sections = [section('fav', 'a'), section('tile', 'b', 'c')];
    expect(shortcutIndexByFocusId(sections)).toEqual(
      new Map([
        ['fav-a', 0],
        ['tile-b', 1],
        ['tile-c', 2],
      ]),
    );
  });

  it('skips the Recent row, whose order changes as the TV is used', () => {
    const sections = [section('fav', 'a'), section('recent', 'z'), section('tile', 'b')];
    const index = shortcutIndexByFocusId(sections);
    expect(index.has('recent-z')).toBe(false);
    expect(index.get('tile-b')).toBe(1);
    expect(shortcutTiles(sections).map((t) => t.id)).toEqual(['a', 'b']);
  });

  it('stops at ten tiles, since there are only ten digits', () => {
    const many = section('tile', ...Array.from({ length: 15 }, (_, i) => `t${i}`));
    expect(shortcutIndexByFocusId([many]).size).toBe(10);
    expect(shortcutTiles([many])).toHaveLength(10);
    expect(shortcutIndexByFocusId([many]).has('tile-t10')).toBe(false);
  });
});
