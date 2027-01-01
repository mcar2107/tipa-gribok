import type { Mode } from './types.ts';

export type Command = 'go' | 'pause' | 'music' | 'sound' | 'restart' | 'quit';
// Closed intervals by default. Adjacent buttons can exclude a shared edge.
type Span = [min: number, max: number, bounds?: '[]' | '[)' | '(]' | '()'];
type Region = [command: Command, x: Span, y: Span];
type Screen = {
  /**
   * Keyboard shortcuts specific to this screen.
   */
  keys: Partial<Record<string, Command>>;
  /**
   * Hit regions in canvas pixels, in order of priority.
   */
  buttons: Region[];
};

const music: Region = ['music', [442, 472, '[)'], [0, 38, '[)']];
const confirmKeys = { Space: 'go', Enter: 'go' } as const;
const primary: Region = ['go', [166, 346], [146, 189]];
const result = { keys: confirmKeys, buttons: [primary] };

const screens: Record<Mode, Screen> = {
  title: {
    keys: confirmKeys,
    buttons: [
      music,
      ['sound', [472, 512, '(]'], [0, 38, '[)']],
      ['go', [186, 326], [132, 174]],
    ],
  },
  play: {
    keys: {},
    buttons: [
      ['pause', [472, 512], [0, 39, '[)']],
      ['sound', [442, 472, '[)'], [0, 39, '[)']],
    ],
  },
  pause: {
    keys: { ...confirmKeys, KeyR: 'restart', KeyQ: 'quit' },
    buttons: [
      music,
      ['sound', [472, 512], [0, 38, '[)']],
      ['music', [205, 307], [135, 150, '[)']],
      primary,
      ['restart', [135, 256, '()'], [194, 220]],
      ['quit', [256, 377, '[)'], [194, 220]],
    ],
  },
  lost: result,
  win: result,
  clear: result,
};

const globalKeys: Partial<Record<string, Command>> = {
  KeyN: 'music',
  KeyM: 'sound',
  Escape: 'pause',
  KeyP: 'pause',
};

export const shortcut = (mode: Mode, code: string) => {
  const keys = screens[mode].keys;

  if (Object.prototype.hasOwnProperty.call(globalKeys, code)) return globalKeys[code];
  if (Object.prototype.hasOwnProperty.call(keys, code)) return keys[code];
};

const contains = ([min, max, bounds = '[]']: Span, value: number) => {
  return (
    (bounds[0] === '[' ? value >= min : value > min) &&
    (bounds[1] === ']' ? value <= max : value < max)
  );
};

export const buttonAt = (mode: Mode, x: number, y: number) => {
  for (const [command, horizontal, vertical] of screens[mode].buttons)
    if (contains(horizontal, x) && contains(vertical, y)) return command;

  return '';
};
