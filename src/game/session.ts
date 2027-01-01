import { round, sin } from '../constants.ts';

import type { Action, Transitions } from './events.ts';
import { emit } from './events.ts';
import { levels } from './levels.ts';
import { rules } from './rules.ts';
import { game, loadPreferences, resetKeys, spawnPlayer } from './state.ts';
import type { Enemy, Patrol } from './types.ts';

const spawnEnemy = ([a, b, y, s]: Patrol, boss = false, hp = 1): Enemy => {
  return {
    x: (a + b) / 2,
    a,
    b,
    y,
    s,
    v: -s,
    hp,
    maxHp: hp,
    boss,
    z: boss ? 2 : 1,
    hit: 0,
    charge: 0,
  };
};

const resetWorld = () => {
  const { level } = game;
  const { arena } = level;

  game.score = game.enterScore;
  game.coins = game.enterCoins;
  game.combo = game.found = 0;
  game.lives = rules.lives;
  game.camera = game.time = game.shake = game.freeze = 0;
  game.player = spawnPlayer(level.land[0][2]);
  game.checkpoint = [game.player.x, game.player.y];
  resetKeys();
  game.pads = level.pads.map(([x, y]) => {
    return { x, y, t: 0 };
  });
  game.rafts = level.floats.map(([x, y, w, amp, kind]) => {
    return { x, y, w, home: x, amp, kind, t: 0 };
  });
  game.jewels = level.jewels.map(([x, y]) => {
    return { x, y };
  });
  game.enemies = level.enemies.map((patrol) => {
    return spawnEnemy(patrol);
  });
  if (arena) game.enemies.push(spawnEnemy(arena.patrol, true, arena.hp));
  game.ledges = level.ledges.map(([left, top, n, kind]) => {
    return { left, right: left + n * rules.brick.size, top, used: false, kind, bump: 0 };
  });
  game.tokens = level.arcs.flatMap(([x, y, n, h]) => {
    return Array.from({ length: n }, (_, i) => {
      return {
        x: x + i * rules.coin.spacing,
        y: y - rules.coin.offset - round(sin((Math.PI * i) / Math.max(1, n - 1)) * h),
      };
    });
  });
  game.prizes = [];
  game.shockwaves = [];
  game.particles = [];
  game.pops = [];
};

const enter: Action<'load'> = (_, stage) => {
  game.enterScore = game.score;
  game.enterCoins = game.coins;
  game.stage = stage;
};

const firstWorld = () => {
  game.stage = 0;
};

const resetScore = () => {
  game.score = game.coins = 0;
};

const nextWorld: Action<'go'> = (send) => {
  send('load', game.stage + 1);
};

const lastWorld = () => {
  return game.stage === levels.length - 1;
};

const awardLives = () => {
  game.score += game.lives * rules.gate.pointsPerLife;
};

const resume = {
  from: 'pause',
  to: 'play',
  actions: [resetKeys, emit('fx', 'click')],
} as const;
const complete = [awardLives, emit('save'), resetKeys, emit('fx', 'clear')];

export const session = {
  boot: [{ actions: [loadPreferences, emit('menu')] }],
  menu: [{ to: 'title', actions: [firstWorld, resetKeys] }],
  start: [{ actions: [resetScore, emit('load', 0), emit('fx', 'click')] }],
  load: [{ to: 'play', actions: [enter, resetWorld] }],
  restart: [
    { from: 'pause', to: 'play', actions: [resetWorld] },
    { from: 'lost', to: 'play', actions: [resetWorld] },
  ],
  quit: [{ from: 'pause', actions: [emit('save'), emit('menu')] }],
  go: [
    { from: 'title', actions: [emit('start')] },
    { from: 'win', actions: [emit('start')] },
    { from: 'lost', actions: [emit('restart')] },
    { from: 'clear', actions: [nextWorld] },
    resume,
  ],
  pause: [{ from: 'play', to: 'pause', actions: [resetKeys, emit('sync')] }, resume],
  blur: [
    { from: 'play', actions: [emit('pause')] },
    { actions: [resetKeys, emit('sync')] },
  ],
  finish: [
    { from: 'play', when: lastWorld, to: 'win', actions: complete },
    { from: 'play', to: 'clear', actions: complete },
  ],
} satisfies Partial<Transitions>;
