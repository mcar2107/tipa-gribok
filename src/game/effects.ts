import { cos, sin, white } from '../constants.ts';

import { game } from './state.ts';

export const burst = (x: number, y: number, c: string, n = 10) => {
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

export const pop = (x: number, y: number, s: string, c = white) => {
  game.pops.push({ x, y, s, c, t: 0.85 });
};
