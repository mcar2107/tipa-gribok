import { combat } from './combat.ts';
import { effects } from './effects.ts';
import type { Send, Transitions } from './events.ts';
import { input } from './input.ts';
import { obstacles } from './obstacles.ts';
import { physics } from './physics.ts';
import { rewards } from './rewards.ts';
import { session } from './session.ts';
import { simulation } from './simulation.ts';
import { game } from './state.ts';

const gameplay = {
  ...physics,
  ...obstacles,
  ...combat,
  ...rewards,
};

const transitions: Transitions = {
  ...session,
  ...input,
  ...simulation,
  ...gameplay,
  ...effects,
};

// First match wins. Nested events finish before the next action sees the world.
export const send: Send = (event, ...args) => {
  if (game.mode !== 'play' && event in gameplay) return;

  for (const rule of transitions[event]) {
    if (rule.from && rule.from !== game.mode) continue;
    if (rule.when && !rule.when(...args)) continue;
    if (rule.to) game.mode = rule.to;
    for (const action of rule.actions) action(send, ...args);

    return;
  }
};
