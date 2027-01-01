import { expect, test } from '@jest/globals';

import { rules } from '../../src/game/rules.ts';
import { buttonAt, shortcut, slideContact, touchAt } from '../../src/game/screens.ts';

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

test.each([320, 390, 844, 1024])(
  'touch zones split at the midpoint of a %i px screen',
  (width) => {
    expect(touchAt(width / 2 - 1, 180, width).kind).toBe('stick');
    expect(touchAt(width / 2, 180, width).kind).toBe('swipe');
  }
);

test('the stick stays anchored and clamps its knob when dragged across the screen', () => {
  const start = touchAt(112, 70, 320);
  const right = slideContact(start, 300, 10);

  expect(right).toEqual({ ...start, key: 'TouchRight', offset: rules.touch.stickTravel });
  expect(slideContact(right, 112, 250)).toEqual(start);
  expect(slideContact(start, 112 - rules.touch.deadZone, 70).key).toBe('TouchLeft');
});

test('swipes ignore drift and mostly horizontal motion, then track vertical reversals', () => {
  const start = touchAt(250, 320, 320);

  expect(slideContact(start, 250, 320 - rules.touch.swipe + 1)).toEqual(start);
  expect(slideContact(start, 20, 280)).toEqual(start);
  const jump = slideContact(start, 248, 320 - rules.touch.swipe);
  const peak = slideContact(jump, 245, 150);

  expect(peak.key).toBe('TouchJump');
  expect(slideContact(peak, 245, 150 + rules.touch.swipe).key).toBe('TouchDive');
});
