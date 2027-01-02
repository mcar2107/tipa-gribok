import { abs, gold, max, pal, sin } from '../constants.ts';

import type { Action, Send, Transitions } from './events.ts';
import { emit } from './events.ts';
import { rules } from './rules.ts';
import { game } from './state.ts';
import type { Actor, Raft } from './types.ts';

const { raft, spring, step } = rules;

export const moveRafts = () => {
  for (const r of game.rafts) {
    const old = r.x;

    r.x = r.home + r.amp * sin(game.time * raft.frequency + r.home);
    r.dx = r.x - old;

    if (r.t > 0) {
      r.t += step;
      if (r.t > raft.recover) r.t = 0;
    }
  }

  for (const s of game.pads) s.t = max(0, s.t - step);
};

export const overRaft = (x: number, r: Raft) => {
  return r.t < raft.collapse && abs(x - r.x) < r.w / 2 + 6;
};

export const checkPlatforms = (send: Send, p: Actor, prevY: number) => {
  for (const r of game.rafts)
    if (overRaft(p.x, r) && prevY <= r.y && p.y >= r.y && p.vy >= 0) send('ride', p, r);

  for (const s of game.pads)
    if (
      abs(p.x - s.x) < spring.halfWidth &&
      p.vy >= 0 &&
      p.y >= s.y - spring.height &&
      prevY <= s.y &&
      s.t <= 0
    )
      send('spring', p, s);
};

const board: Action<'ride'> = (send, p, r) => {
  send('land', p, r.y);
  p.ride = r;
};

const crack: Action<'ride'> = (send, p, r) => {
  r.t = 0.001;
  send('burst', p.x, r.y + 5, pal.b, 5);
};

const launch: Action<'spring'> = (send, p, pad) => {
  p.y = pad.y - spring.height;
  p.vy = spring.launch;
  p.on = false;
  p.ride = null;

  if ('auto' in p) {
    p.auto = true;
    p.coyote = game.jumpBuffer = 0;
  }

  pad.t = spring.cooldown;
  send('burst', pad.x, pad.y - 10, gold);
};

export const obstacles = {
  ride: [
    {
      when: (_, r) => {
        return r.kind === 'bridge' && !r.t;
      },
      actions: [board, emit('fx', 'hit'), crack],
    },
    { actions: [board] },
  ],
  spring: [{ actions: [launch, emit('fx', 'bounce')] }],
} satisfies Partial<Transitions>;
