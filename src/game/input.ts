import { max } from '../constants.ts';

import type { Action, Transitions } from './events.ts';
import { emit } from './events.ts';
import { rules } from './rules.ts';
import { shortcut } from './screens.ts';
import { game } from './state.ts';

const keys = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  jump: ['Space', 'ArrowUp', 'KeyW'],
  dive: ['ArrowDown', 'KeyS'],
};

export const held = (action: keyof typeof keys) => {
  return keys[action].some((key) => {
    return game.keys.has(key);
  });
};

const repeated = (code: string, repeat = false) => {
  return repeat || game.keys.has(code);
};

const runShortcut: Action<'down'> = (send, code) => {
  const command = shortcut(game.mode, code);

  if (command) send(command);
};

const hold: Action<'down'> = (_, code) => {
  game.keys.add(code);
};

const releaseKey: Action<'up'> = (_, code) => {
  game.keys.delete(code);
};

const bufferJump = () => {
  game.jumpBuffer = rules.player.jumpBuffer;
};

const canDive = () => {
  return !game.player.on && !game.player.stun && !game.player.diving;
};

const dive = () => {
  game.player.diving = true;
  game.player.coyote = game.jumpBuffer = 0;
  game.player.vy = max(game.player.vy, rules.player.dive.initial);
};

const hover: Action<'hover'> = (_, command) => {
  game.hover = command;
};

const press: Action<'pointer'> = (send, command) => {
  if (command) send(command);
};

export const input = {
  hover: [{ actions: [hover] }],
  pointer: [
    {
      from: 'play',
      when: (command) => {
        return !command;
      },
      actions: [emit('down', 'Space'), emit('hover', '')],
    },
    { actions: [press, emit('hover', '')] },
  ],
  down: [
    { when: repeated, actions: [] },
    {
      when: (code) => {
        return !!shortcut(game.mode, code);
      },
      actions: [runShortcut],
    },
    {
      from: 'play',
      when: (code) => {
        return keys.jump.includes(code);
      },
      actions: [hold, bufferJump],
    },
    {
      from: 'play',
      when: (code) => {
        return keys.dive.includes(code);
      },
      actions: [hold, emit('dive')],
    },
    { from: 'play', actions: [hold] },
  ],
  up: [{ actions: [releaseKey] }],
  dive: [{ from: 'play', when: canDive, actions: [dive, emit('fx', 'dive')] }],
} satisfies Partial<Transitions>;
