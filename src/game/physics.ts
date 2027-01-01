import { clamp, min, white } from '../constants.ts';

import type { Action, Send, Transitions } from './events.ts';
import { emit } from './events.ts';
import { held } from './input.ts';
import { rules } from './rules.ts';
import { game } from './state.ts';

const { step, player, brick } = rules;
const { halfWidth, height } = player;

export const steer: Action<'tick'> = (send) => {
  const p = game.player;
  const move = Number(held('right')) - Number(held('left'));

  if (!p.stun) {
    const acc = (move ? player.acceleration : player.braking) * step;

    p.vx += clamp(move * player.speed - p.vx, -acc, acc);
    if (move) p.face = move;
  }

  p.coyote = p.on ? player.coyote : p.coyote - step;
  send('jump');
  game.jumpBuffer -= step;
  send('release');
};

const jump = () => {
  const p = game.player;

  p.vy = p.wings ? player.wingJump : player.jump;
  p.on = p.auto = false;
  p.coyote = game.jumpBuffer = 0;
};

export const movePlayer: Action<'move'> = (send, prevY) => {
  const p = game.player;
  const prevX = p.x;

  p.x = clamp(p.x + p.vx * step, 10, game.worldWidth - 12);

  for (const { left, right, top } of game.ledges) {
    if (prevY <= top || prevY - height >= top + brick.size) continue;
    if (prevX + halfWidth <= left && p.x + halfWidth > left)
      send('wall', left - halfWidth);
    if (prevX - halfWidth >= right && p.x - halfWidth < right)
      send('wall', right + halfWidth);
  }

  const fall = p.diving ? player.dive : player.fall;

  p.vy = min(fall.terminal, p.vy + fall.gravity * step);
  p.y += p.vy * step;
  p.on = false;
  p.ride = null;

  for (const row of game.ledges) {
    const { left, right, top } = row;

    if (p.x + halfWidth <= left || p.x - halfWidth >= right) continue;

    if (
      p.vy < 0 &&
      prevY - height >= top + brick.size &&
      p.y - height <= top + brick.size
    ) {
      const index = clamp(
        Math.floor((p.x - left) / brick.size),
        0,
        (right - left) / brick.size - 1
      );

      send('brick', row, index);
    } else if (p.vy >= 0 && prevY <= top && p.y >= top) send('land', top);
  }

  for (const ground of game.level.land) {
    const [a, b, y] = ground;

    if (p.x >= a - 6 && p.x <= b + 6 && prevY <= y && p.y >= y && p.vy >= 0)
      send('land', y, ground);
  }
};

const land: Action<'land'> = (_, y, ground) => {
  const p = game.player;

  p.y = y;
  p.vy = 0;
  p.on = true;
  p.auto = false;
  game.combo = 0;
  if (!ground) return;
  const [a, b] = ground;

  if (p.x >= a + 10 && p.x < b - 10) game.checkpoint = [a + min(40, (b - a) / 3), y];
};

const strike: Action<'brick'> = (send, row, index) => {
  game.player.y = row.top + brick.size + height;
  game.player.vy = 0;
  game.player.auto = false;
  row.hit = index;
  row.bump = brick.bump;
  send('reveal', row, index);
};

const stopDive = () => {
  game.player.diving = false;
};

const dust = (count: number) => {
  return (send: Send) => {
    send('burst', game.player.x, game.player.y, white, count);
  };
};

export const physics = {
  jump: [
    {
      when: () => {
        return game.jumpBuffer > 0 && game.player.coyote > 0 && !game.player.stun;
      },
      actions: [jump, emit('fx', 'jump'), dust(4)],
    },
  ],
  release: [
    {
      when: () => {
        return game.player.vy < player.shortJump && !game.player.auto && !held('jump');
      },
      actions: [
        () => {
          game.player.vy = player.shortJump;
        },
      ],
    },
  ],
  wall: [
    {
      actions: [
        (_, x) => {
          game.player.x = x;
          game.player.vx = 0;
        },
      ],
    },
  ],
  brick: [{ actions: [strike] }],
  land: [{ actions: [land] }],
  endDive: [
    {
      when: () => {
        return game.player.diving && game.player.on;
      },
      actions: [stopDive, dust(6)],
    },
    {
      when: () => {
        return game.player.diving && game.player.vy < 0;
      },
      actions: [stopDive],
    },
  ],
} satisfies Partial<Transitions>;
