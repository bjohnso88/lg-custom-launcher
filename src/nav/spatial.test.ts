import { describe, expect, it } from 'vitest';
import { findNext, type Rect } from './spatial';

const box = (left: number, top: number): Rect => ({ left, top, width: 100, height: 100 });
// 3x2 grid, 20px gaps
const grid = [
  { id: 'a', rect: box(0, 0) }, { id: 'b', rect: box(120, 0) }, { id: 'c', rect: box(240, 0) },
  { id: 'd', rect: box(0, 120) }, { id: 'e', rect: box(120, 120) }, { id: 'f', rect: box(240, 120) },
];
const from = (id: string) => grid.find((g) => g.id === id)!.rect;
const others = (id: string) => grid.filter((g) => g.id !== id);

describe('findNext', () => {
  it('moves within a row and column', () => {
    expect(findNext(from('a'), 'right', others('a'))?.id).toBe('b');
    expect(findNext(from('b'), 'down', others('b'))?.id).toBe('e');
    expect(findNext(from('f'), 'left', others('f'))?.id).toBe('e');
    expect(findNext(from('d'), 'up', others('d'))?.id).toBe('a');
  });

  it('returns null at an edge', () => {
    expect(findNext(from('c'), 'right', others('c'))).toBeNull();
    expect(findNext(from('a'), 'up', others('a'))).toBeNull();
  });

  it('prefers the same row over a nearer diagonal', () => {
    const cands = [{ id: 'diag', rect: box(110, 90) }, { id: 'row', rect: box(200, 0) }];
    expect(findNext(box(0, 0), 'right', cands)?.id).toBe('row');
  });

  it('reaches a wide element below from either column', () => {
    const wide = { id: 'wide', rect: { left: 0, top: 240, width: 340, height: 100 } };
    expect(findNext(from('d'), 'down', [wide])?.id).toBe('wide');
    expect(findNext(from('f'), 'down', [wide])?.id).toBe('wide');
  });
});
