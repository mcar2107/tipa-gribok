import { clamp, marioHeight, min, white } from '../constants.ts';

import type { Action, Send, Transitions } from './events.ts';
import { emit } from './events.ts';
import { held } from './input.ts';
import { rules } from './rules.ts';
import { game } from './state.ts';
import type { Actor, Ground, Ledge } from './types.ts';

const { step, player, brick } = rules;

const bodyHeight = (p: Actor) => {
  return 'z' in p ? marioHeight * p.z : player.height;
};

const overGround = (x: number, [a, b]: Ground) => {
  return x >= a - 6 && x <= b + 6;
};

const overBlocks = (x: number, halfWidth: number, { left, right }: Ledge) => {
  return x + halfWidth > left && x - halfWidth < right;
};

export const onSolid = (x: number, y: number, halfWidth: number) => {
  return (
    game.level.land.some((ground) => {
      return ground[2] === y && overGround(x, ground);
    }) ||
    game.ledges.some((row) => {
      return row.top === y && overBlocks(x, halfWidth, row);
    })
  );
};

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

export const moveBody = (send: Send, p: Actor, prevY: number, vx: number) => {
  const prevX = p.x;
  const height = bodyHeight(p);
  const halfWidth = 'z' in p ? rules.enemy.halfWidth * p.z : player.halfWidth;

  p.x = clamp(p.x + vx * step + (p.ride?.dx ?? 0), 10, game.worldWidth - 12);

  for (const { left, right, top } of game.ledges) {
    if (prevY <= top || prevY - height >= top + brick.size) continue;
    if (prevX + halfWidth <= left && p.x + halfWidth > left)
      send('wall', p, left - halfWidth);
    if (prevX - halfWidth >= right && p.x - halfWidth < right)
      send('wall', p, right + halfWidth);
  }

  const fall = 'diving' in p && p.diving ? player.dive : player.fall;

  p.vy = min(fall.terminal, p.vy + fall.gravity * step);
  p.y += p.vy * step;
  p.on = false;
  p.ride = null;

  for (const row of game.ledges) {
    const { left, right, top } = row;

    if (!overBlocks(p.x, halfWidth, row)) continue;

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

      send('brick', p, row, index);
    } else if (p.vy >= 0 && prevY <= top && p.y >= top) send('land', p, top);
  }

  for (const ground of game.level.land) {
    const y = ground[2];

    if (overGround(p.x, ground) && prevY <= y && p.y >= y && p.vy >= 0)
      send('land', p, y, ground);
  }
};

const land: Action<'land'> = (_, p, y, ground) => {
  p.y = y;
  p.vy = 0;
  p.on = true;
  if ('v' in p) return;
  p.auto = false;
  game.combo = 0;
  if (!ground) return;
  const [a, b] = ground;

  if (p.x >= a + 10 && p.x < b - 10) game.checkpoint = [a + min(40, (b - a) / 3), y];
};

const strike: Action<'brick'> = (send, p, row, index) => {
  p.y = row.top + brick.size + bodyHeight(p);
  p.vy = 0;
  if ('auto' in p) p.auto = false;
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
        (send, p, x) => {
          p.x = x;
          if ('v' in p) send('turn', p);
          else p.vx = 0;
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
