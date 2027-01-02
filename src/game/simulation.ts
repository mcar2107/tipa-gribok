import { clamp, H, max, min, W } from '../constants.ts';

import { checkContacts, patrol, updateWaves } from './combat.ts';
import { animate } from './effects.ts';
import type { Action, Transitions } from './events.ts';
import { emit } from './events.ts';
import { checkPlatforms, moveRafts } from './obstacles.ts';
import { moveBody, steer } from './physics.ts';
import { checkCoins, checkJewels, movePrizes } from './rewards.ts';
import { rules } from './rules.ts';
import { game } from './state.ts';

const { step, camera } = rules;

const clock: Action<'clock'> = (_, elapsed) => {
  game.clock += elapsed;
};

const timers = () => {
  game.shake = max(0, game.shake - step);
  game.player.inv = max(0, game.player.inv - step);
  game.player.stun = max(0, game.player.stun - step);
};

const follow = () => {
  game.camera = clamp(
    game.camera +
      (game.player.x - camera.follow - game.camera) * min(1, step * camera.smoothing),
    0,
    game.worldWidth - W
  );
};

const checkGate: Action<'progress'> = (send) => {
  if (
    game.player.x >= game.gateX - rules.gate.reach &&
    game.player.on &&
    !game.remaining.length
  )
    send('finish');
};

export const simulation = {
  clock: [
    { from: 'title', actions: [clock] },
    { from: 'play', actions: [clock] },
  ],
  tick: [
    {
      from: 'play',
      when: () => {
        return game.freeze > 0;
      },
      actions: [
        () => {
          game.freeze -= step;
        },
      ],
    },
    {
      from: 'play',
      actions: [
        () => {
          game.time += step;
        },
        moveRafts,
        movePrizes,
        timers,
        steer,
        (send) => {
          send('move', game.player.y);
        },
      ],
    },
  ],
  move: [
    {
      from: 'play',
      actions: [
        (send, prevY) => {
          moveBody(send, game.player, prevY, game.player.vx);
          checkPlatforms(send, game.player, prevY);
        },
        patrol,
        checkJewels,
        emit('endDive'),
        updateWaves,
        (send, prevY) => {
          send('hazards', prevY);
        },
      ],
    },
  ],
  hazards: [
    {
      from: 'play',
      when: () => {
        return game.player.y > H + rules.damage.pitDepth;
      },
      actions: [emit('damage', 'fall')],
    },
    { from: 'play', actions: [checkContacts, emit('progress')] },
  ],
  progress: [{ from: 'play', actions: [checkCoins, animate, follow, checkGate] }],
} satisfies Partial<Transitions>;
