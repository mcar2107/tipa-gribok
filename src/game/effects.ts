import { audioOn, fx, syncTrack, toggleTrack } from '../audio.ts';
import { cos, sin, white } from '../constants.ts';

import { saveDraft } from './draft.ts';
import type { Action, Transitions } from './events.ts';
import { emit } from './events.ts';
import { rules } from './rules.ts';
import { game, save } from './state.ts';

const burst: Action<'burst'> = (_, x, y, c, n = 10) => {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28,
      v = 30 + Math.random() * 99;

    game.particles.push({
      x,
      y,
      vx: cos(a) * v,
      vy: sin(a) * v - 55,
      t: 0.24 + Math.random() * 0.24,
      c: i % 3 ? c : white,
    });
  }
};

const pop: Action<'pop'> = (_, x, y, s, c = white) => {
  game.pops.push({ x, y, s, c, t: 0.85 });
};

export const animate = () => {
  const dt = rules.step;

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
};

const playSound: Action<'fx'> = (_, name) => {
  fx(name);
};

const mute = () => {
  game.muted = !game.muted;
};

export const effects = {
  unlock: [{ actions: [audioOn] }],
  fx: [{ actions: [playSound] }],
  burst: [{ actions: [burst] }],
  pop: [{ actions: [pop] }],
  sound: [{ actions: [mute, emit('save'), emit('unlock'), emit('fx', 'click')] }],
  music: [{ actions: [toggleTrack] }],
  sync: [{ actions: [syncTrack] }],
  saveDraft: [{ from: 'editor', actions: [saveDraft] }],
  save: [{ actions: [save] }],
} satisfies Partial<Transitions>;
