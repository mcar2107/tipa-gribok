import { expect, test } from '@jest/globals';

import { padKeys } from '../../src/gamepad.ts';

const sample = (pressed: number[], axes = [0, 0]) => {
  const buttons = Array.from({ length: 16 }, (_, index) => {
    return { pressed: pressed.includes(index), touched: false, value: 0 };
  });

  return [...padKeys({ buttons, axes })];
};

test('stick drift is ignored and D-pad and stick directions share one key', () => {
  expect(sample([], [0.2, -0.1])).toEqual([]);
  expect(sample([], [-1, 0])).toEqual(['PadLeft']);
  expect(sample([14])).toEqual(['PadLeft']);
  expect(sample([15], [1, 0])).toEqual(['PadRight']);
  expect(sample([13])).toEqual(['PadDive']);
  expect(sample([], [0, 1])).toEqual(['PadDive']);
});

test('standard buttons map to game commands in priority order', () => {
  expect(sample([0, 1, 2, 3, 4, 5, 9])).toEqual([
    'PadPause',
    'PadJump',
    'PadDive',
    'PadRestart',
    'PadQuit',
    'PadSound',
    'PadMusic',
  ]);
});
