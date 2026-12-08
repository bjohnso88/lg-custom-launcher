import { useEffect, useState } from 'react';

export interface Polled<T> {
  data: T | null;
  error: string | null;
}

/**
 * Fetches JSON from `url` now and every `refreshMin` minutes. Keeps showing the
 * last good data if a refresh fails, so a network blip doesn't blank a widget.
 */
export function usePolledJson<T = unknown>(url: string | null, refreshMin: number): Polled<T> {
  const [state, setState] = useState<Polled<T>>({ data: null, error: null });

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    const load = () => {
      fetch(url)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json() as Promise<T>;
        })
        .then(
          (data) => !cancelled && setState({ data, error: null }),
          (e: Error) => !cancelled && setState((s) => ({ data: s.data, error: e.message || 'request failed' })),
        );
    };
    load();
    const timer = setInterval(load, Math.max(1, refreshMin) * 60_000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [url, refreshMin]);

  return state;
}
