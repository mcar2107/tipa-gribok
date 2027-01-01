import { fx } from '../audio.ts';
import { clamp, gold, max, min, pal, sin, W } from '../constants.ts';

import { burst, pop } from './effects.ts';
import { game, resetKeys, save } from './state.ts';
import type { Ledge } from './types.ts';

const strike = (row: Ledge, x: number) => {
  const { left: a, right: b, top: y } = row;
  const index = clamp(Math.floor((x - a) / 24), 0, (b - a) / 24 - 1);

  row.hit = index;
  row.bump = 0.16;

  if (index !== 1 || row.used) {
    fx('hit');

    return;
  }

  row.used = true;
  fx('bounce');
  game.prizes.push({ x: a + 36, y: y + 12, base: y, age: 0, kind: row.kind });
  burst(a + 36, y, gold, 8);
};

export const rewards = (dt: number) => {
  for (const row of game.ledges) row.bump = max(0, row.bump - dt);
  game.player.wings = max(0, game.player.wings - dt);

  for (const prize of game.prizes) {
    prize.age += dt;

    if (prize.age < 0.52)
      prize.y = prize.base + 12 - 35 * sin((min(1, prize.age / 0.42) * Math.PI) / 2);
    else {
      const dx = game.player.x - prize.x,
        dy = game.player.y - 11 - prize.y,
        d = Math.hypot(dx, dy);

      if (d < 13) {
        prize.got = true;
        fx('coin');
        burst(
          game.player.x,
          game.player.y - 14,
          prize.kind === 'shield' ? pal.a : gold,
          14
        );

        if (prize.kind === 'shield') {
          game.player.shield++;
          pop(game.player.x, game.player.y - 36, 'ЩИТ +1', '#98ffff');
        } else {
          game.player.wings = 15;
          pop(game.player.x, game.player.y - 36, 'СУПЕРПРЫЖОК', gold);
        }
      } else {
        const v = min(1, (440 * dt) / d);

        prize.x += dx * v;
        prize.y += dy * v;
      }
    }
  }

  game.prizes = game.prizes.filter((r) => {
    return !r.got;
  });
};

export const movePlayer = (dt: number) => {
  const prevY = game.player.y,
    prevX = game.player.x,
    hw = 9,
    h = 23;

  game.player.x = clamp(game.player.x + game.player.vx * dt, 10, game.worldWidth - 12);

  for (const { left: a, right: b, top: y } of game.ledges) {
    if (prevY <= y || prevY - h >= y + 24) continue;

    if (prevX + hw <= a && game.player.x + hw > a) {
      game.player.x = a - hw;
      game.player.vx = 0;
    }

    if (prevX - hw >= b && game.player.x - hw < b) {
      game.player.x = b + hw;
      game.player.vx = 0;
    }
  }

  game.player.vy = game.player.diving
    ? min(760, game.player.vy + 2900 * dt)
    : min(540, game.player.vy + 950 * dt);
  game.player.y += game.player.vy * dt;
  game.player.on = false;

  for (const row of game.ledges) {
    const { left: a, right: b, top: y } = row;

    if (game.player.x + hw <= a || game.player.x - hw >= b) continue;

    if (game.player.vy < 0 && prevY - h >= y + 24 && game.player.y - h <= y + 24) {
      game.player.y = y + 24 + h;
      game.player.vy = 0;
      game.player.auto = false;
      strike(row, game.player.x);
    } else if (game.player.vy >= 0 && prevY <= y && game.player.y >= y) {
      game.player.y = y;
      game.player.vy = 0;
      game.player.on = true;
      game.player.auto = false;
      game.combo = 0;
    }
  }

  for (const [a, b, y] of game.level.land) {
    if (
      game.player.x >= a - 6 &&
      game.player.x <= b + 6 &&
      prevY <= y &&
      game.player.y >= y &&
      game.player.vy >= 0
    ) {
      game.player.y = y;
      game.player.vy = 0;
      game.player.on = true;
      game.player.auto = false;
      game.combo = 0;
      if (game.player.x >= a + 10 && game.player.x < b - 10)
        game.checkpoint = [a + min(40, (b - a) / 3), y];
    }
  }
};

export const lose = (fell: boolean) => {
  game.player.diving = false;
  if (game.player.inv > 0 && !fell) return;
  game.shake = 0.2;
  game.combo = 0;
  burst(game.player.x, min(240, game.player.y) - 12, pal.r);

  if (!fell && game.player.shield) {
    game.player.shield--;
    game.player.inv = 1.4;
    pop(game.player.x, game.player.y - 35, 'ЩИТ', '#9bffff');
    fx('hit');

    return;
  }

  if (--game.lives === 0) {
    game.mode = 'lost';
    fx('fail');
    save();
    resetKeys();

    return;
  }

  fx('hurt');
  game.player.inv = 1.7;
  game.player.auto = false;

  if (fell) {
    game.player.ride = null;
    [game.player.x, game.player.y] = game.checkpoint;
    game.player.vx = game.player.vy = 0;
    game.player.on = true;
    game.player.stun = 0;
    game.camera = clamp(game.player.x - 155, 0, game.worldWidth - W);
  } else {
    game.player.stun = 0.2;
    game.player.vx = -game.player.face * 125;
    game.player.vy = -218;
    game.player.on = false;
    game.player.coyote = 0;
  }
};
