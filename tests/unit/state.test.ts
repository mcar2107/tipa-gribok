import { afterEach, beforeEach, expect, test } from '@jest/globals';

import { game, loadPreferences, save } from '../../src/game/state.ts';

const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
const entries = new Map<string, string>();

beforeEach(() => {
  entries.clear();
  Object.assign(game, { best: 0, score: 0, muted: false, musicOff: false });
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => {
        return entries.get(key) ?? null;
      },
      setItem: (key: string, value: string) => {
        entries.set(key, value);
      },
    },
  });
});

afterEach(() => {
  if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage);
  else Reflect.deleteProperty(globalThis, 'localStorage');
});

test('a lower score preserves the record while sound preferences can change', () => {
  game.score = 500;
  game.muted = true;
  save();
  game.score = 50;
  game.muted = false;
  game.musicOff = true;
  save();

  expect(entries.get('boom.best')).toBe('500');
  expect(entries.get('boom.mute')).toBe('false');
  expect(entries.get('boom.musicOff')).toBe('true');
});

test.each([
  { stored: '750', best: 750, muted: false, musicOff: true },
  { stored: 'broken', best: 0, muted: true, musicOff: false },
])(
  'loads independent audio flags and reads "$stored" as $best',
  ({ stored, best, muted, musicOff }) => {
    entries.set('boom.best', stored);
    entries.set('boom.mute', String(muted));
    entries.set('boom.musicOff', String(musicOff));
    loadPreferences();

    expect(game.best).toBe(best);
    expect(game.muted).toBe(muted);
    expect(game.musicOff).toBe(musicOff);
  }
);

test('the in-memory record still updates when storage is blocked', () => {
  Object.defineProperty(globalThis, 'localStorage', {
    get: () => {
      throw new Error('Storage denied');
    },
  });

  game.score = 750;
  save();
  loadPreferences();
  expect(game.best).toBe(750);
});
