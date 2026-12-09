import { useEffect, useState } from 'react';
import type { ConfigSource } from '../config/loadConfig';
import type { LauncherConfig, Tile, Widget } from '../config/types';
import { useFocusable } from '../nav/useFocusable';
import { listApps, readImageAsDataUrl, type AppInfo } from '../platform/apps';
import { getInputStatus } from '../platform/inputs';
import { isWebOS } from '../platform/luna';
import { SportsBar } from '../widgets/Sports';
import { WidgetView } from '../widgets/Widgets';
import { iconCandidates, tileAppId } from './icons';
import { loadRecent } from './recent';

const NO_APPS = new Map<string, AppInfo>();

/** Installed apps (for logos and colors); empty until the TV answers, or if it can't. */
function useInstalledApps(): Map<string, AppInfo> {
  const [apps, setApps] = useState(NO_APPS);
  useEffect(() => {
    let live = true;
    listApps().then(
      (a) => live && setApps(a),
      (e: Error) => console.warn('listApps failed:', e.message),
    );
    return () => {
      live = false;
    };
  }, []);
  return apps;
}

const NO_INPUTS = new Map<string, boolean>();
const INPUT_POLL_MS = 15_000;

/**
 * Which HDMI inputs have something connected; checked now and every 15 seconds,
 * so plugging in a console updates its tile. Empty if the TV can't say.
 */
function useInputStatus(): Map<string, boolean> {
  const [inputs, setInputs] = useState(NO_INPUTS);
  useEffect(() => {
    let live = true;
    const check = () =>
      getInputStatus().then(
        (s) => live && setInputs(s),
        (e: Error) => console.warn('getAllInputStatus failed:', e.message),
      );
    check();
    const timer = setInterval(check, INPUT_POLL_MS);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, []);
  return inputs;
}

/**
 * Tile ids most recently launched (newest first). Refreshes when the launcher
 * becomes visible again, so going into Netflix and coming back reorders Recent.
 */
function useRecentTileIds(max: number): string[] {
  const [ids, setIds] = useState<string[]>(() => loadRecent().slice(0, max).map((e) => e.id));
  useEffect(() => {
    const refresh = () => setIds(loadRecent().slice(0, max).map((e) => e.id));
    refresh();
    const onVis = () => {
      if (!document.hidden) refresh();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', refresh);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('focus', refresh);
    };
  }, [max]);
  return ids;
}

const isBar = (w: Widget) => w.type === 'sports' && w.display === 'bar';

interface Props {
  config: LauncherConfig;
  source: ConfigSource;
  onSelectTile: (tile: Tile) => void;
}

interface Section {
  key: string;
  title?: string;
  /** Prefix used on each tile's focus id so a tile can appear in more than one section. */
  prefix: string;
  tiles: Tile[];
}

/** Groups tiles by their `group` field, preserving each group's first-appearance order. */
function groupTiles(tiles: Tile[]): Array<{ title?: string; tiles: Tile[] }> {
  const order: string[] = [];
  const byGroup = new Map<string, Tile[]>();
  for (const t of tiles) {
    const g = t.group ?? '';
    if (!byGroup.has(g)) {
      byGroup.set(g, []);
      order.push(g);
    }
    byGroup.get(g)!.push(t);
  }
  return order.map((g) => ({ title: g || undefined, tiles: byGroup.get(g)! }));
}

/** The home screen: widget area (top, left or none) plus the tile sections. */
export function Launcher({ config, source, onSelectTile }: Props) {
  const columns = config.layout?.columns ?? 6;
  const apps = useInstalledApps();
  const inputs = useInputStatus();
  const boxed = (config.widgets ?? []).filter((w) => !isBar(w));
  const bars = (config.widgets ?? []).filter(isBar);
  const area = boxed.length ? (config.layout?.widgetArea ?? 'top') : 'none';

  const favIds = new Set(config.favorites ?? []);
  const tilesById = new Map(config.tiles.map((t) => [t.id, t]));
  const favTiles = (config.favorites ?? [])
    .map((id) => tilesById.get(id))
    .filter((t): t is Tile => !!t);

  const recentShow = config.recent?.show ?? true;
  const recentMax = config.recent?.max ?? 6;
  const recentTitle = config.recent?.title ?? 'Recent';
  const recentIds = useRecentTileIds(recentMax);
  const recentTiles = recentShow
    ? recentIds
        .map((id) => tilesById.get(id))
        .filter((t): t is Tile => !!t)
    : [];

  const mainTiles = config.tiles.filter((t) => !favIds.has(t.id));
  const groups = groupTiles(mainTiles);

  const sections: Section[] = [];
  if (favTiles.length) sections.push({ key: 'favorites', title: 'Favorites', prefix: 'fav', tiles: favTiles });
  if (recentTiles.length) sections.push({ key: 'recent', title: recentTitle, prefix: 'recent', tiles: recentTiles });
  groups.forEach((g, i) =>
    sections.push({
      key: `grid-${g.title ?? '__none'}-${i}`,
      title: g.title,
      // Main-grid tiles keep the bare `tile-${id}` focus id so startup.focusTileId still points here.
      prefix: 'tile',
      tiles: g.tiles,
    }),
  );

  return (
    <div className={`launcher area-${area}${bars.length ? ' has-bar' : ''}`}>
      {area !== 'none' && (
        <div className="widgets">
          {boxed.map((w, i) => (
            <WidgetView key={`${w.type}-${i}`} widget={w} />
          ))}
        </div>
      )}
      <div className="tiles-wrap">
        {sections.map((section) => (
          <TileSection
            key={section.key}
            section={section}
            columns={columns}
            source={source}
            apps={apps}
            inputs={inputs}
            onSelectTile={onSelectTile}
          />
        ))}
        {config.tiles.length === 0 && <div className="empty dim">No tiles yet. Add some to config.json.</div>}
      </div>
      {bars.map((w, i) => (
        <SportsBar key={`bar-${i}`} widget={w as Extract<Widget, { type: 'sports' }>} />
      ))}
    </div>
  );
}

interface SectionProps {
  section: Section;
  columns: number;
  source: ConfigSource;
  apps: Map<string, AppInfo>;
  inputs: Map<string, boolean>;
  onSelectTile: (tile: Tile) => void;
}

function TileSection({ section, columns, source, apps, inputs, onSelectTile }: SectionProps) {
  return (
    <div className="tile-section">
      {section.title && <div className="tile-section-title">{section.title}</div>}
      <div className="tiles" style={{ gridTemplateColumns: `repeat(${columns}, var(--tile-w))` }}>
        {section.tiles.map((t) => (
          <TileView
            key={`${section.prefix}-${t.id}`}
            focusId={`${section.prefix}-${t.id}`}
            tile={t}
            source={source}
            apps={apps}
            disconnected={t.action.type === 'switchInput' && inputs.get(t.action.input) === false}
            onSelect={() => onSelectTile(t)}
          />
        ))}
      </div>
    </div>
  );
}

interface TileProps {
  tile: Tile;
  focusId: string;
  source: ConfigSource;
  apps: Map<string, AppInfo>;
  /** An HDMI tile whose input the TV reports as having nothing connected. */
  disconnected: boolean;
  onSelect: () => void;
}

function TileView({ tile, focusId, source, apps, disconnected, onSelect }: TileProps) {
  const { ref, focused } = useFocusable<HTMLDivElement>(focusId, onSelect);
  const candidates = iconCandidates(tile, source, apps);
  const key = candidates.join('|');
  // Which candidate is showing, and a data: URL standing in for it if the file needed root to read.
  const [state, setState] = useState({
    key,
    index: 0,
    data: undefined as string | undefined,
    triedRoot: false,
  });
  const cur = state.key === key ? state : { key, index: 0, data: undefined, triedRoot: false };
  const url = cur.data ?? candidates[cur.index];

  const onError = () => {
    const failed = candidates[cur.index];
    if (isWebOS && !cur.triedRoot && failed?.startsWith('file://')) {
      setState({ ...cur, triedRoot: true });
      readImageAsDataUrl(failed).then(
        (data) => setState((s) => (s.key === key && s.index === cur.index ? { ...s, data } : s)),
        () =>
          setState((s) =>
            s.key === key && s.index === cur.index
              ? { ...s, index: s.index + 1, triedRoot: false, data: undefined }
              : s,
          ),
      );
      return;
    }
    setState({ key, index: cur.index + 1, data: undefined, triedRoot: false });
  };

  const color = tile.color ?? apps.get(tileAppId(tile))?.bgColor;
  return (
    <div
      ref={ref}
      className={`tile${focused ? ' focused' : ''}${url ? ' has-icon' : ''}${disconnected ? ' disconnected' : ''}`}
      style={color && !disconnected ? { background: color } : undefined}
      data-tile={tile.id}
    >
      {url ? (
        <img className="tile-icon" src={url} alt="" onError={onError} />
      ) : (
        <div className="tile-mono">{tile.label.slice(0, 1).toUpperCase()}</div>
      )}
      <div className="tile-label">{tile.label}</div>
      {disconnected && (
        <div className="tile-x" title="Nothing connected">
          ✕
        </div>
      )}
    </div>
  );
}
