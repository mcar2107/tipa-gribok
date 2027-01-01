import { fx } from '../audio.ts';
import { abs, gold, max, pal, sin } from '../constants.ts';

import { burst, pop } from './effects.ts';
import { lose } from './physics.ts';
import { game } from './state.ts';

export const setObstacles = () => {
  game.pads = game.level.pads.map(([x, y]) => {
    return { x, y, t: 0 };
  });
  game.rafts = game.level.floats.map(([x, y, w, amp, fragile]) => {
    return {
      x,
      y,
      w,
      home: x,
      amp,
      fragile,
      t: 0,
    };
  });
  game.jewels = game.level.jewels.map(([x, y]) => {
    return { x, y };
  });
  game.found = 0;
  game.shockwaves = [];
  game.player.ride = null;
};

export const moveRafts = (dt: number) => {
  for (const r of game.rafts) {
    const old = r.x;

    r.x = r.home + r.amp * sin(game.time * 1.55 + r.home);
    if (game.player.ride === r) game.player.x += r.x - old;

    if (r.t > 0) {
      r.t += dt;
      if (r.t > 2.35) r.t = 0;
    }
  }

  for (const s of game.pads) s.t = max(0, s.t - dt);
};

export const obstacles = (prevY: number) => {
  game.player.ride = null;

  for (const r of game.rafts)
    if (
      r.t < 0.64 &&
      abs(game.player.x - r.x) < r.w / 2 + 6 &&
      prevY <= r.y &&
      game.player.y >= r.y &&
      game.player.vy >= 0
    ) {
      game.player.on = true;
      game.player.y = r.y;
      game.player.vy = 0;
      game.player.auto = false;
      game.player.ride = r;
      game.combo = 0;

      if (r.fragile && !r.t) {
        r.t = 0.001;
        fx('hit');
        burst(game.player.x, r.y + 5, pal.b, 5);
      }
    }

  for (const s of game.pads)
    if (
      abs(game.player.x - s.x) < 18 &&
      game.player.vy >= 0 &&
      game.player.y >= s.y - 12 &&
      prevY <= s.y &&
      s.t <= 0
    ) {
      game.player.y = s.y - 12;
      game.player.vy = -522;
      game.player.on = false;
      game.player.auto = true;
      game.player.coyote = 0;
      game.jumpBuffer = 0;
      s.t = 0.35;
      burst(s.x, s.y - 10, gold);
      fx('bounce');
    }

  for (const j of game.jewels)
    if (!j.got && abs(game.player.x - j.x) < 17 && abs(game.player.y - 11 - j.y) < 20) {
      j.got = true;
      game.found++;
      game.score += 500;
      fx('clear');
      burst(j.x, j.y, '#41ffff', 17);
      if (game.found === 3) {
        game.player.shield++;
        pop(j.x, max(60, j.y - 10), 'ЩИТ +1', gold);
      } else pop(j.x, max(60, j.y - 10), '+500', '#83ffff');
    }
};

export const bossAttack = (dt: number) => {
  const b = game.boss;

  if (!b) return;

  if (!b.hp) {
    game.shockwaves = [];

    return;
  }

  if (game.player.x > 1900) {
    b.charge = (b.charge || 0) + dt;

    if (b.charge >= 3.6) {
      b.charge = 0;
      fx('hit');
      burst(b.x, b.y - 6, pal.o, 10);
      for (const d of [-1, 1]) game.shockwaves.push({ x: b.x, y: b.y - 7, v: 145 * d });
    }
  } else b.charge = 0;

  for (const s of game.shockwaves) {
    s.x += s.v * dt;

    if (
      !game.player.inv &&
      abs(game.player.x - s.x) < 13 &&
      game.player.y > s.y - 6 &&
      game.player.y - 20 < s.y + 6
    ) {
      game.player.face = -Math.sign(s.v);
      lose(false);
      s.dead = true;
    }
  }

  game.shockwaves = game.shockwaves.filter((s) => {
    return !s.dead && s.x > 1896 && s.x < game.worldWidth;
  });
};
