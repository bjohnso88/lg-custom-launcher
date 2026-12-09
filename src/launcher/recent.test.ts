import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearRecent, loadRecent, recordRecent } from './recent';

function makeStorage(): Storage {
  let store: Record<string, string> = {};
  return {
    get length() {
      return Object.keys(store).length;
    },
    clear: () => {
      store = {};
    },
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => {
      store[k] = String(v);
    },
    removeItem: (k) => {
      delete store[k];
    },
    key: (i) => Object.keys(store)[i] ?? null,
  };
}

describe('recent tiles', () => {
  beforeEach(() => {
    const ls = makeStorage();
    vi.stubGlobal('localStorage', ls);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('records most recent first, de-duping prior entries of the same tile', () => {
    recordRecent('a');
    recordRecent('b');
    recordRecent('a');
    expect(loadRecent().map((e) => e.id)).toEqual(['a', 'b']);
  });

  it('caps the stored history so it does not grow forever', () => {
    for (let i = 0; i < 100; i++) recordRecent(`t${i}`);
    expect(loadRecent().length).toBeLessThanOrEqual(30);
    expect(loadRecent()[0].id).toBe('t99');
  });

  it('returns an empty list when nothing is stored', () => {
    expect(loadRecent()).toEqual([]);
  });

  it('ignores garbage stored under its key', () => {
    localStorage.setItem('lg-custom-launcher:recent', 'not-json');
    expect(loadRecent()).toEqual([]);
  });

  it('clearRecent empties the stored list', () => {
    recordRecent('a');
    clearRecent();
    expect(loadRecent()).toEqual([]);
  });

  it('survives a localStorage write that throws (quota exceeded, etc.)', () => {
    const broken: Storage = {
      ...makeStorage(),
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    vi.stubGlobal('localStorage', broken);
    expect(() => recordRecent('a')).not.toThrow();
  });
});
