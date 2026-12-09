import type { Tile, TileAction } from './config/types';
import { lunaCall } from './platform/luna';

const LAUNCH = 'luna://com.webos.applicationManager/launch';

/**
 * Ids the TV's built-in browser goes by, preferred first. webOS 5+ (the CX and
 * later) ships `com.webos.app.enactbrowser`; older firmware used
 * `com.webos.app.browser`. Which one is present is decided at runtime from the
 * installed app list rather than assumed, so openUrl tiles work on both.
 */
export const BROWSER_APP_IDS = ['com.webos.app.enactbrowser', 'com.webos.app.browser'];

/** Used when there is no installed-app list to choose from (tests, first paint). */
export const BROWSER_APP_ID = BROWSER_APP_IDS[0];

/** The browser id this TV actually has installed, else the preferred default. */
export function pickBrowserAppId(apps: Map<string, unknown> | undefined): string {
  if (apps) for (const id of BROWSER_APP_IDS) if (apps.has(id)) return id;
  return BROWSER_APP_ID;
}

/** The built-in webOS app that shows an HDMI input, e.g. HDMI_2 -> com.webos.app.hdmi2. */
export function inputAppId(input: string): string {
  return `com.webos.app.${input.toLowerCase().replace('_', '')}`;
}

/** The luna call a tile action makes. Kept separate so it can be tested without a TV. */
export function actionCall(
  action: TileAction,
  browserAppId: string = BROWSER_APP_ID,
): { uri: string; params: Record<string, unknown> } {
  switch (action.type) {
    case 'launchApp':
      return { uri: LAUNCH, params: action.params ? { id: action.appId, params: action.params } : { id: action.appId } };
    case 'switchInput':
      return { uri: LAUNCH, params: { id: inputAppId(action.input) } };
    case 'openUrl':
      // The browser opens straight to the page; Back on the remote returns to the launcher.
      return { uri: LAUNCH, params: { id: browserAppId, params: { target: action.url } } };
  }
}

export async function runTileAction(tile: Tile, browserAppId?: string): Promise<void> {
  const { uri, params } = actionCall(tile.action, browserAppId);
  await lunaCall(uri, params);
}
