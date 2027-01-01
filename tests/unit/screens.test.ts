import { expect, test } from '@jest/globals';

import { buttonAt, shortcut, touchAt, touchButtons } from '../../src/game/screens.ts';
import { viewport } from '../../src/viewport.ts';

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

test.each([
  [320, 568],
  [390, 844],
  [844, 390],
  [1024, 768],
])('touch buttons fit and have independent hit areas at %i × %i', (width, height) => {
  const view = viewport(width, height);
  const buttons = touchButtons(view);

  expect(
    buttons.map(({ key }) => {
      return key;
    })
  ).toEqual(['TouchLeft', 'TouchRight', 'TouchDive', 'TouchJump']);

  for (const { key, x, y, size } of buttons) {
    expect((size * width) / view.width).toBeGreaterThanOrEqual(44);
    expect(x).toBeGreaterThan(0);
    expect(x + size).toBeLessThan(view.width);
    expect(y + size).toBeLessThan(view.height);
    expect(touchAt(x, y, view)).toBe(key);
    expect(touchAt(x + size - 1, y + size - 1, view)).toBe(key);
  }

  expect(touchAt(view.width / 2, view.height / 2, view)).toBe('');
});
