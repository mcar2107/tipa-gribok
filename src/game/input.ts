import { fx, toggleTrack } from '../audio.ts';
import { max } from '../constants.ts';

import { advance, loadLevel, menu, pause, sound } from './session.ts';
import { game, save } from './state.ts';

export const jumpKeys = ['Space', 'ArrowUp', 'KeyW'];

export const down = (k: string, repeat = false) => {
  if (repeat || game.keys.has(k)) return;

  if (k === 'KeyN') {
    toggleTrack();

    return;
  }

  if (k === 'KeyM') {
    sound();

    return;
  }

  if (k === 'Escape' || k === 'KeyP') {
    pause();

    return;
  }

  if (game.mode !== 'play') {
    if (k === 'Space' || k === 'Enter') advance();
    else if (k === 'KeyR' && game.mode === 'pause') loadLevel(game.stage, true);
    else if (k === 'KeyQ' && game.mode === 'pause') {
      save();
      menu();
    }

    return;
  }

  game.keys.add(k);
  if (jumpKeys.includes(k)) game.jumpBuffer = 0.13;

  if (
    (k === 'ArrowDown' || k === 'KeyS') &&
    !game.player.on &&
    !game.player.stun &&
    !game.player.diving
  ) {
    game.player.diving = true;
    game.player.coyote = game.jumpBuffer = 0;
    game.player.vy = max(game.player.vy, 315);
    fx('dive');
  }
};
