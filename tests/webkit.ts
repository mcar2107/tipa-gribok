import '../src/main.ts';

import { audioStatus } from '../src/audio.ts';
import { send } from '../src/game/machine.ts';
import { touchButtons } from '../src/game/screens.ts';
import { game } from '../src/game/state.ts';
import { g, screenEl, view } from '../src/render/canvas.ts';
import { draw } from '../src/render/scene.ts';

let interrupted = false;

// Keep Web Audio running for the playback checks, with no route to the speakers.
window.AudioContext = class extends AudioContext {
  constructor() {
    super();
    Object.defineProperty(this, 'destination', { value: this.createGain() });
  }

  get state(): AudioContextState {
    return interrupted ? 'interrupted' : super.state;
  }

  resume() {
    interrupted = false;

    return super.resume();
  }
};

const press = (code: string) => {
  return window.dispatchEvent(new KeyboardEvent('keydown', { code }));
};

const finger = (type: string, pointerId: number, key: string) => {
  const button = touchButtons(view).find((button) => {
    return button.key === key;
  })!;
  const rect = screenEl.getBoundingClientRect();

  screenEl.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      pointerType: 'touch',
      pointerId,
      clientX: rect.left + ((button.x + button.size / 2) * rect.width) / view.width,
      clientY: rect.top + ((button.y + button.size / 2) * rect.height) / view.height,
    })
  );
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
  const session = Reflect.get(navigator, 'audioSession') ?? { type: 'auto' };

  if (!('audioSession' in navigator)) {
    Object.defineProperty(navigator, 'audioSession', { value: session });
  }

  press('Enter');
  check(session.type === 'playback', 'Use media volume in silent mode');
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
  send('start');
  draw();
  finger('pointerdown', 1, 'TouchRight');
  finger('pointerdown', 2, 'TouchJump');
  tick(15);
  check(game.player.vx > 0 && game.player.vy < 0, 'Multi-touch jump');
  finger('pointermove', 2, 'TouchDive');
  check(game.player.diving, 'Slide to dive');
  // Simulate Safari blocking audio until a finger is lifted.
  interrupted = true;
  finger('pointercancel', 1, 'TouchRight');
  check(interrupted, 'Cancelled touch must not resume audio');
  finger('pointerup', 2, 'TouchDive');
  check(!interrupted, 'Resume interrupted audio on touch release');
  check(!game.keys.size && !game.pointers.size, 'Touch cancellation');
  send('pause');

  return 'WebKit OK: canvas resizing, keyboard, multi-touch, jump, dive, bonus, stomp, pause and four themes';
};

Object.assign(window, { smokeTest });
