import { useCallback, useEffect, useState } from 'react';
import { loadConfig, USER_CONFIG_PATH, type LoadResult } from './config/loadConfig';
import { FocusProvider } from './nav/FocusProvider';
import { useFocusable } from './nav/useFocusable';
import { getDeviceInfo, isWebOS, lunaCall, type DeviceInfo } from './platform/luna';
import { applyTheme } from './theme/applyTheme';

/**
 * Phase 1 "hello world": proves the app installs and runs on the TV, that
 * D-pad / magic-remote focus works, that luna calls work, and that the config
 * loads and validates. The real launcher UI replaces this in Phase 2.
 */
export default function App() {
  const [device, setDevice] = useState<DeviceInfo | null>(null);
  const [cfg, setCfg] = useState<LoadResult | null>(null);
  const [status, setStatus] = useState('');

  const reload = useCallback(() => {
    setCfg(null);
    loadConfig()
      .then((r) => {
        if (r.ok) applyTheme(r.config.theme);
        setCfg(r);
      })
      .catch((e: Error) => setCfg({ ok: false, source: 'default', errors: [e.message] }));
  }, []);

  useEffect(() => {
    getDeviceInfo().then(setDevice, (e: Error) => setStatus(`Device info failed: ${e.message}`));
    reload();
  }, [reload]);

  const testLaunch = () => {
    setStatus('Launching Homebrew Channel…');
    lunaCall('luna://com.webos.applicationManager/launch', { id: 'org.webosbrew.hbchannel' }).then(
      () => setStatus('Launch OK'),
      (e: Error) => setStatus(`Launch failed: ${e.message}`),
    );
  };

  return (
    <FocusProvider initialId="reload">
      <div className="screen">
        <h1>Hello from lg-custom-launcher</h1>
        <div className="panel">
          <div>Running on: {isWebOS ? 'webOS' : 'desktop browser (mock luna)'}</div>
          <div className="dim">
            Model {device?.modelName ?? '…'} · firmware {device?.firmwareVersion ?? '…'} · SDK{' '}
            {device?.sdkVersion ?? '…'}
          </div>
          <div className="dim">{navigator.userAgent}</div>
        </div>
        <ConfigPanel result={cfg} />
        <div className="row">
          <Button id="reload" label="Reload config" onSelect={reload} />
          <Button id="launch" label="Test: open Homebrew" onSelect={testLaunch} />
        </div>
        {status && <div className="panel">{status}</div>}
      </div>
    </FocusProvider>
  );
}

function ConfigPanel({ result }: { result: LoadResult | null }) {
  if (!result) return <div className="panel dim">Loading config…</div>;
  if (!result.ok) {
    return (
      <div className="panel error">
        <strong>Config error</strong> ({result.source === 'user' ? USER_CONFIG_PATH : 'built-in default'})
        <ul>
          {result.errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div className="panel">
      Config OK from {result.source === 'user' ? USER_CONFIG_PATH : 'built-in default'}:{' '}
      {result.config.tiles.length} tiles, {result.config.widgets?.length ?? 0} widgets
      {result.notice && <div className="dim">{result.notice}</div>}
    </div>
  );
}

function Button({ id, label, onSelect }: { id: string; label: string; onSelect: () => void }) {
  const { ref, focused } = useFocusable<HTMLDivElement>(id, onSelect);
  return (
    <div ref={ref} className={`btn${focused ? ' focused' : ''}`}>
      {label}
    </div>
  );
}
