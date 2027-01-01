import { abs, gold, max, pal, sin } from '../constants.ts';

import type { Action, Transitions } from './events.ts';
import { emit } from './events.ts';
import { rules } from './rules.ts';
import { game } from './state.ts';

const { raft, spring, step } = rules;

export const moveRafts = () => {
  for (const r of game.rafts) {
    const old = r.x;

    r.x = r.home + r.amp * sin(game.time * raft.frequency + r.home);
    if (game.player.ride === r) game.player.x += r.x - old;

    if (r.t > 0) {
      r.t += step;
      if (r.t > raft.recover) r.t = 0;
    }
  }

  for (const s of game.pads) s.t = max(0, s.t - step);
};

export const checkPlatforms: Action<'move'> = (send, prevY) => {
  const p = game.player;

  for (const r of game.rafts)
    if (
      r.t < raft.collapse &&
      abs(p.x - r.x) < r.w / 2 + 6 &&
      prevY <= r.y &&
      p.y >= r.y &&
      p.vy >= 0
    )
      send('ride', r);

  for (const s of game.pads)
    if (
      abs(p.x - s.x) < spring.halfWidth &&
      p.vy >= 0 &&
      p.y >= s.y - spring.height &&
      prevY <= s.y &&
      s.t <= 0
    )
      send('spring', s);
};

const board: Action<'ride'> = (send, r) => {
  send('land', r.y);
  game.player.ride = r;
};

const crack: Action<'ride'> = (send, r) => {
  r.t = 0.001;
  send('burst', game.player.x, r.y + 5, pal.b, 5);
};

const launch: Action<'spring'> = (send, pad) => {
  const p = game.player;

  p.y = pad.y - spring.height;
  p.vy = spring.launch;
  p.on = false;
  p.auto = true;
  p.coyote = game.jumpBuffer = 0;
  pad.t = spring.cooldown;
  send('burst', pad.x, pad.y - 10, gold);
};

export const obstacles = {
  ride: [
    {
      when: (r) => {
        return r.kind === 'bridge' && !r.t;
      },
      actions: [board, emit('fx', 'hit'), crack],
    },
    { actions: [board] },
  ],
  spring: [{ actions: [launch, emit('fx', 'bounce')] }],
} satisfies Partial<Transitions>;
