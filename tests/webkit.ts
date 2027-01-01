import '../src/main.ts';

import { audioStatus } from '../src/audio.ts';
import { advance, loadLevel, pause, start } from '../src/game/session.ts';
import { update } from '../src/game/simulation.ts';
import { game } from '../src/game/state.ts';
import { draw } from '../src/render/scene.ts';

const press = (code: string) => {
  return window.dispatchEvent(new KeyboardEvent('keydown', { code }));
};

const tick = (frames: number) => {
  for (let i = 0; i < frames; i++) update(1 / 120);
  draw();
};

const check = (ok: boolean, feature: string) => {
  if (!ok) throw new Error(feature);
};

const smokeTest = async () => {
  game.muted = game.musicOff = false;
  check(game.mode === 'title', 'Title');
  press('Enter');
  press('ArrowRight');
  press('Space');
  tick(40);
  check(game.mode === 'play' && game.player.x > 100 && game.player.y < 155, 'Movement');
  press('ArrowDown');
  tick(1);
  check(game.player.diving && game.player.vy > 300, 'Dive');
  start();
  game.player.x = 404;
  press('Space');
  tick(160);
  check(game.ledges[0].used && game.player.shield === 1, 'Bonus');
  start();
  press('ArrowRight');
  tick(25);
  press('Space');
  tick(97);
  check(!game.enemies[0].hp && game.player.vy < 0, 'Stomp');
  press('Escape');
  tick(1);
  check(game.mode === 'pause', 'Pause');

  for (let i = 0; i < 100 && audioStatus().durations.filter(Boolean).length < 4; i++) {
    await new Promise((resolve) => {
      return setTimeout(resolve, 50);
    });
  }

  check(audioStatus().durations.join(',') === '48,32,32,32', 'Decode music');
  advance();

  for (let i = 0; i < 3; i++) {
    loadLevel(i);
    draw();
    check(audioStatus().activeTheme === i, 'World ' + i);
  }

  game.player.x = 1960;
  draw();
  check(audioStatus().activeTheme === 3 && !!audioStatus().loop, 'Boss music');
  game.boss!.hp = 0;
  draw();
  check(audioStatus().activeTheme === 2, 'Return to fortress');
  pause();
  check(audioStatus().activeTheme === -1, 'Pause music');

  return 'WebKit OK: input, jump, dive, bonus, stomp, pause and four themes';
};

Object.assign(window, { smokeTest });
