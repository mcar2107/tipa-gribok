import { abs, gold, max, min, pal, sin } from '../constants.ts';

import type { Action, Send, Transitions } from './events.ts';
import { emit } from './events.ts';
import { rules } from './rules.ts';
import { game } from './state.ts';
import type { Collectible } from './types.ts';

const { brick, bonuses, coin, jewel, step } = rules;

const checkPickups = (send: Send, kind: 'jewel' | 'coin', items: Collectible[]) => {
  const { radiusX, radiusY } = rules[kind];
  const p = game.player;

  for (const item of items) {
    if (
      !item.got &&
      abs(p.x - item.x) < radiusX &&
      abs(p.y - rules.player.pickupOffset - item.y) < radiusY
    )
      send(kind, item);
  }
};

export const checkJewels = (send: Send) => {
  checkPickups(send, 'jewel', game.jewels);
};

export const checkCoins = (send: Send) => {
  checkPickups(send, 'coin', game.tokens);
};

export const movePrizes = (send: Send) => {
  for (const row of game.ledges) row.bump = max(0, row.bump - step);
  game.player.wings = max(0, game.player.wings - step);

  for (const prize of game.prizes) {
    prize.age += step;

    if (prize.age < brick.delay) {
      prize.y =
        prize.base +
        brick.size / 2 -
        brick.rise * sin((min(1, prize.age / brick.riseTime) * Math.PI) / 2);
      continue;
    }

    const dx = game.player.x - prize.x,
      dy = game.player.y - 11 - prize.y,
      d = Math.hypot(dx, dy);

    if (d < brick.radius) send('prize', prize);
    else {
      const v = min(1, (brick.speed * step) / d);

      prize.x += dx * v;
      prize.y += dy * v;
    }
  }

  game.prizes = game.prizes.filter((r) => {
    return !r.got;
  });
};

const reveal: Action<'reveal'> = (send, row, index) => {
  const x = row.left + (index + 0.5) * brick.size;

  row.used = true;
  game.prizes.push({
    x,
    y: row.top + brick.size / 2,
    base: row.top,
    age: 0,
    kind: row.kind,
  });
  send('burst', x, row.top, gold, 8);
};

const collected = (item: Collectible) => {
  return !!item.got;
};

const takePrize: Action<'prize'> = (send, prize) => {
  const { x, y } = game.player;
  const bonus = bonuses[prize.kind];

  prize.got = true;
  send('burst', x, y - 14, bonus.burst, 14);
  send(prize.kind);
  send('pop', x, y - 36, bonus.label, bonus.color);
};

const takeCoin: Action<'coin'> = (send, item) => {
  item.got = true;
  game.coins++;
  game.score += coin.points;
  send('burst', item.x, item.y, gold, 6);
};

const takeJewel: Action<'jewel'> = (send, item) => {
  item.got = true;
  game.found++;
  game.score += jewel.points;
  send('burst', item.x, item.y, '#41ffff', 17);
};

const jewelMessage = (text: string, color: string): Action<'jewel'> => {
  return (send, item) => {
    send('pop', item.x, max(60, item.y - 10), text, color);
  };
};

const restoreLife = (send: Send) => {
  game.lives++;
  send('pop', game.player.x, game.player.y - 32, '+1', pal.s);
};

const overflow = (send: Send) => {
  game.score += coin.overflowPoints;
  send('pop', game.player.x, game.player.y - 32, '+' + coin.overflowPoints, gold);
};

const grantShield = () => {
  game.player.shield += bonuses.shield.hits;
};

const grantWings = () => {
  game.player.wings = bonuses.wings.duration;
};

export const rewards = {
  reveal: [
    {
      when: (row, index) => {
        return index === brick.bonusIndex && !row.used;
      },
      actions: [emit('fx', 'bounce'), reveal],
    },
    { actions: [emit('fx', 'hit')] },
  ],
  prize: [{ when: collected, actions: [] }, { actions: [emit('fx', 'coin'), takePrize] }],
  shield: [{ actions: [grantShield] }],
  wings: [{ actions: [grantWings] }],
  coin: [
    { when: collected, actions: [] },
    { actions: [emit('fx', 'coin'), takeCoin, emit('milestone')] },
  ],
  milestone: [
    {
      when: () => {
        return game.coins % coin.every !== 0;
      },
      actions: [],
    },
    {
      when: () => {
        return game.lives < rules.lives;
      },
      actions: [restoreLife],
    },
    { actions: [overflow] },
  ],
  jewel: [
    { when: collected, actions: [] },
    {
      when: () => {
        return game.found + 1 === game.jewels.length;
      },
      actions: [
        emit('fx', 'clear'),
        takeJewel,
        emit('shield'),
        jewelMessage(bonuses.shield.label, gold),
      ],
    },
    {
      actions: [
        emit('fx', 'clear'),
        takeJewel,
        jewelMessage('+' + jewel.points, '#83ffff'),
      ],
    },
  ],
} satisfies Partial<Transitions>;
