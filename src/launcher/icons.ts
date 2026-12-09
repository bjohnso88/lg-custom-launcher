import { inputAppId, pickBrowserAppId } from '../actions';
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

/**
 * The installed app a tile opens: its appId, the built-in app behind an HDMI
 * input, or the browser for a web page. Passing the installed-app list lets a
 * web tile find whichever browser this firmware actually ships.
 */
export function tileAppId(tile: Tile, apps?: Map<string, AppInfo>): string {
  switch (tile.action.type) {
    case 'launchApp':
      return tile.action.appId;
    case 'switchInput':
      return inputAppId(tile.action.input);
    case 'openUrl':
      return pickBrowserAppId(apps);
  }
}

/**
 * Images to try for a tile, best first: the config's own icon, then the logo of
 * the installed app the tile opens. When none load, the tile shows its first letter.
 */
export function iconCandidates(tile: Tile, source: ConfigSource, apps: Map<string, AppInfo>): string[] {
  const list = [resolveIcon(tile.icon, source), apps.get(tileAppId(tile, apps))?.icon];
  return list.filter((u, i): u is string => !!u && list.indexOf(u) === i);
}
