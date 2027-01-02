import { abs, clamp, gold, H, marioHeight, max, min, pal, W } from '../constants.ts';

import type { Action, Send, Transitions } from './events.ts';
import { emit } from './events.ts';
import { checkPlatforms } from './obstacles.ts';
import { moveBody } from './physics.ts';
import { rules } from './rules.ts';
import { game, resetKeys } from './state.ts';
import type { Enemy } from './types.ts';

const { damage, step, stomp } = rules;

const top = (enemy: Enemy) => {
  return enemy.y - marioHeight * enemy.z;
};

export const patrol: Action<'move'> = (send) => {
  for (const b of game.enemies) {
    if (!b.hp) continue;
    const prevY = b.y;
    const prevX = b.x;

    b.hit = max(0, b.hit - step);
    const walking = b.hit <= stomp.resumeAt;

    moveBody(send, b, prevY, walking ? b.v : 0);
    checkPlatforms(send, b, prevY);

    if (b.y > H + damage.pitDepth) {
      send('enemyFall', b);
      continue;
    }

    if (
      walking &&
      ((b.v < 0 && b.x <= Math.max(10, b.a)) ||
        (b.v > 0 && b.x >= min(game.worldWidth - 12, b.b)))
    ) {
      if (prevX >= b.a && prevX <= b.b && !b.ride) b.x = clamp(b.x, b.a, b.b);
      send('turn', b);
    }
  }
};

export const checkContacts: Action<'hazards'> = (send, prevY) => {
  const p = game.player;

  for (const b of game.enemies) {
    if (!b.hp) continue;
    if (
      abs(p.x - b.x) > 8 + rules.enemy.halfWidth * b.z ||
      p.y < top(b) ||
      p.y - 19 >= b.y
    )
      continue;
    send('contact', b, prevY);
    if (game.mode !== 'play') return;
  }
};

const turn: Action<'turn'> = (_, b) => {
  b.v *= -1;
};

const rebound: Action<'stomp'> = (send, b) => {
  const p = game.player;

  b.hp--;
  b.hit = stomp.recovery;
  game.combo++;
  p.y = top(b);
  p.diving = p.on = false;
  p.vy = stomp.rebound;
  p.coyote = 0;
  p.auto = true;
  send('burst', b.x, p.y, gold, 18);
  game.shake = stomp.shake;
  game.freeze = stomp.freeze;
};

const awardHit: Action<'stomp'> = (send, b) => {
  game.score += stomp.hitPoints;
  send('pop', b.x, top(b) - 15, '+' + stomp.hitPoints, gold);
  b.v = (b.x < game.player.x ? -1 : 1) * (b.s + (b.maxHp - b.hp) * stomp.speedPerHit);
};

const awardDefeat: Action<'stomp'> = (send, b) => {
  const combo = min(game.combo, stomp.maxCombo);
  const points = stomp.defeatPoints * combo;

  game.score += points;
  send(
    'pop',
    b.x,
    top(b) - 15,
    (combo > 1 ? '×' + combo + '  ' : '') + '+' + points,
    gold
  );
};

const impact = (send: Send) => {
  game.player.diving = false;
  game.shake = damage.shake;
  game.combo = 0;
  send('burst', game.player.x, min(240, game.player.y) - 12, pal.r);
};

const absorb = (send: Send) => {
  game.player.shield--;
  game.player.inv = damage.shieldProtection;
  send('pop', game.player.x, game.player.y - 35, 'ЩИТ', '#9bffff');
};

const loseLife = () => {
  game.lives--;
};

const protect = () => {
  game.player.inv = damage.protection;
  game.player.auto = false;
};

const respawn = () => {
  const p = game.player;

  p.ride = null;
  [p.x, p.y] = game.checkpoint;
  p.vx = p.vy = p.stun = 0;
  p.on = true;
  game.camera = clamp(p.x - rules.camera.respawn, 0, game.worldWidth - W);
};

const knockBack = () => {
  const p = game.player;

  p.stun = damage.stun;
  p.vx = -p.face * damage.knockback[0];
  p.vy = damage.knockback[1];
  p.on = false;
  p.coyote = 0;
};

export const updateWaves = (send: Send) => {
  for (const b of game.enemies) if (b.hp && b.arena) send('charge', b);

  for (const s of game.shockwaves) {
    s.x += s.v * step;
    if (
      !game.player.inv &&
      abs(game.player.x - s.x) < 13 &&
      game.player.y > s.y - 6 &&
      game.player.y - 20 < s.y + 6
    )
      send('wave', s);
    if (game.mode !== 'play') break;
  }

  game.shockwaves = game.shockwaves.filter((s) => {
    return !s.dead && s.x > s.owner.arena!.left && s.x < game.worldWidth;
  });
};

const resetCharge: Action<'charge'> = (_, boss) => {
  boss.charge = 0;
};

const fire: Action<'fire'> = (send, boss) => {
  send('burst', boss.x, boss.y - 6, pal.o, 10);
  for (const v of boss.arena!.waves)
    game.shockwaves.push({ owner: boss, x: boss.x, y: boss.y - 7, v });
};

const clearWaves = (_: Send, b: Enemy) => {
  if (b.arena)
    game.shockwaves = game.shockwaves.filter((wave) => {
      return wave.owner !== b;
    });
};

const hurt = [impact, loseLife, emit('fx', 'hurt'), protect];

export const combat = {
  turn: [{ actions: [turn] }],
  enemyFall: [
    {
      actions: [
        (_, b) => {
          b.hp = 0;
          b.ride = null;
        },
        clearWaves,
      ],
    },
  ],
  contact: [
    {
      when: (b) => {
        return !!b.hit;
      },
      actions: [],
    },
    {
      when: (b, prevY) => {
        return game.player.vy >= 0 && prevY <= top(b) + 9;
      },
      actions: [
        (send, b) => {
          send('stomp', b);
        },
      ],
    },
    {
      when: () => {
        return !game.player.inv;
      },
      actions: [
        (_, b) => {
          game.player.face = game.player.x < b.x ? 1 : -1;
        },
        emit('damage', 'contact'),
      ],
    },
  ],
  stomp: [
    {
      when: (b) => {
        return b.hp > 1;
      },
      actions: [rebound, emit('fx', 'bounce'), awardHit],
    },
    { actions: [rebound, emit('fx', 'bounce'), awardDefeat, clearWaves] },
  ],
  damage: [
    {
      when: (cause) => {
        return cause === 'contact' && game.player.inv > 0;
      },
      actions: [],
    },
    {
      when: (cause) => {
        return cause === 'contact' && game.player.shield > 0;
      },
      actions: [impact, absorb, emit('fx', 'hit')],
    },
    {
      when: () => {
        return game.lives === 1;
      },
      to: 'lost',
      actions: [impact, loseLife, emit('fx', 'fail'), emit('save'), resetKeys],
    },
    {
      when: (cause) => {
        return cause === 'fall';
      },
      actions: [...hurt, respawn],
    },
    { actions: [...hurt, knockBack] },
  ],
  charge: [
    {
      when: (b) => {
        return !b.hp || !b.arena || game.player.x <= b.arena.trigger;
      },
      actions: [resetCharge],
    },
    {
      when: (b) => {
        return b.charge + step >= b.arena!.attack[0];
      },
      actions: [
        resetCharge,
        (send, b) => {
          send('fire', b);
        },
      ],
    },
    {
      actions: [
        (_, b) => {
          b.charge += step;
        },
      ],
    },
  ],
  fire: [{ actions: [emit('fx', 'hit'), fire] }],
  wave: [
    {
      actions: [
        (_, s) => {
          game.player.face = -Math.sign(s.v);
          s.dead = true;
        },
        emit('damage', 'contact'),
      ],
    },
  ],
} satisfies Partial<Transitions>;
