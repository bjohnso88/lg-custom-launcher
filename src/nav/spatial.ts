import type { Direction } from '../platform/keys';

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

const center = (r: Rect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

/**
 * Picks the candidate closest to `from` in `dir`. Candidates must lie in that
 * direction (by center point); among them, distance along the axis counts
 * once and sideways offset counts double, so moving "right" prefers the tile
 * in the same row over a nearer one diagonally.
 */
export function findNext<T extends { rect: Rect }>(from: Rect, dir: Direction, candidates: T[]): T | null {
  const a = center(from);
  let best: T | null = null;
  let bestScore = Infinity;
  for (const c of candidates) {
    const b = center(c.rect);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    let main: number;
    let cross: number;
    switch (dir) {
      case 'right': main = dx; cross = dy; break;
      case 'left': main = -dx; cross = dy; break;
      case 'down': main = dy; cross = dx; break;
      case 'up': main = -dy; cross = dx; break;
    }
    if (main <= 1) continue;
    const score = main + 2 * Math.abs(cross);
    if (score < bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best;
}
