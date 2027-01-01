import { max } from '../constants.ts';

import type { Action, Send, Transitions } from './events.ts';
import { emit } from './events.ts';
import { rules } from './rules.ts';
import type { Contact } from './screens.ts';
import { shortcut, slideContact } from './screens.ts';
import { game } from './state.ts';

const keys = {
  left: ['ArrowLeft', 'KeyA', 'TouchLeft', 'PadLeft'],
  right: ['ArrowRight', 'KeyD', 'TouchRight', 'PadRight'],
  jump: ['Space', 'ArrowUp', 'KeyW', 'TouchJump', 'PadJump'],
  dive: ['ArrowDown', 'KeyS', 'TouchDive', 'PadDive'],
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

const setPointer = (send: Send, id: number, contact?: Contact) => {
  const previous = game.pointers.get(id)?.key;

  if (contact) game.pointers.set(id, contact);
  else game.pointers.delete(id);
  if (previous === contact?.key) return;
  if (
    previous &&
    ![...game.pointers.values()].some((other) => {
      return other.key === previous;
    })
  )
    send('up', previous);
  if (contact?.key) send('down', contact.key);
};

const touch: Action<'pointer'> = (send, _, id = 0, contact) => {
  if (contact?.kind === 'stick') {
    for (const other of game.pointers.values()) {
      if (other.kind === 'stick') return;
    }
  }

  setPointer(
    send,
    id,
    contact ?? { kind: 'click', x: 0, y: 0, offset: 0, key: 'TouchJump' }
  );
};

const slide: Action<'slide'> = (send, id, x, y) => {
  const contact = game.pointers.get(id);

  if (contact) setPointer(send, id, slideContact(contact, x, y));
};

const device: Action<'device'> = (_, device) => {
  game.device = device;
};

const pad: Action<'pad'> = (send, next, focused = true) => {
  // Keep the hardware snapshot across mode changes so held buttons cannot confirm twice.
  const previous = game.padKeys;

  game.padKeys = next;

  if (previous) {
    for (const code of previous) {
      if (!next?.has(code)) send('up', code);
    }
  }

  if (!next) {
    if (game.device === 'gamepad' && game.mode === 'play') send('pause');

    return;
  }

  if (!focused) return;
  const mode = game.mode;

  for (const code of next) {
    if (previous?.has(code)) {
      // A stick already tilted at confirmation should move the player on the next frame.
      if (
        mode === 'play' &&
        (code === 'PadLeft' || code === 'PadRight') &&
        !game.keys.has(code)
      )
        send('down', code);

      continue;
    }

    send('device', 'gamepad');
    send('unlock');
    send('down', code);
    if (game.mode !== mode) break;
  }
};

export const input = {
  device: [{ actions: [device] }],
  pad: [{ actions: [pad] }],
  slide: [{ from: 'play', actions: [slide] }],
  lift: [{ actions: [setPointer] }],
  hover: [{ actions: [hover] }],
  pointer: [
    {
      from: 'play',
      when: (command) => {
        return !command;
      },
      actions: [touch, emit('hover', '')],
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
