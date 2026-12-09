import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LoadResult } from './config/loadConfig';
import full from '../examples/config.full.json';

const lunaCall = vi.fn<(...args: unknown[]) => Promise<{ returnValue: boolean; apps?: unknown[] }>>(async () => ({
  returnValue: true,
}));
// HDMI 2 (PS5 tile) has nothing plugged in; HDMI 3 (PC tile) does.
const inputs = [
  { id: 'HDMI_2', connected: false },
  { id: 'HDMI_3', connected: true },
];
// The apps config.full.json's tiles point at, so only the deliberately-missing
// one reads as uninstalled. Netflix is absent on purpose: see the greyed-out test.
const installed = [
  { id: 'cdp-30', title: 'Plex', largeIcon: 'plex-large.png', folderPath: '/media/cryptofs/apps/usr/palm/applications/cdp-30', bgColor: '#282a2d' },
  { id: 'com.webos.app.hdmi3', title: 'HDMI 3', icon: '/usr/palm/applications/com.webos.app.hdmi3/icon.png' },
  { id: 'youtube.leanback.v4', title: 'YouTube' },
];
vi.mock('./platform/luna', () => ({
  isWebOS: false,
  lunaCall: (...a: unknown[]) => lunaCall(...a),
  getDeviceInfo: async () => ({ modelName: 'OLED55CXPUA', firmwareVersion: '05.40.20' }),
  hbExec: async () => '',
}));

let result: LoadResult;
vi.mock('./config/loadConfig', () => ({ loadConfig: async () => result }));

const { default: App } = await import('./App');

function scoreboard(league: string) {
  const team = (abbr: string, homeAway: string, score: string) => ({ homeAway, score, team: { abbreviation: abbr, displayName: abbr } });
  return league === 'nfl'
    ? {
        events: [
          { id: '1', date: '2026-12-08T01:20Z', status: { type: { state: 'in', shortDetail: 'Q3 4:12' } }, competitions: [{ competitors: [team('BUF', 'home', '17'), team('KC', 'away', '24')] }] },
        ],
      }
    : {
        events: [
          { id: '2', date: '2026-12-08T00:00Z', status: { type: { state: 'post', shortDetail: 'Final' } }, competitions: [{ competitors: [team('BOS', 'home', '101'), team('LAL', 'away', '99')] }] },
        ],
      };
}

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement;
let root: Root;

const flush = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });

async function render() {
  await act(async () => root.render(<App />));
  await flush();
  await flush();
}
const key = (keyCode: number) => act(async () => { window.dispatchEvent(new KeyboardEvent('keydown', { keyCode } as KeyboardEventInit)); });

// jsdom only exposes localStorage for documents with a real origin, so provide
// one unconditionally. The Recent row depends on it, and we want it exercised.
function memoryStorage(): Storage {
  let store: Record<string, string> = {};
  return {
    get length() {
      return Object.keys(store).length;
    },
    clear: () => {
      store = {};
    },
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => {
      store[k] = String(v);
    },
    removeItem: (k) => {
      delete store[k];
    },
    key: (i) => Object.keys(store)[i] ?? null,
  };
}

beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage());
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  lunaCall.mockClear();
  lunaCall.mockImplementation(async (uri) =>
    String(uri).endsWith('/listApps')
      ? { returnValue: true, apps: installed }
      : String(uri).endsWith('/getAllInputStatus')
        ? { returnValue: true, devices: inputs }
        : { returnValue: true },
  );
  globalThis.fetch = vi.fn(async (url: string | URL | Request) => {
    const u = String(url);
    const body = u.includes('open-meteo')
      ? { current: { temperature_2m: 28.6, weather_code: 71 }, daily: { temperature_2m_max: [31], temperature_2m_min: [19] } }
      : u.includes('espn.com')
        ? scoreboard(u.includes('/nfl/') ? 'nfl' : 'nba')
        : { hits: [{ title: 'First story' }, { title: 'Second story' }] };
    return new Response(JSON.stringify(body), { status: 200 });
  }) as typeof fetch;
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe('launcher screen', () => {
  it('shows every tile and widget from the config', async () => {
    result = { ok: true, config: full as never, source: 'user', where: 'test' };
    await render();
    const labels = [...host.querySelectorAll('.tile-label')].map((e) => e.textContent);
    expect(labels).toEqual(['YouTube', 'Netflix', 'Plex', 'PS5', 'PC']);
    expect(host.querySelector('.launcher.area-top')).not.toBeNull();
    expect(host.querySelector('.weather-temp')?.textContent).toBe('29°F');
    expect(host.querySelector('.widget-weather')?.textContent).toContain('Snow · H 31° L 19°');
    expect([...host.querySelectorAll('.feed-lines li')].map((e) => e.textContent)).toEqual(['First story', 'Second story']);
  });

  it("shows installed apps' logos, then the letter when a logo won't load", async () => {
    result = { ok: true, config: full as never, source: 'user', where: 'test' };
    await render();
    const img = (id: string) => host.querySelector(`[data-tile="${id}"] img`) as HTMLImageElement | null;
    // Plex: relative icon from the app's own folder, plus its brand color (no color in config)
    expect(img('plex')?.getAttribute('src')).toBe('file:///media/cryptofs/apps/usr/palm/applications/cdp-30/plex-large.png');
    expect((host.querySelector('[data-tile="plex"]') as HTMLElement).style.background).toContain('rgb(40, 42, 45)');
    // HDMI 3 tile uses the HDMI app's icon; HDMI 2 isn't in the list, so it gets a letter
    expect(img('pc')?.getAttribute('src')).toBe('file:///usr/palm/applications/com.webos.app.hdmi3/icon.png');
    expect(host.querySelector('[data-tile="ps5"] .tile-mono')?.textContent).toBe('P');
    // a config color wins over the app's
    expect((host.querySelector('[data-tile="youtube"]') as HTMLElement).style.background).toContain('rgb(196, 48, 43)');
    // a logo that fails to load falls back to the letter
    await act(async () => img('plex')!.dispatchEvent(new Event('error')));
    expect(img('plex')).toBeNull();
    expect(host.querySelector('[data-tile="plex"] .tile-mono')?.textContent).toBe('P');
  });

  it('grays out HDMI tiles with nothing connected, and they still switch', async () => {
    result = { ok: true, config: full as never, source: 'user', where: 'test' };
    await render();
    const ps5 = host.querySelector('[data-tile="ps5"]') as HTMLElement;
    expect(ps5.className).toContain('unavailable');
    expect(ps5.querySelector('.tile-x')?.getAttribute('title')).toBe('Nothing connected');
    expect(host.querySelector('[data-tile="pc"]')!.className).not.toContain('unavailable');
    expect(host.querySelector('[data-tile="youtube"]')!.className).not.toContain('unavailable');
    await act(async () => ps5.click());
    expect(lunaCall).toHaveBeenLastCalledWith('luna://com.webos.applicationManager/launch', { id: 'com.webos.app.hdmi2' });
  });

  it('grays out a tile whose app is not installed, and still tries it', async () => {
    result = { ok: true, config: full as never, source: 'user', where: 'test' };
    await render();
    // Netflix is deliberately absent from `installed`.
    const netflix = host.querySelector('[data-tile="netflix"]') as HTMLElement;
    expect(netflix.className).toContain('unavailable');
    expect(netflix.querySelector('.tile-x')?.getAttribute('title')).toBe('Not installed');
    await act(async () => netflix.click());
    expect(lunaCall).toHaveBeenLastCalledWith('luna://com.webos.applicationManager/launch', { id: 'netflix' });
  });

  it('leaves every tile normal while the TV has not answered listApps', async () => {
    lunaCall.mockImplementation(async (uri) =>
      String(uri).endsWith('/listApps')
        ? Promise.reject(new Error('not allowed'))
        : { returnValue: true, devices: inputs },
    );
    result = { ok: true, config: full as never, source: 'user', where: 'test' };
    await render();
    // Greying out the whole home screen because the app list is unknown would
    // be far worse than showing tiles that might not work.
    expect(host.querySelector('[data-tile="netflix"]')!.className).not.toContain('unavailable');
    expect(host.querySelector('[data-tile="plex"]')!.className).not.toContain('unavailable');
  });

  it('fires a tile by its number key and shows the digit on it', async () => {
    result = { ok: true, config: full as never, source: 'user', where: 'test' };
    await render();
    // config.full.json has no favorites, so the grid order is the key order.
    expect(host.querySelector('[data-tile="youtube"] .tile-key')?.textContent).toBe('1');
    expect(host.querySelector('[data-tile="netflix"] .tile-key')?.textContent).toBe('2');
    await key(51); // "3" -> Plex
    expect(lunaCall).toHaveBeenLastCalledWith('luna://com.webos.applicationManager/launch', { id: 'cdp-30' });
  });

  it('skips the Recent row when assigning number keys', async () => {
    localStorage.setItem('lg-custom-launcher:recent', JSON.stringify([{ id: 'ps5', at: Date.now() }]));
    result = { ok: true, config: full as never, source: 'user', where: 'test' };
    await render();
    // Recent renders above the grid but reorders itself as the TV is used, so
    // "1" must still mean the first grid tile, not whatever Recent floated up.
    expect(host.querySelectorAll('[data-tile="ps5"] .tile-key')).toHaveLength(1);
    await key(49); // "1"
    expect(lunaCall).toHaveBeenLastCalledWith('luna://com.webos.applicationManager/launch', {
      id: 'youtube.leanback.v4',
    });
  });

  it('shows a scoreboard bar along the bottom, live games first', async () => {
    result = { ok: true, config: full as never, source: 'user', where: 'test' };
    await render();
    const cards = [...host.querySelectorAll('.sports-bar .bar-copy:first-child .bar-card')];
    expect(cards.map((c) => c.querySelector('.bar-status')?.textContent)).toEqual(['NFLQ3 4:12', 'NBAFinal']);
    expect([...cards[0].querySelectorAll('.bar-abbr')].map((e) => e.textContent)).toEqual(['KC', 'BUF']);
    expect([...cards[0].querySelectorAll('.bar-score')].map((e) => e.textContent)).toEqual(['24', '17']);
    expect(cards[0].querySelector('.live-dot')).not.toBeNull();
    expect(cards[1].className).toContain('loser-away'); // LAL lost 99–101
    expect(host.querySelector('.launcher.has-bar')).not.toBeNull();
  });

  it('starts on the configured tile, or the first tile if that id is unknown', async () => {
    result = { ok: true, config: full as never, source: 'user', where: 'test' };
    await render();
    expect(host.querySelector('.tile.focused')?.getAttribute('data-tile')).toBe('youtube');

    act(() => root.unmount());
    root = createRoot(host);
    result = { ok: true, config: { ...full, startup: { focusTileId: 'gone' } } as never, source: 'user', where: 'test' };
    await render();
    expect(host.querySelector('.tile.focused')?.getAttribute('data-tile')).toBe('youtube');
  });

  it('keeps startup focus on the configured tile when a Recent row is showing', async () => {
    // The user has launched PS5 before, so Recent renders above the grid.
    localStorage.setItem('lg-custom-launcher:recent', JSON.stringify([{ id: 'ps5', at: Date.now() }]));
    result = { ok: true, config: full as never, source: 'user', where: 'test' };
    await render();
    expect(host.querySelector('.tile.focused')?.getAttribute('data-tile')).toBe('youtube');
  });

  it('keeps startup focus on the configured tile when that tile is a favorite', async () => {
    result = {
      ok: true,
      config: { ...full, favorites: ['youtube'] } as never,
      source: 'user',
      where: 'test',
    };
    await render();
    expect(host.querySelector('.tile.focused')?.getAttribute('data-tile')).toBe('youtube');
  });

  it('picks the configured favorite, not merely the first one in the row', async () => {
    // PS5 renders first in Favorites, but YouTube is the configured startup tile.
    result = {
      ok: true,
      config: { ...full, favorites: ['ps5', 'youtube'] } as never,
      source: 'user',
      where: 'test',
    };
    await render();
    expect(host.querySelector('.tile.focused')?.getAttribute('data-tile')).toBe('youtube');
  });

  it('falls back to the first grid tile, not a Recent tile, for an unknown startup id', async () => {
    localStorage.setItem('lg-custom-launcher:recent', JSON.stringify([{ id: 'ps5', at: Date.now() }]));
    result = {
      ok: true,
      config: { ...full, startup: { focusTileId: 'gone' } } as never,
      source: 'user',
      where: 'test',
    };
    await render();
    expect(host.querySelector('.tile.focused')?.getAttribute('data-tile')).toBe('youtube');
  });

  it('opens apps and switches inputs when a tile is selected', async () => {
    result = { ok: true, config: full as never, source: 'user', where: 'test' };
    await render();
    await act(async () => (host.querySelector('[data-tile="netflix"]') as HTMLElement).click());
    expect(lunaCall).toHaveBeenLastCalledWith('luna://com.webos.applicationManager/launch', { id: 'netflix' });
    await act(async () => (host.querySelector('[data-tile="ps5"]') as HTMLElement).click());
    expect(lunaCall).toHaveBeenLastCalledWith('luna://com.webos.applicationManager/launch', { id: 'com.webos.app.hdmi2' });
    expect(host.querySelector('.toast')?.textContent).toContain('PS5');
  });

  it('says so when a tile fails to open', async () => {
    result = { ok: true, config: full as never, source: 'user', where: 'test' };
    await render();
    lunaCall.mockRejectedValueOnce(new Error('app not installed'));
    await act(async () => (host.querySelector('[data-tile="plex"]') as HTMLElement).click());
    await flush();
    expect(host.querySelector('.toast.error')?.textContent).toBe("Couldn't open Plex: app not installed");
  });

  it('puts widgets on the left or hides them', async () => {
    result = { ok: true, config: { ...full, layout: { columns: 3, widgetArea: 'left' } } as never, source: 'user', where: 'test' };
    await render();
    expect(host.querySelector('.launcher.area-left .widgets')).not.toBeNull();
    expect((host.querySelector('.tiles') as HTMLElement).style.gridTemplateColumns).toBe('repeat(3, var(--tile-w))');
  });

  it('shows the info panel on the blue button', async () => {
    result = { ok: true, config: full as never, source: 'user', where: '/home/root/.lg-custom-launcher/config.json' };
    await render();
    await key(406);
    await flush();
    const info = host.querySelector('.info-panel')?.textContent ?? '';
    expect(info).toContain('OLED55CXPUA');
    expect(info).toContain('5 tiles, 4 widgets');
    await key(406);
    expect(host.querySelector('.info-panel')).toBeNull();
  });

  it('lists config errors with a reload button', async () => {
    result = { ok: false, source: 'user', where: '/home/root/.lg-custom-launcher/config.json', errors: ['/tiles/0/action/input: must be one of HDMI_1…'] };
    await render();
    expect(host.textContent).toContain('Your config has a problem');
    expect(host.textContent).toContain('/tiles/0/action/input');
    expect(host.querySelector('.btn.focused')).not.toBeNull();
  });
});
