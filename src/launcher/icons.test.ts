import { describe, expect, it } from 'vitest';
import { resolveIcon } from './icons';

describe('resolveIcon', () => {
  it('keeps URLs and makes absolute paths file URLs', () => {
    expect(resolveIcon('https://x/y.png', 'user')).toBe('https://x/y.png');
    expect(resolveIcon('/media/icons/a.png', 'user')).toBe('file:///media/icons/a.png');
    expect(resolveIcon(undefined, 'user')).toBeUndefined();
  });

  it('reads relative paths from the user config folder', () => {
    expect(resolveIcon('icons/netflix.png', 'user')).toBe('file:///home/root/.lg-custom-launcher/icons/netflix.png');
    expect(resolveIcon('./a.png', 'user')).toBe('file:///home/root/.lg-custom-launcher/a.png');
  });
});
