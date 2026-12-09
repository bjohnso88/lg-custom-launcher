import { useCallback, useEffect, useRef, useState } from 'react';
import { runTileAction } from './actions';
import { loadConfig, type LoadResult } from './config/loadConfig';
import type { Tile } from './config/types';
import { Launcher } from './launcher/Launcher';
import { recordRecent } from './launcher/recent';
import { startupFocusId } from './launcher/sections';
import { FocusProvider } from './nav/FocusProvider';
import { useFocusable } from './nav/useFocusable';
import { Keys } from './platform/keys';
import { getDeviceInfo, isWebOS, type DeviceInfo } from './platform/luna';
import { applyTheme } from './theme/applyTheme';

declare const __APP_VERSION__: string;

/** Keys that also work in a desktop browser, where there are no color buttons. */
const DESKTOP_RELOAD = 82; // R
const DESKTOP_INFO = 73; // I

export default function App() {
  const [cfg, setCfg] = useState<LoadResult | null>(null);
  const [loadCount, setLoadCount] = useState(0);
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>();

  const say = useCallback((text: string, error = false) => {
    clearTimeout(toastTimer.current);
    setToast({ text, error });
    toastTimer.current = setTimeout(() => setToast(null), error ? 8000 : 3000);
  }, []);

  const reload = useCallback(() => {
    loadConfig()
      .then((r) => {
        if (r.ok) applyTheme(r.config.theme);
        setCfg(r);
        setLoadCount((n) => n + 1);
      })
      .catch((e: Error) => setCfg({ ok: false, source: 'default', where: 'config', errors: [e.message] }));
  }, []);

  useEffect(reload, [reload]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.keyCode === Keys.RED || (!isWebOS && e.keyCode === DESKTOP_RELOAD)) {
        reload();
        say('Config reloaded');
      } else if (e.keyCode === Keys.BLUE || (!isWebOS && e.keyCode === DESKTOP_INFO)) {
        setShowInfo((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [reload, say]);

  const onSelectTile = useCallback(
    (tile: Tile, browserAppId?: string) => {
      say(`Opening ${tile.label}…`);
      recordRecent(tile.id);
      runTileAction(tile, browserAppId).then(
        () => !isWebOS && say(`Opened ${tile.label} (desktop mock)`),
        (e: Error) => say(`Couldn't open ${tile.label}: ${e.message}`, true),
      );
    },
    [say],
  );

  if (!cfg) return <div className="screen" />;

  const startId = cfg.ok ? startupFocusId(cfg.config) : 'reload';

  return (
    // Re-mount on every reload so focus goes back to the startup tile.
    <FocusProvider key={loadCount} initialId={startId}>
      <div className="screen">
        {cfg.ok ? (
          <Launcher config={cfg.config} source={cfg.source} onSelectTile={onSelectTile} />
        ) : (
          <ConfigErrors result={cfg} onReload={reload} />
        )}
        <div className="footer">
          {cfg.ok && cfg.notice && <span className="dim">{cfg.notice}</span>}
          <span className="hint">
            <i className="key red" /> Reload config
          </span>
          <span className="hint">
            <i className="key blue" /> Info
          </span>
        </div>
        {toast && <div className={`toast${toast.error ? ' error' : ''}`}>{toast.text}</div>}
        {showInfo && <InfoPanel result={cfg} />}
      </div>
    </FocusProvider>
  );
}

function ConfigErrors({ result, onReload }: { result: Extract<LoadResult, { ok: false }>; onReload: () => void }) {
  const { ref, focused } = useFocusable<HTMLDivElement>('reload', onReload);
  return (
    <div className="config-errors">
      <h1>Your config has a problem</h1>
      <div className="panel error">
        <div className="dim">{result.where}</div>
        <ul>
          {result.errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      </div>
      <div>
        <div ref={ref} className={`btn${focused ? ' focused' : ''}`}>
          Fix it, then press OK to reload
        </div>
      </div>
    </div>
  );
}

function InfoPanel({ result }: { result: LoadResult }) {
  const [device, setDevice] = useState<DeviceInfo | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    getDeviceInfo().then(setDevice, (e: Error) => setErr(e.message));
  }, []);
  return (
    <div className="info-panel panel">
      <h2>lg-custom-launcher {__APP_VERSION__}</h2>
      <div>
        TV: {device?.modelName ?? (err ? `unknown (${err})` : '…')} · firmware {device?.firmwareVersion ?? '…'}
      </div>
      <div>Running on: {isWebOS ? 'webOS' : 'desktop browser (luna calls are mocked)'}</div>
      <div>
        Config: {result.where}
        {result.ok ? ` (${result.config.tiles.length} tiles, ${result.config.widgets?.length ?? 0} widgets)` : ' (has errors)'}
      </div>
      <div className="dim">Press the blue button again to close.</div>
    </div>
  );
}
