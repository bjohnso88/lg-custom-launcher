import { describe, expect, it } from 'vitest';
import type { Tile } from '../config/types';
import { iconCandidates, resolveIcon } from './icons';

describe('resolveIcon', () => {
  it('keeps URLs and makes absolute paths file URLs', () => {
    expect(resolveIcon('https://x/y.png', 'user')).toBe('https://x/y.png');
    expect(resolveIcon('/media/icons/a.png', 'user')).toBe('file:///media/icons/a.png');
    expect(resolveIcon(undefined, 'user')).toBeUndefined();
  });

  it('reads relative paths from the user config folder', () => {
    expect(resolveIcon('icons/netflix.png', 'user')).toBe('file:///home/root/.lg-custom-launcher/icons/netflix.png');
    expect(resolveIcon('./a.png', 'user')).toBe('file:///home/root/.lg-custom-launcher/a.png');
  });
});

describe('iconCandidates', () => {
  const apps = new Map([
    ['netflix', { id: 'netflix', icon: 'file:///apps/netflix/icon.png' }],
    ['com.webos.app.hdmi1', { id: 'com.webos.app.hdmi1', icon: 'file:///apps/hdmi1/icon.png' }],
  ]);
  const tile = (extra: object) => ({ id: 't', label: 'T', ...extra }) as Tile;

  it("tries the config icon first, then the installed app's logo", () => {
    expect(iconCandidates(tile({ icon: 'n.png', action: { type: 'launchApp', appId: 'netflix' } }), 'user', apps)).toEqual([
      'file:///home/root/.lg-custom-launcher/n.png',
      'file:///apps/netflix/icon.png',
    ]);
    expect(iconCandidates(tile({ action: { type: 'switchInput', input: 'HDMI_1' } }), 'user', apps)).toEqual([
      'file:///apps/hdmi1/icon.png',
    ]);
    expect(iconCandidates(tile({ action: { type: 'launchApp', appId: 'unknown' } }), 'user', apps)).toEqual([]);
    const withBrowser = new Map([['com.webos.app.enactbrowser', { id: 'com.webos.app.enactbrowser', icon: 'file:///b.png' }]]);
    expect(iconCandidates(tile({ action: { type: 'openUrl', url: 'https://x' } }), 'user', withBrowser)).toEqual([
      'file:///b.png',
    ]);
  });
});
