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
