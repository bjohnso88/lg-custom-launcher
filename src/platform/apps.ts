/**
 * Installed apps, as the TV's app manager lists them. Tiles use these for real
 * app logos and brand colors, so nothing trademarked has to ship in this repo.
 */
import { hbExec, lunaCall, type LunaResponse } from './luna';

export interface AppInfo {
  id: string;
  title?: string;
  /** file:// URL of the app's own icon (the large one when there is one). */
  icon?: string;
  /** The app's tile color from its appinfo.json, e.g. "#e50914". */
  bgColor?: string;
}

interface RawApp {
  id?: string;
  title?: string;
  icon?: string;
  largeIcon?: string;
  folderPath?: string;
  bgColor?: string;
  iconColor?: string;
}

const LIST_APPS = 'luna://com.webos.applicationManager/listApps';

/** Absolute path for an icon that appinfo.json may give relative to the app folder. */
export function iconPath(icon: string | undefined, folderPath: string | undefined): string | undefined {
  if (!icon) return undefined;
  if (/^(https?:|data:|file:)/i.test(icon)) return icon;
  if (icon.startsWith('/')) return `file://${icon}`;
  if (!folderPath) return undefined;
  return `file://${folderPath.replace(/\/$/, '')}/${icon.replace(/^\.\//, '')}`;
}

function isColor(c: string | undefined): c is string {
  return !!c && /^#[0-9a-f]{3,8}$/i.test(c.trim());
}

export function parseApps(res: LunaResponse): Map<string, AppInfo> {
  const out = new Map<string, AppInfo>();
  const apps = Array.isArray(res.apps) ? (res.apps as RawApp[]) : [];
  for (const a of apps) {
    if (!a || typeof a.id !== 'string') continue;
    const bg = isColor(a.bgColor) ? a.bgColor : isColor(a.iconColor) ? a.iconColor : undefined;
    out.set(a.id, {
      id: a.id,
      title: a.title,
      icon: iconPath(a.largeIcon, a.folderPath) ?? iconPath(a.icon, a.folderPath),
      bgColor: bg?.trim(),
    });
  }
  return out;
}

/**
 * Lists installed apps. Asks the app manager directly; if this app isn't
 * allowed to, asks again as root through Homebrew Channel.
 */
export async function listApps(): Promise<Map<string, AppInfo>> {
  try {
    return parseApps(await lunaCall(LIST_APPS, {}));
  } catch {
    const out = await hbExec(`luna-send -n 1 -w 10000 ${LIST_APPS} '{}'`);
    return parseApps(JSON.parse(out) as LunaResponse);
  }
}

/**
 * An image the app can't open itself (another app's private folder) is read as
 * root through Homebrew Channel and returned as a data: URL.
 */
export async function readImageAsDataUrl(fileUrl: string): Promise<string> {
  const path = decodeURI(fileUrl.replace(/^file:\/\//, ''));
  if (!path.startsWith('/') || path.includes("'")) throw new Error('unsupported path');
  const b64 = (await hbExec(`base64 '${path}' | tr -d '\\n'`)).trim();
  if (!b64) throw new Error('empty image');
  const ext = path.split('.').pop()!.toLowerCase();
  const type = ext === 'svg' ? 'image/svg+xml' : ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : 'image/png';
  return `data:${type};base64,${b64}`;
}
