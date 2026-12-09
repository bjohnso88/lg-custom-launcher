/** Key codes sent by the LG remote (webOS). */
export const Keys = {
  LEFT: 37,
  UP: 38,
  RIGHT: 39,
  DOWN: 40,
  OK: 13,
  BACK: 461,
  RED: 403,
  GREEN: 404,
  YELLOW: 405,
  BLUE: 406,
} as const;

const DIGIT_0 = 48;
const DIGIT_9 = 57;

/**
 * The shortcut slot a number key selects: 1-9 give 0-8, and 0 gives the tenth.
 * null for any other key.
 */
export function keyToShortcutIndex(keyCode: number): number | null {
  if (keyCode < DIGIT_0 || keyCode > DIGIT_9) return null;
  const digit = keyCode - DIGIT_0;
  return digit === 0 ? 9 : digit - 1;
}

export type Direction = 'left' | 'up' | 'right' | 'down';

export function keyToDirection(keyCode: number): Direction | null {
  switch (keyCode) {
    case Keys.LEFT: return 'left';
    case Keys.UP: return 'up';
    case Keys.RIGHT: return 'right';
    case Keys.DOWN: return 'down';
    default: return null;
  }
}
