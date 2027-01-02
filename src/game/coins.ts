import { round } from '../constants.ts';

import { rules } from './rules.ts';
import type { CoinPath } from './types.ts';

export const spawnCoins = ([x, y, count, kind, gapAfter]: CoinPath) => {
  const { coin, player, spring, step } = rules;

  if (kind === 'run') {
    return Array.from({ length: count }, (_, i) => {
      return { x: x + i * rules.brick.size, y: y - coin.rowHeight };
    });
  }

  const pad = kind === 'spring';
  const startX = pad ? x - spring.halfWidth : x;
  const startY = (pad ? y - spring.height : y) - player.pickupOffset;
  const { gravity } = player.fall;
  // The simulation applies gravity before moving, shifting the apex half a step earlier.
  const apex = -(pad ? spring.launch : player.jump) / gravity - step / 2;
  const halfRange = player.speed * apex;
  const gap = gapAfter ? 2 : 0;
  const intervals = count - 1 + gap;
  const spacing = Math.min(
    coin.spacing,
    (2 * (halfRange - coin.jumpInset)) / Math.max(1, intervals)
  );

  return Array.from({ length: count }, (_, i) => {
    const slot = gapAfter && i >= gapAfter ? i + gap : i;
    const dx = (slot - intervals / 2) * spacing;
    const timeFromApex = dx / player.speed;

    return {
      x: round(startX + halfRange + dx),
      y: round(startY + (gravity / 2) * (timeFromApex ** 2 - apex ** 2)),
    };
  });
};
