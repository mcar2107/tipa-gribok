import { fx } from '../audio.ts';
import {
  abs,
  clamp,
  gold,
  H,
  marioHeight,
  max,
  min,
  pal,
  W,
  white,
} from '../constants.ts';

import { burst, pop } from './effects.ts';
import { jumpKeys } from './input.ts';
import { bossAttack, moveRafts, obstacles } from './obstacles.ts';
import { lose, movePlayer, rewards } from './physics.ts';
import { game, resetKeys, save } from './state.ts';

export const update = (dt: number) => {
  if (game.mode !== 'play') return;

  if (game.freeze > 0) {
    game.freeze -= dt;

    return;
  }

  game.time += dt;
  moveRafts(dt);
  rewards(dt);
  game.shake = max(0, game.shake - dt);
  game.player.inv = max(0, game.player.inv - dt);
  game.player.stun = max(0, game.player.stun - dt);
  const move =
    Number(game.keys.has('ArrowRight') || game.keys.has('KeyD')) -
    Number(game.keys.has('ArrowLeft') || game.keys.has('KeyA'));

  if (!game.player.stun) {
    const acc = (move ? 1300 : 1650) * dt;

    game.player.vx += clamp(move * 201 - game.player.vx, -acc, acc);
    if (move) game.player.face = move;
  }

  if (game.player.on) game.player.coyote = 0.1;
  else game.player.coyote -= dt;

  if (game.jumpBuffer > 0 && game.player.coyote > 0 && !game.player.stun) {
    game.player.vy = game.player.wings ? -498 : -414;
    game.player.on = false;
    game.player.coyote = game.jumpBuffer = 0;
    game.player.auto = false;
    fx('jump');
    burst(game.player.x, game.player.y, white, 4);
  }

  game.jumpBuffer -= dt;
  if (
    game.player.vy < -311 &&
    !game.player.auto &&
    !jumpKeys.some((k) => {
      return game.keys.has(k);
    })
  )
    game.player.vy = -311;
  const prevY = game.player.y;

  movePlayer(dt);
  obstacles(prevY);

  if (game.player.diving && (game.player.on || game.player.vy < 0)) {
    game.player.diving = false;
    if (game.player.on) burst(game.player.x, game.player.y, white, 6);
  }

  bossAttack(dt);
  if (game.mode !== 'play') return;

  if (game.player.y > H + 30) {
    lose(true);

    return;
  }

  for (const b of game.enemies) {
    if (!b.hp) continue;
    b.hit = max(0, b.hit - dt);
    if (b.hit > 0.24) continue;
    b.x += b.v * dt;

    if (b.x <= b.a || b.x >= b.b) {
      b.x = clamp(b.x, b.a, b.b);
      b.v *= -1;
    }

    const top = b.y - marioHeight * b.z;

    if (
      abs(game.player.x - b.x) > 8 + 7 * b.z ||
      game.player.y < top ||
      game.player.y - 19 >= b.y
    )
      continue;

    if (game.player.vy >= 0 && prevY <= top + 9 && !b.hit) {
      b.hp--;
      b.hit = 0.4;
      game.combo++;
      game.score += b.hp ? 100 : 200 * min(game.combo, 5);
      game.player.y = top;
      game.player.diving = false;
      game.player.vy = -365;
      game.player.on = false;
      game.player.coyote = 0;
      game.player.auto = true;
      burst(b.x, top, gold, 18);
      game.shake = 0.12;
      game.freeze = 0.052;
      fx('bounce');
      pop(
        b.x,
        top - 15,
        b.hp
          ? '+100'
          : game.combo > 1
            ? '×' + min(game.combo, 5) + '  +' + 200 * min(game.combo, 5)
            : '+200',
        gold
      );

      if (b.hp) {
        b.v = (b.x < game.player.x ? -1 : 1) * (b.s + (3 - b.hp) * 22);
      }
    } else if (!game.player.inv && !b.hit) {
      game.player.face = game.player.x < b.x ? 1 : -1;
      lose(false);
      if (game.mode !== 'play') return;
    }
  }

  for (const c of game.tokens) {
    if (!c.got && abs(game.player.x - c.x) < 14 && abs(game.player.y - 11 - c.y) < 18) {
      c.got = true;
      game.coins++;
      game.score += 50;
      fx('coin');
      burst(c.x, c.y, gold, 6);

      if (game.coins % 10 === 0) {
        if (game.lives < 3) {
          game.lives++;
          pop(game.player.x, game.player.y - 32, '+1', pal.s);
        } else {
          game.score += 150;
          pop(game.player.x, game.player.y - 32, '+150', gold);
        }
      }
    }
  }

  for (const a of game.particles) {
    a.t -= dt;
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.vy += 410 * dt;
  }

  for (const a of game.pops) {
    a.t -= dt;
    a.y -= 32 * dt;
  }

  game.particles = game.particles.filter((a) => {
    return a.t > 0;
  });
  game.pops = game.pops.filter((a) => {
    return a.t > 0;
  });
  game.camera = clamp(
    game.camera + (game.player.x - 183 - game.camera) * min(1, dt * 7),
    0,
    game.worldWidth - W
  );

  if (
    game.player.x >= game.worldWidth - 62 &&
    game.player.on &&
    !game.enemies.some((b) => {
      return b.hp;
    })
  ) {
    game.score += game.lives * 250;
    save();
    resetKeys();
    fx('clear');
    game.mode = game.stage === 2 ? 'win' : 'clear';
  }
};
