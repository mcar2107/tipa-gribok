import '../src/main.ts';

import { audioStatus } from '../src/audio.ts';
import { send } from '../src/game/machine.ts';
import { game } from '../src/game/state.ts';
import { g, screenEl } from '../src/render/canvas.ts';
import { draw } from '../src/render/scene.ts';

const press = (code: string) => {
  return window.dispatchEvent(new KeyboardEvent('keydown', { code }));
};

const tick = (frames: number) => {
  for (let i = 0; i < frames; i++) send('tick');
  draw();
};

const check = (ok: boolean, feature: string) => {
  if (!ok) throw new Error(feature);
};

const smokeTest = async () => {
  game.muted = game.musicOff = false;
  check(
    screenEl.clientWidth === innerWidth && screenEl.clientHeight === innerHeight,
    'Canvas fills the window'
  );
  check(game.mode === 'title', 'Title');
  press('Enter');
  press('ArrowRight');
  press('Space');
  tick(40);
  check(game.mode === 'play' && game.player.x > 100 && game.player.y < 155, 'Movement');
  press('ArrowDown');
  tick(1);
  check(game.player.diving && game.player.vy > 300, 'Dive');
  send('start');
  game.player.x = 404;
  press('Space');
  tick(160);
  check(game.ledges[0].used && game.player.shield === 1, 'Bonus');
  send('start');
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
  send('go');

  for (let i = 0; i < 3; i++) {
    send('load', i);

    for (const [w, h] of [
      [960, 400],
      [390, 844],
    ]) {
      screenEl.style.width = w + 'px';
      screenEl.style.height = h + 'px';
      draw();
      const { width, height } = screenEl;

      check(Math.abs(width - (height * w) / h) < 1, 'Canvas aspect ratio');
      check(g.getImageData(width - 1, height - 1, 1, 1).data[3] === 255, 'Scene edge');
    }

    check(audioStatus().activeTheme === i, 'World ' + i);
  }

  screenEl.style.width = screenEl.style.height = '';
  game.player.x = 1960;
  draw();
  check(audioStatus().activeTheme === 3 && !!audioStatus().loop, 'Boss music');
  game.boss!.hp = 0;
  draw();
  check(audioStatus().activeTheme === 2, 'Return to fortress');
  send('pause');
  check(audioStatus().activeTheme === -1, 'Pause music');

  return 'WebKit OK: canvas resizing, input, jump, dive, bonus, stomp, pause and four themes';
};

Object.assign(window, { smokeTest });
