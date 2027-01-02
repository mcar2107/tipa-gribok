import { abs, clamp, H, W } from '../constants.ts';
import { viewport } from '../viewport.ts';

import { rules } from './rules.ts';
import type { Mode } from './types.ts';

export type Command =
  'edit' | 'preview' | 'menu' | 'go' | 'pause' | 'music' | 'sound' | 'restart' | 'quit';
export type Device = 'keyboard' | 'touch' | 'gamepad';
export type Contact = {
  /**
   * Control assigned on press, even if the finger crosses the screen midpoint.
   */
  kind: 'stick' | 'swipe' | 'click';
  /**
   * Horizontal origin in CSS pixels relative to the playfield.
   */
  x: number;
  /**
   * Vertical origin in CSS pixels, updated at each turn of a swipe.
   */
  y: number;
  /**
   * Horizontal stick displacement in CSS pixels.
   */
  offset: number;
  /**
   * Virtual key held until the gesture changes or ends.
   */
  key: 'TouchLeft' | 'TouchRight' | 'TouchDive' | 'TouchJump' | '';
};

export const touchAt = (x: number, y: number, width: number): Contact => {
  return { kind: x < width / 2 ? 'stick' : 'swipe', x, y, offset: 0, key: '' };
};

export const slideContact = (contact: Contact, x: number, y: number): Contact => {
  const { deadZone, stickTravel, swipe } = rules.touch;
  const dx = x - contact.x;

  if (contact.kind === 'stick') {
    const offset = clamp(dx, -stickTravel, stickTravel);

    return {
      ...contact,
      offset,
      key: abs(dx) < deadZone ? '' : dx < 0 ? 'TouchLeft' : 'TouchRight',
    };
  }

  if (contact.kind === 'click') return contact;
  const dy = y - contact.y;

  // Follow the leading edge so reversing a long swipe can dive immediately.
  if ((contact.key === 'TouchJump' && dy < 0) || (contact.key === 'TouchDive' && dy > 0))
    return { ...contact, x, y };
  if (abs(dy) < swipe || abs(dy) <= abs(dx)) return contact;

  return { ...contact, x, y, key: dy < 0 ? 'TouchJump' : 'TouchDive' };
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
  editor: { keys: { Escape: 'menu', KeyP: 'preview' }, buttons: [] },
  title: {
    keys: { ...confirmKeys, KeyE: 'edit' },
    buttons: [
      music,
      ['sound', [472, 512, '(]'], [0, 38, '[)'], 'topRight'],
      ['go', [186, 326], [132, 174]],
      ['edit', [189, 323], [178, 208]],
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

  if (Object.prototype.hasOwnProperty.call(keys, code)) return keys[code];
  if (mode !== 'editor' && Object.prototype.hasOwnProperty.call(globalKeys, code))
    return globalKeys[code];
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
