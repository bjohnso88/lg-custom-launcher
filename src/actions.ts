import type { Tile, TileAction } from './config/types';
import { lunaCall } from './platform/luna';

const LAUNCH = 'luna://com.webos.applicationManager/launch';

/** The TV's built-in web browser. Older webOS used `com.webos.app.browser`; webOS 5+ ships `com.webos.app.enactbrowser`. */
export const BROWSER_APP_ID = 'com.webos.app.enactbrowser';

/** The built-in webOS app that shows an HDMI input, e.g. HDMI_2 -> com.webos.app.hdmi2. */
export function inputAppId(input: string): string {
  return `com.webos.app.${input.toLowerCase().replace('_', '')}`;
}

/** The luna call a tile action makes. Kept separate so it can be tested without a TV. */
export function actionCall(action: TileAction): { uri: string; params: Record<string, unknown> } {
  switch (action.type) {
    case 'launchApp':
      return { uri: LAUNCH, params: action.params ? { id: action.appId, params: action.params } : { id: action.appId } };
    case 'switchInput':
      return { uri: LAUNCH, params: { id: inputAppId(action.input) } };
    case 'openUrl':
      // The browser opens straight to the page; Back on the remote returns to the launcher.
      return { uri: LAUNCH, params: { id: BROWSER_APP_ID, params: { target: action.url } } };
  }
}

export async function runTileAction(tile: Tile): Promise<void> {
  const { uri, params } = actionCall(tile.action);
  await lunaCall(uri, params);
}
