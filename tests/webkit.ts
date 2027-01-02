import '../src/main.ts';

import { audioStatus } from '../src/audio.ts';
import { emptyLevel, place } from '../src/editor/model.ts';
import { send } from '../src/game/machine.ts';
import { game } from '../src/game/state.ts';
import { g, screenEl } from '../src/render/canvas.ts';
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

const finger = (type: string, pointerId: number, x: number, y: number) => {
  const rect = screenEl.getBoundingClientRect();

  screenEl.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      pointerType: 'touch',
      pointerId,
      clientX: rect.left + x,
      clientY: rect.top + y,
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
  const left = screenEl.clientWidth / 4;
  const right = left * 3;
  const y = screenEl.clientHeight / 2;

  finger('pointerdown', 1, left, y);
  finger('pointerdown', 2, right, y);
  tick(1);
  check(game.player.on && !game.player.vx, 'Neutral touch');
  finger('pointermove', 1, left + 32, y);
  finger('pointermove', 2, right, y - 50);
  tick(15);
  check(game.player.vx > 0 && game.player.vy < 0, 'Multi-touch jump');
  finger('pointermove', 2, right, y - 15);
  check(game.player.diving, 'Swipe down to dive');
  // Simulate Safari blocking audio until a finger is lifted.
  interrupted = true;
  finger('pointercancel', 1, left + 32, y);
  check(interrupted, 'Cancelled touch must not resume audio');
  finger('pointerup', 2, right, y - 15);
  check(!interrupted, 'Resume interrupted audio on touch release');
  check(!game.keys.size && !game.pointers.size, 'Touch cancellation');
  send('start');
  finger('pointerdown', 3, right, y);
  finger('pointerup', 3, right, y - 40);
  tick(1);
  check(game.player.vy < 0 && !game.keys.size, 'Flick without pointermove');
  send('pause');

  send('menu');
  press('KeyE');
  draw();
  check(game.mode === 'editor' && screenEl.clientHeight < innerHeight, 'Editor canvas');
  const draft = emptyLevel();

  place(draft, 'enemies', { x: 200, y: 232 });
  place(draft, 'pit', { x: 200, y: 232 });
  place(draft, 'arena', { x: 680, y: 232 });
  place(draft, 'arena', { x: 1120, y: 232 });
  send('layout', draft);
  draw();

  const touchMap = (type: string, x: number) => {
    finger(
      type,
      11,
      (x * screenEl.clientWidth) / screenEl.width,
      (260 * screenEl.clientHeight) / screenEl.height
    );
  };

  touchMap('pointerdown', 200);
  touchMap('pointerup', 200);
  touchMap('pointerdown', 232);
  touchMap('pointermove', 276);
  check(game.level.land[1][0] === 276, 'Resize gap');
  touchMap('pointercancel', 276);
  check(game.level.land[1][0] === 232 && game.level === draft, 'Cancel gap resize');
  press('Escape');

  document.querySelector<HTMLButtonElement>('#preview')!.click();
  tick(2);
  check(
    game.mode === 'play' && game.level === draft && screenEl.clientHeight === innerHeight,
    'Preview'
  );
  tick(60);
  check(
    game.remaining.length === 2 && !game.enemies[0].hp,
    'Two bosses after creep falls'
  );
  press('Escape');
  press('KeyQ');
  draw();
  check(game.mode === 'editor' && game.level === draft, 'Return to draft');
  press('Escape');
  draw();
  check(game.mode === 'title' && !game.custom, 'Exit editor');

  return 'WebKit OK: editor, preview, canvas resizing, keyboard, multi-touch, jump, dive, bonus, stomp, pause and four themes';
};

Object.assign(window, { smokeTest });
