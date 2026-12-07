// Hand-kept in step with schema.json (validate.test.ts checks the examples against both).

export type HdmiInput = 'HDMI_1' | 'HDMI_2' | 'HDMI_3' | 'HDMI_4';

export type TileAction =
  | { type: 'launchApp'; appId: string; params?: Record<string, unknown> }
  | { type: 'switchInput'; input: HdmiInput };

export interface Tile {
  id: string;
  label: string;
  icon?: string;
  color?: string;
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
    };

export interface LauncherConfig {
  version: 1;
  theme?: { preset?: 'dark' | 'light'; vars?: Record<string, string>; background?: string };
  layout?: { columns?: number; widgetArea?: 'top' | 'left' | 'none' };
  tiles: Tile[];
  widgets?: Widget[];
  startup?: { focusTileId?: string };
}
