import type { Tile } from '../config/types';
import type { AppInfo } from '../platform/apps';

/**
 * Why a tile cannot do what it says right now, or undefined when it can.
 * Drives the greyed-out look and the note on the tile.
 *
 * An unavailable tile is still selectable: an HDMI tile wakes a console that is
 * in standby, and pressing a missing app gives a clearer error than a dead tile.
 */
export function unavailableReason(
  tile: Tile,
  apps: Map<string, AppInfo>,
  inputs: Map<string, boolean>,
): string | undefined {
  switch (tile.action.type) {
    case 'switchInput':
      return inputs.get(tile.action.input) === false ? 'Nothing connected' : undefined;

    case 'launchApp':
      // `apps` is empty until the TV answers listApps, and stays empty when the
      // call fails. Reading that as "nothing is installed" would grey out every
      // tile on the home screen, so an unknown app list means "assume fine".
      if (apps.size === 0) return undefined;
      return apps.has(tile.action.appId) ? undefined : 'Not installed';

    case 'openUrl':
      // Resolved against the installed list at launch, with a fallback.
      return undefined;
  }
}
