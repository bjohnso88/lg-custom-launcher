import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LoadResult } from './config/loadConfig';
import full from '../examples/config.full.json';

const lunaCall = vi.fn<(...args: unknown[]) => Promise<{ returnValue: boolean }>>(async () => ({ returnValue: true }));
vi.mock('./platform/luna', () => ({
  isWebOS: false,
  lunaCall: (...a: unknown[]) => lunaCall(...a),
  getDeviceInfo: async () => ({ modelName: 'OLED55CXPUA', firmwareVersion: '05.40.20' }),
  hbExec: async () => '',
}));

let result: LoadResult;
vi.mock('./config/loadConfig', () => ({ loadConfig: async () => result }));

const { default: App } = await import('./App');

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

beforeEach(() => {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  lunaCall.mockClear();
  globalThis.fetch = vi.fn(async (url: string | URL | Request) => {
    const u = String(url);
    const body = u.includes('open-meteo')
      ? { current: { temperature_2m: 28.6, weather_code: 71 }, daily: { temperature_2m_max: [31], temperature_2m_min: [19] } }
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
    expect(info).toContain('5 tiles, 3 widgets');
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
