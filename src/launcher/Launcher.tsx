import { useState } from 'react';
import type { ConfigSource } from '../config/loadConfig';
import type { LauncherConfig, Tile } from '../config/types';
import { useFocusable } from '../nav/useFocusable';
import { WidgetView } from '../widgets/Widgets';
import { resolveIcon } from './icons';

interface Props {
  config: LauncherConfig;
  source: ConfigSource;
  onSelectTile: (tile: Tile) => void;
}

/** The home screen: widget area (top, left or none) plus the tile grid. */
export function Launcher({ config, source, onSelectTile }: Props) {
  const columns = config.layout?.columns ?? 6;
  const area = config.widgets?.length ? (config.layout?.widgetArea ?? 'top') : 'none';
  return (
    <div className={`launcher area-${area}`}>
      {area !== 'none' && (
        <div className="widgets">
          {config.widgets!.map((w, i) => (
            <WidgetView key={`${w.type}-${i}`} widget={w} />
          ))}
        </div>
      )}
      <div className="tiles-wrap">
        <div className="tiles" style={{ gridTemplateColumns: `repeat(${columns}, var(--tile-w))` }}>
          {config.tiles.map((t) => (
            <TileView key={t.id} tile={t} source={source} onSelect={() => onSelectTile(t)} />
          ))}
        </div>
        {config.tiles.length === 0 && <div className="empty dim">No tiles yet. Add some to config.json.</div>}
      </div>
    </div>
  );
}

function TileView({ tile, source, onSelect }: { tile: Tile; source: ConfigSource; onSelect: () => void }) {
  const { ref, focused } = useFocusable<HTMLDivElement>(`tile-${tile.id}`, onSelect);
  const [iconFailed, setIconFailed] = useState(false);
  const icon = iconFailed ? undefined : resolveIcon(tile.icon, source);
  return (
    <div
      ref={ref}
      className={`tile${focused ? ' focused' : ''}`}
      style={tile.color ? { background: tile.color } : undefined}
      data-tile={tile.id}
    >
      {icon ? (
        <img className="tile-icon" src={icon} alt="" onError={() => setIconFailed(true)} />
      ) : (
        <div className="tile-mono">{tile.label.slice(0, 1).toUpperCase()}</div>
      )}
      <div className="tile-label">{tile.label}</div>
    </div>
  );
}
