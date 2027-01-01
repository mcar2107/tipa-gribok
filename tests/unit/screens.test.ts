import { expect, test } from '@jest/globals';

import { buttonAt, shortcut } from '../../src/game/screens.ts';

test('the shared edge of the sound and pause buttons belongs to pause', () => {
  expect(buttonAt('play', 471, 20)).toBe('sound');
  expect(buttonAt('play', 472, 20)).toBe('pause');
  expect(buttonAt('play', 472, 39)).toBe('');
});

test('music takes priority over resume where their hit regions overlap', () => {
  expect(buttonAt('pause', 256, 149)).toBe('music');
  expect(buttonAt('pause', 256, 150)).toBe('go');
});

test('restart and quit have distinct boundaries on the pause screen', () => {
  expect(buttonAt('pause', 135, 202)).toBe('');
  expect(buttonAt('pause', 255, 202)).toBe('restart');
  expect(buttonAt('pause', 256, 202)).toBe('quit');
  expect(buttonAt('pause', 377, 202)).toBe('');
});

test('Space confirms menu actions but stays available for jumping during play', () => {
  expect(shortcut('title', 'Space')).toBe('go');
  expect(shortcut('pause', 'Space')).toBe('go');
  expect(shortcut('play', 'Space')).toBeUndefined();
});

test('only declared shortcuts are recognized', () => {
  expect(shortcut('play', 'KeyR')).toBeUndefined();
  expect(shortcut('pause', 'KeyR')).toBe('restart');
  expect(shortcut('play', 'KeyM')).toBe('sound');
  expect(shortcut('title', 'constructor')).toBeUndefined();
});
