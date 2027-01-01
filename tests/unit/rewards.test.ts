import { expect, jest, test } from '@jest/globals';

import { checkCoins, checkJewels } from '../../src/game/rewards.ts';
import { rules } from '../../src/game/rules.ts';
import { game } from '../../src/game/state.ts';

test('only untouched coins strictly inside both pickup radii emit an event', () => {
  const send = jest.fn();
  const { radiusX, radiusY } = rules.coin;
  const x = game.player.x;
  const y = game.player.y - 11;
  const inside = { x: x - radiusX + 1, y: y + radiusY - 1 };

  game.tokens = [
    { x, y, got: true },
    { x: x + radiusX, y },
    { x, y: y - radiusY },
    inside,
  ];
  checkCoins(send);

  expect(send).toHaveBeenCalledTimes(1);
  expect(send).toHaveBeenCalledWith('coin', inside);
});

test('a jewel outside coin reach can still be collected', () => {
  const send = jest.fn();
  const jewel = {
    x: game.player.x + rules.jewel.radiusX - 1,
    y: game.player.y - 11 + rules.jewel.radiusY - 1,
  };

  game.tokens = [jewel];
  game.jewels = [jewel];
  checkCoins(send);
  checkJewels(send);

  expect(send).toHaveBeenCalledTimes(1);
  expect(send).toHaveBeenCalledWith('jewel', jewel);
});
