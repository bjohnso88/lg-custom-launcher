import { describe, expect, it } from 'vitest';
import type { Tile } from '../config/types';
import type { AppInfo } from '../platform/apps';
import { unavailableReason } from './availability';

const app = (id: string): Tile => ({ id, label: id, action: { type: 'launchApp', appId: id } });
const hdmi = (input: 'HDMI_1' | 'HDMI_2'): Tile => ({
  id: input,
  label: input,
  action: { type: 'switchInput', input },
});
const web: Tile = { id: 'w', label: 'W', action: { type: 'openUrl', url: 'https://example.com' } };

const installed = (...ids: string[]) => new Map<string, AppInfo>(ids.map((id) => [id, { id }]));
const noApps = new Map<string, AppInfo>();
const noInputs = new Map<string, boolean>();

describe('unavailableReason', () => {
  it('marks an app that is not installed', () => {
    expect(unavailableReason(app('plex'), installed('netflix'), noInputs)).toBe('Not installed');
  });

  it('leaves an installed app alone', () => {
    expect(unavailableReason(app('netflix'), installed('netflix', 'hulu'), noInputs)).toBeUndefined();
  });

  it('assumes every app is fine while the app list is unknown', () => {
    // Empty until listApps answers, and permanently empty if it fails. Greying
    // out the whole home screen in that case would be far worse than doing nothing.
    expect(unavailableReason(app('netflix'), noApps, noInputs)).toBeUndefined();
  });

  it('marks an HDMI input with nothing plugged in', () => {
    const inputs = new Map([['HDMI_2', false]]);
    expect(unavailableReason(hdmi('HDMI_2'), noApps, inputs)).toBe('Nothing connected');
  });

  it('leaves a connected input, and one the TV says nothing about, alone', () => {
    const inputs = new Map([['HDMI_1', true]]);
    expect(unavailableReason(hdmi('HDMI_1'), noApps, inputs)).toBeUndefined();
    expect(unavailableReason(hdmi('HDMI_2'), noApps, inputs)).toBeUndefined();
  });

  it('never marks a web tile, since the browser is resolved with a fallback', () => {
    expect(unavailableReason(web, installed('netflix'), noInputs)).toBeUndefined();
    expect(unavailableReason(web, noApps, noInputs)).toBeUndefined();
  });
});
