// Tracks recently launched tiles in localStorage so the "Recent" row can
// surface what the user actually uses. The launcher stays mounted when the TV
// switches to another app, so visibilitychange + focus events refresh it.

const KEY = 'lg-custom-launcher:recent';
const MAX_STORED = 30;

export interface RecentEntry {
  id: string;
  at: number;
}

export function loadRecent(): RecentEntry[] {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((e) => e && typeof e.id === 'string') : [];
  } catch {
    return [];
  }
}

export function recordRecent(id: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const list = loadRecent().filter((e) => e.id !== id);
    list.unshift({ id, at: Date.now() });
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX_STORED)));
  } catch {
    // localStorage can throw in private mode or when quota is exceeded; recent
    // is a nicety, not worth propagating.
  }
}

export function clearRecent(): void {
  try {
    localStorage?.removeItem(KEY);
  } catch {
    // intentional no-op
  }
}
