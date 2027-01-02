import { spawnCoins } from './coins.ts';
import { readDraft } from './draft.ts';
import type { Action, Transitions } from './events.ts';
import { emit } from './events.ts';
import { levels } from './levels.ts';
import { overRaft } from './obstacles.ts';
import { onSolid } from './physics.ts';
import { rules } from './rules.ts';
import { game, loadPreferences, resetKeys, spawnPlayer } from './state.ts';
import type { Arena, Enemy, Patrol } from './types.ts';

const spawnEnemy = ([a, b, y, s]: Patrol, arena?: Arena): Enemy => {
  const hp = arena?.hp ?? 1;
  const z = arena ? 2 : 1;
  const x = (a + b) / 2;
  const ride =
    game.rafts.find((r) => {
      return r.y === y && overRaft(x, r);
    }) ?? null;

  return {
    x,
    a,
    b,
    y,
    s,
    v: -s,
    vy: 0,
    on: !!ride || onSolid(x, y, rules.enemy.halfWidth * z),
    ride,
    hp,
    maxHp: hp,
    arena,
    z,
    hit: 0,
    charge: 0,
  };
};

const resetWorld = () => {
  const { level } = game;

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
    return { x, y, w, home: x, amp, kind, t: 0, dx: 0 };
  });
  game.jewels = level.jewels.map(([x, y]) => {
    return { x, y };
  });
  game.ledges = level.ledges.map(([left, top, n, kind]) => {
    return { left, right: left + n * rules.brick.size, top, used: false, kind, bump: 0 };
  });
  game.enemies = level.enemies.map((patrol) => {
    return spawnEnemy(patrol);
  });
  for (const arena of level.arenas) game.enemies.push(spawnEnemy(arena.patrol, arena));
  game.tokens = level.coinPaths.flatMap(spawnCoins);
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
  game.custom = undefined;
  game.stage = 0;
};

const resetScore = () => {
  game.score = game.coins = 0;
};

const editing = () => {
  return !!game.custom;
};

const openEditor = () => {
  game.custom = readDraft() ?? JSON.parse(JSON.stringify(levels[0]));
  game.enterScore = game.enterCoins = 0;
  resetWorld();
};

const layout: Action<'layout'> = (_, level) => {
  game.custom = level;
  resetWorld();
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
  edit: [{ from: 'title', to: 'editor', actions: [openEditor] }],
  layout: [{ from: 'editor', actions: [layout] }],
  preview: [{ from: 'editor', to: 'play', actions: [resetWorld, emit('fx', 'click')] }],
  start: [{ actions: [firstWorld, resetScore, emit('load', 0), emit('fx', 'click')] }],
  load: [{ to: 'play', actions: [enter, resetWorld] }],
  restart: [
    { from: 'pause', to: 'play', actions: [resetWorld] },
    { from: 'lost', to: 'play', actions: [resetWorld] },
  ],
  quit: [
    { from: 'pause', when: editing, to: 'editor', actions: [resetWorld] },
    { from: 'pause', actions: [emit('save'), emit('menu')] },
  ],
  go: [
    { from: 'title', actions: [emit('start')] },
    { from: 'win', when: editing, to: 'editor', actions: [resetWorld] },
    { from: 'win', actions: [emit('start')] },
    { from: 'lost', when: editing, to: 'editor', actions: [resetWorld] },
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
    {
      from: 'play',
      when: editing,
      to: 'win',
      actions: [awardLives, resetKeys, emit('fx', 'clear')],
    },
    { from: 'play', when: lastWorld, to: 'win', actions: complete },
    { from: 'play', to: 'clear', actions: complete },
  ],
} satisfies Partial<Transitions>;
