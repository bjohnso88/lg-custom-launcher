import { inputAppId } from '../actions';
import type { ConfigSource } from '../config/loadConfig';
import type { Tile } from '../config/types';
import type { AppInfo } from '../platform/apps';

/** Folder that holds the user's config.json on the TV; relative icon paths start here. */
export const USER_CONFIG_DIR = '/home/root/.lg-custom-launcher';

/** Turns a tile's `icon` into an image URL. Relative paths are relative to the user's config file. */
export function resolveIcon(icon: string | undefined, source: ConfigSource): string | undefined {
  if (!icon) return undefined;
  if (/^(https?:|data:|file:)/i.test(icon) || icon.startsWith('/'))
    return icon.startsWith('/') ? `file://${icon}` : icon;
  if (source === 'user') return `file://${USER_CONFIG_DIR}/${icon.replace(/^\.\//, '')}`;
  return icon;
}

/** The installed app a tile opens: its appId, or the built-in app behind an HDMI input. */
export function tileAppId(tile: Tile): string {
  return tile.action.type === 'launchApp' ? tile.action.appId : inputAppId(tile.action.input);
}

/**
 * Images to try for a tile, best first: the config's own icon, then the logo of
 * the installed app the tile opens. When none load, the tile shows its first letter.
 */
export function iconCandidates(tile: Tile, source: ConfigSource, apps: Map<string, AppInfo>): string[] {
  const list = [resolveIcon(tile.icon, source), apps.get(tileAppId(tile))?.icon];
  return list.filter((u, i): u is string => !!u && list.indexOf(u) === i);
}
