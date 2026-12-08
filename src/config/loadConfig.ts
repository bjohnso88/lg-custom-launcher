import { hbExec, isWebOS } from '../platform/luna';
import { validateConfig } from './validate';
import type { LauncherConfig } from './types';
// Bundled at build time, so it loads the same way on the TV and in a desktop browser.
import defaultConfig from './default.json';

/** Where users put their config on the TV. Outside the app dir, so app updates don't wipe it. */
export const USER_CONFIG_PATH = '/home/root/.lg-custom-launcher/config.json';

export type ConfigSource = 'user' | 'default';

export type LoadResult =
  | { ok: true; config: LauncherConfig; source: ConfigSource; where: string; notice?: string }
  | { ok: false; source: ConfigSource; where: string; errors: string[] };

/** Desktop preview only: `?config=examples/config.full.json` loads that file instead of the default. */
function previewConfigUrl(): string | null {
  if (isWebOS || typeof location === 'undefined') return null;
  return new URLSearchParams(location.search).get('config');
}

async function readUserConfig(): Promise<string | null> {
  const preview = previewConfigUrl();
  if (preview) {
    const res = await fetch(preview);
    if (!res.ok) throw new Error(`couldn't load ${preview}: HTTP ${res.status}`);
    return res.text();
  }
  if (!isWebOS) return null;
  try {
    // `cat` fails (non-zero exit -> luna error) when the file is absent.
    return await hbExec(`cat '${USER_CONFIG_PATH}'`);
  } catch {
    return null;
  }
}

export async function loadConfig(): Promise<LoadResult> {
  const userText = await readUserConfig();
  if (userText !== null) {
    const where = previewConfigUrl() ?? USER_CONFIG_PATH;
    let parsed: unknown;
    try {
      parsed = JSON.parse(userText);
    } catch (e) {
      return { ok: false, source: 'user', where, errors: [`config.json is not valid JSON: ${(e as Error).message}`] };
    }
    const v = validateConfig(parsed);
    return v.ok ? { ok: true, config: v.config, source: 'user', where } : { ok: false, source: 'user', where, errors: v.errors };
  }
  const where = 'built-in default';
  const v = validateConfig(defaultConfig);
  if (!v.ok) return { ok: false, source: 'default', where, errors: v.errors };
  return {
    ok: true,
    config: v.config,
    source: 'default',
    where,
    notice: isWebOS ? `No config found at ${USER_CONFIG_PATH}; showing the default.` : undefined,
  };
}
