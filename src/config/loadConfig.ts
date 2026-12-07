import { hbExec, isWebOS } from '../platform/luna';
import { validateConfig } from './validate';
import type { LauncherConfig } from './types';
// Bundled at build time, so it loads the same way on the TV and in a desktop browser.
import defaultConfig from './default.json';

/** Where users put their config on the TV. Outside the app dir, so app updates don't wipe it. */
export const USER_CONFIG_PATH = '/home/root/.lg-custom-launcher/config.json';

export type ConfigSource = 'user' | 'default';

export type LoadResult =
  | { ok: true; config: LauncherConfig; source: ConfigSource; notice?: string }
  | { ok: false; source: ConfigSource; errors: string[] };

async function readUserConfig(): Promise<string | null> {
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
    let parsed: unknown;
    try {
      parsed = JSON.parse(userText);
    } catch (e) {
      return { ok: false, source: 'user', errors: [`config.json is not valid JSON: ${(e as Error).message}`] };
    }
    const v = validateConfig(parsed);
    return v.ok ? { ok: true, config: v.config, source: 'user' } : { ok: false, source: 'user', errors: v.errors };
  }
  const v = validateConfig(defaultConfig);
  if (!v.ok) return { ok: false, source: 'default', errors: v.errors };
  return {
    ok: true,
    config: v.config,
    source: 'default',
    notice: isWebOS ? `No config found at ${USER_CONFIG_PATH}; showing the default.` : undefined,
  };
}
