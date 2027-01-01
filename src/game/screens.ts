import { H, min, round, W } from '../constants.ts';
import { viewport } from '../viewport.ts';

import type { Mode } from './types.ts';

export type Command = 'go' | 'pause' | 'music' | 'sound' | 'restart' | 'quit';
export type Device = 'keyboard' | 'touch' | 'gamepad';
export type TouchKey = 'TouchLeft' | 'TouchRight' | 'TouchDive' | 'TouchJump';

// Both the drawing and hit testing use canvas pixels. Split gaps between neighbours.
export const touchButtons = ({ width, height }: ReturnType<typeof viewport>) => {
  const size = min(58, round(height * 0.16), round(width * 0.17));
  const edge = round(size * 0.35);
  const y = height - size - round(size * (height > width ? 0.75 : 0.24));
  const row: [TouchKey, number][] = [
    ['TouchLeft', edge],
    ['TouchRight', edge + size + 6],
    ['TouchDive', width - edge - 2 * size - 6],
    ['TouchJump', width - edge - size],
  ];

  return row.map(([key, x]) => {
    return { key, x, y, size };
  });
};

export const touchAt = (x: number, y: number, view: ReturnType<typeof viewport>) => {
  for (const button of touchButtons(view)) {
    if (
      x >= button.x - 3 &&
      x < button.x + button.size + 3 &&
      y >= button.y - 6 &&
      y < button.y + button.size + 6
    )
      return button.key;
  }

  return '';
};

// Closed intervals by default. Adjacent buttons can exclude a shared edge.
type Span = [min: number, max: number, bounds?: '[]' | '[)' | '(]' | '()'];
type Region = [command: Command, x: Span, y: Span, anchor?: 'topRight'];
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

const music: Region = ['music', [442, 472, '[)'], [0, 38, '[)'], 'topRight'];
const confirmKeys = { Space: 'go', Enter: 'go', PadJump: 'go', PadPause: 'go' } as const;
const primary: Region = ['go', [166, 346], [146, 189]];
const result = { keys: confirmKeys, buttons: [primary] };

const screens: Record<Mode, Screen> = {
  title: {
    keys: confirmKeys,
    buttons: [
      music,
      ['sound', [472, 512, '(]'], [0, 38, '[)'], 'topRight'],
      ['go', [186, 326], [132, 174]],
    ],
  },
  play: {
    keys: { PadPause: 'pause' },
    buttons: [
      ['pause', [472, 512], [0, 39, '[)'], 'topRight'],
      ['sound', [442, 472, '[)'], [0, 39, '[)'], 'topRight'],
    ],
  },
  pause: {
    keys: {
      ...confirmKeys,
      KeyR: 'restart',
      KeyQ: 'quit',
      PadRestart: 'restart',
      PadQuit: 'quit',
    },
    buttons: [
      music,
      ['sound', [472, 512], [0, 38, '[)'], 'topRight'],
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
  PadMusic: 'music',
  PadSound: 'sound',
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

export const buttonAt = (mode: Mode, x: number, y: number, view = viewport(W, H)) => {
  for (const [command, horizontal, vertical, anchor] of screens[mode].buttons) {
    const dx = anchor === 'topRight' ? view.width - W : view.dx;
    const dy = anchor === 'topRight' ? 0 : view.dy;

    if (contains(horizontal, x - dx) && contains(vertical, y - dy)) return command;
  }

  return '';
};
