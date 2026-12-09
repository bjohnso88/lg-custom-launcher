import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { validateConfig } from './validate';

const load = (p: string) => JSON.parse(readFileSync(p, 'utf8'));

describe('validateConfig', () => {
  it.each(['src/config/default.json', 'examples/config.minimal.json', 'examples/config.full.json'])(
    'accepts %s',
    (path) => {
      const r = validateConfig(load(path));
      expect(r.ok ? [] : r.errors).toEqual([]);
    },
  );

  it('fills defaults', () => {
    const r = validateConfig({ version: 1, tiles: [], widgets: [{ type: 'weather', lat: 1, lon: 2 }] });
    expect(r.ok && r.config.widgets?.[0]).toMatchObject({ units: 'imperial', refreshMin: 15 });
  });

  it('rejects a bad HDMI input with a readable message', () => {
    const r = validateConfig({
      version: 1,
      tiles: [{ id: 'x', label: 'X', action: { type: 'switchInput', input: 'HDMI_9' } }],
    });
    expect(r.ok).toBe(false);
    expect(!r.ok && r.errors.join('\n')).toContain('/tiles/0/action/input');
  });

  it('rejects unknown properties and wrong version', () => {
    const r = validateConfig({ version: 2, tiles: [], colour: 'red' });
    expect(!r.ok && r.errors.join('\n')).toMatch(/unknown property "colour"/);
    expect(!r.ok && r.errors.join('\n')).toMatch(/\/version/);
  });

  it('only knows the dark theme', () => {
    expect(validateConfig({ version: 1, tiles: [], theme: { preset: 'dark' } }).ok).toBe(true);
    const r = validateConfig({ version: 1, tiles: [], theme: { preset: 'light' } });
    expect(!r.ok && r.errors.join('\n')).toContain('/theme/preset');
  });

  it('accepts web page tiles with http(s) URLs only', () => {
    const tile = (url: string) => ({ version: 1, tiles: [{ id: 'f', label: 'F', action: { type: 'openUrl', url } }] });
    expect(validateConfig(tile('https://example.com/dashboard')).ok).toBe(true);
    const r = validateConfig(tile('javascript:alert(1)'));
    expect(!r.ok && r.errors.join('\n')).toContain('/tiles/0/action/url');
  });

  it('checks sports widgets', () => {
    const ok = validateConfig({ version: 1, tiles: [], widgets: [{ type: 'sports', leagues: ['nfl'] }] });
    expect(ok.ok && ok.config.widgets?.[0]).toMatchObject({ display: 'box', refreshMin: 2 });
    expect(validateConfig({ version: 1, tiles: [], widgets: [{ type: 'sports', leagues: ['nhl'], display: 'bar' }] }).ok).toBe(true);
    const bad = validateConfig({ version: 1, tiles: [], widgets: [{ type: 'sports', leagues: ['xfl'] }] });
    expect(!bad.ok && bad.errors.join('\n')).toContain('/widgets/0/leagues/0');
  });

  it('rejects duplicate tile ids', () => {
    const tile = { id: 'a', label: 'A', action: { type: 'launchApp', appId: 'netflix' } };
    const r = validateConfig({ version: 1, tiles: [tile, tile] });
    expect(!r.ok && r.errors).toEqual(['/tiles: duplicate tile id "a"']);
  });

  it('names unknown action and widget types', () => {
    const r = validateConfig({
      version: 1,
      tiles: [{ id: 'a', label: 'A', action: { type: 'teleport' } }],
      widgets: [{ type: 'radar' }],
    });
    const msg = !r.ok ? r.errors.join('\n') : '';
    expect(msg).toContain('/tiles/0/action: unknown type "teleport"');
    expect(msg).toContain('/widgets/0: unknown type "radar"');
  });

  it('rejects non-objects', () => {
    expect(validateConfig(null).ok).toBe(false);
    expect(validateConfig('nope').ok).toBe(false);
  });

  it('accepts favorites that name real tiles, rejects ones that do not', () => {
    const tile = { id: 'a', label: 'A', action: { type: 'launchApp', appId: 'netflix' } };
    expect(validateConfig({ version: 1, tiles: [tile], favorites: ['a'] }).ok).toBe(true);
    const r = validateConfig({ version: 1, tiles: [tile], favorites: ['a', 'ghost'] });
    expect(!r.ok && r.errors).toEqual(['/favorites: no tile has id "ghost"']);
  });

  it('accepts tile groups and a recent config', () => {
    const r = validateConfig({
      version: 1,
      tiles: [{ id: 'a', label: 'A', group: 'Watch', action: { type: 'launchApp', appId: 'netflix' } }],
      recent: { show: true, max: 5 },
    });
    expect(r.ok).toBe(true);
  });
});
