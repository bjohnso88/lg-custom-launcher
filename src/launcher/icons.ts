import type { ConfigSource } from '../config/loadConfig';

/** Folder that holds the user's config.json on the TV; relative icon paths start here. */
export const USER_CONFIG_DIR = '/home/root/.lg-custom-launcher';

/** Turns a tile's `icon` into an image URL. Relative paths are relative to the user's config file. */
export function resolveIcon(icon: string | undefined, source: ConfigSource): string | undefined {
  if (!icon) return undefined;
  if (/^(https?:|data:|file:)/i.test(icon) || icon.startsWith('/')) return icon.startsWith('/') ? `file://${icon}` : icon;
  if (source === 'user') return `file://${USER_CONFIG_DIR}/${icon.replace(/^\.\//, '')}`;
  return icon;
}
