import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Keys, keyToDirection } from '../platform/keys';
import { findNext } from './spatial';

interface FocusApi {
  focusedId: string | null;
  register(id: string, el: HTMLElement, onSelect?: () => void): () => void;
  focus(id: string): void;
}

const FocusContext = createContext<FocusApi | null>(null);

interface Entry {
  el: HTMLElement;
  onSelect?: () => void;
}

/**
 * Owns D-pad focus for the whole app. Elements register via useFocusable;
 * arrow keys move to the nearest element in that direction, OK selects, and
 * the magic-remote pointer focuses whatever it hovers.
 */
export function FocusProvider({ children, initialId }: { children: ReactNode; initialId?: string }) {
  const entries = useRef(new Map<string, Entry>());
  const [focusedId, setFocusedId] = useState<string | null>(initialId ?? null);
  const focusedRef = useRef(focusedId);
  focusedRef.current = focusedId;

  const focus = useCallback((id: string) => {
    if (entries.current.has(id)) setFocusedId(id);
  }, []);

  const register = useCallback((id: string, el: HTMLElement, onSelect?: () => void) => {
    entries.current.set(id, { el, onSelect });
    const onHover = () => setFocusedId(id);
    const onClick = () => entries.current.get(id)?.onSelect?.();
    el.addEventListener('mouseenter', onHover);
    el.addEventListener('click', onClick);
    setFocusedId((cur) => cur ?? id);
    return () => {
      el.removeEventListener('mouseenter', onHover);
      el.removeEventListener('click', onClick);
      entries.current.delete(id);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const cur = focusedRef.current ? entries.current.get(focusedRef.current) : undefined;
      if (e.keyCode === Keys.OK) {
        cur?.onSelect?.();
        e.preventDefault();
        return;
      }
      if (e.keyCode === Keys.BACK) {
        // We are the home screen: Back has nowhere to go, so swallow it.
        e.preventDefault();
        return;
      }
      const dir = keyToDirection(e.keyCode);
      if (!dir) return;
      e.preventDefault();
      if (!cur) return;
      const candidates = [...entries.current.entries()]
        .filter(([id]) => id !== focusedRef.current)
        .map(([id, en]) => ({ id, rect: en.el.getBoundingClientRect() }));
      const next = findNext(cur.el.getBoundingClientRect(), dir, candidates);
      if (next) setFocusedId(next.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Children register before this runs. If the requested start element doesn't
  // exist (say, a startup tile id that isn't in the config), focus the first one.
  useEffect(() => {
    const cur = focusedRef.current;
    if (!cur || !entries.current.has(cur)) {
      const first = entries.current.keys().next();
      if (!first.done) setFocusedId(first.value);
    }
  }, []);

  useEffect(() => {
    if (focusedId) entries.current.get(focusedId)?.el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, [focusedId]);

  return <FocusContext.Provider value={{ focusedId, register, focus }}>{children}</FocusContext.Provider>;
}

export function useFocusContext(): FocusApi {
  const ctx = useContext(FocusContext);
  if (!ctx) throw new Error('useFocusable must be used inside <FocusProvider>');
  return ctx;
}
