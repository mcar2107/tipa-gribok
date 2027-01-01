import { send } from './game/machine.ts';
import { rules } from './game/rules.ts';
import { buttonAt, touchAt } from './game/screens.ts';
import { game } from './game/state.ts';
import { screenEl, view } from './render/canvas.ts';
import { draw } from './render/scene.ts';
import { setMusic } from './audio.ts';
import { min } from './constants.ts';
import { readPad } from './gamepad.ts';
import { tracks } from './soundtrack.ts';

const defaultDevice = () => {
  return matchMedia('(pointer: coarse)').matches ? 'touch' : 'keyboard';
};

const targetAt = (e: PointerEvent) => {
  const r = screenEl.getBoundingClientRect(),
    x = ((e.clientX - r.left) * view.width) / r.width,
    y = ((e.clientY - r.top) * view.height) / r.height;

  const command = buttonAt(game.mode, x, y, view);
  const key = game.device === 'touch' && game.mode === 'play' ? touchAt(x, y, view) : '';

  return { command, key } as const;
};

screenEl.onpointermove = (e) => {
  const { command, key } = targetAt(e);

  if (game.device === 'touch' && game.pointers.has(e.pointerId)) {
    send('slide', e.pointerId, key);

    return;
  }

  send('hover', command);
  screenEl.style.cursor = game.hover ? 'pointer' : 'default';
};

screenEl.onpointerleave = () => {
  send('hover', '');
};

screenEl.onpointerdown = (e) => {
  if (e.pointerType === 'touch') send('device', 'touch');
  if (e.isTrusted) screenEl.setPointerCapture(e.pointerId);
  const { command, key } = targetAt(e);

  send('unlock');
  send('pointer', command, e.pointerId, key);
};

const lift = (e: PointerEvent) => {
  send('lift', e.pointerId);
};

window.onpointerup = (e) => {
  // Touch and pen activate Web Audio on release, unlike a mouse press.
  if (e.pointerType !== 'mouse') send('unlock');
  lift(e);
};

window.onpointercancel = screenEl.onlostpointercapture = lift;

window.onkeydown = (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  e.preventDefault();
  send('device', 'keyboard');
  send('unlock');
  send('down', e.code, e.repeat);
};

window.onkeyup = (e) => {
  send('up', e.code);
};

const onBlur = () => {
  send('blur');
};

window.onblur = onBlur;

window.onfocus = () => {
  // Ignore buttons pressed while animation frames were suspended in a background tab.
  const pad = readPad();

  if (pad) send('pad', pad, false);
};

document.onvisibilitychange = () => {
  if (document.hidden) onBlur();
};

let frame: number;
let last = 0,
  acc = 0;

const loop = (stamp: number) => {
  const elapsed = min(0.08, (stamp - last) / 1000);
  const pad = readPad();

  if (pad || game.padKeys) {
    send('pad', pad, document.hasFocus() && !document.hidden);
    if (!pad && game.device === 'gamepad') send('device', defaultDevice());
  }

  last = stamp;
  send('clock', elapsed);
  acc += elapsed;

  while (acc >= rules.step) {
    send('tick');
    acc -= rules.step;
  }

  draw();
  frame = requestAnimationFrame(loop);
};

const previous = import.meta.webpackHot?.data as
  | {
      /**
       * Live state carried across a hot update.
       */
      game: typeof game;
      /**
       * Previous animation frame timestamp in milliseconds.
       */
      last: number;
      /**
       * Seconds left over after the last complete simulation step.
       */
      acc: number;
    }
  | undefined;

if (previous) {
  // Keep the new GameState prototype and the live references between players and platforms.
  Object.assign(game, previous.game);
  last = previous.last;
  acc = previous.acc;
} else {
  send('device', defaultDevice());
  send('boot');
}

setMusic(tracks);
draw();
frame = requestAnimationFrame(loop);

if (import.meta.webpackHot) {
  import.meta.webpackHot.accept();
  import.meta.webpackHot.dispose((data) => {
    cancelAnimationFrame(frame);
    Object.assign(data, { game, last, acc });
  });
}
