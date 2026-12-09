// Hand-kept in step with schema.json (validate.test.ts checks the examples against both).

import type { League } from '../widgets/sports';

export type HdmiInput = 'HDMI_1' | 'HDMI_2' | 'HDMI_3' | 'HDMI_4';

export type TileAction =
  | { type: 'launchApp'; appId: string; params?: Record<string, unknown> }
  | { type: 'switchInput'; input: HdmiInput }
  | { type: 'openUrl'; url: string };

export interface Tile {
  id: string;
  label: string;
  icon?: string;
  color?: string;
  /** Label of the section this tile belongs to; tiles with the same group render together. */
  group?: string;
  action: TileAction;
}

export type Widget =
  | { type: 'clock'; hour12?: boolean; showDate?: boolean }
  | {
      type: 'weather';
      label?: string;
      lat: number;
      lon: number;
      units?: 'imperial' | 'metric';
      refreshMin?: number;
    }
  | {
      type: 'feed';
      title: string;
      url: string;
      itemsPath?: string;
      template?: string;
      maxItems?: number;
      refreshMin?: number;
    }
  | {
      type: 'sports';
      leagues: League[];
      teams?: string[];
      display?: 'box' | 'bar';
      title?: string;
      maxGames?: number;
      refreshMin?: number;
    };

export interface LauncherConfig {
  version: 1;
  theme?: {
    /** Only "dark" exists; the launcher is always dark. Kept so older configs still load. */
    preset?: 'dark';
    vars?: Record<string, string>;
    background?: string;
  };
  layout?: { columns?: number; widgetArea?: 'top' | 'left' | 'none' };
  tiles: Tile[];
  widgets?: Widget[];
  startup?: { focusTileId?: string };
  /** Tile ids to pin to a Favorites row above the grid; they're hidden from their group. */
  favorites?: string[];
  /** Automatic row showing recently launched tiles. */
  recent?: { show?: boolean; max?: number; title?: string };
}
