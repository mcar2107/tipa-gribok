import { editorKey, motion, press, release } from './editor/editor.ts';
import { send } from './game/machine.ts';
import { rules } from './game/rules.ts';
import { buttonAt, touchAt } from './game/screens.ts';
import { game } from './game/state.ts';
import { needsRotation, screenEl, touchScreen, view } from './render/canvas.ts';
import { draw } from './render/scene.ts';
import { setMusic } from './audio.ts';
import { min } from './constants.ts';
import { readPad } from './gamepad.ts';
import { tracks } from './soundtrack.ts';

const defaultDevice = () => {
  return touchScreen.matches ? 'touch' : 'keyboard';
};

const position = (e: PointerEvent) => {
  const r = screenEl.getBoundingClientRect();

  return {
    x: e.clientX - r.left,
    y: e.clientY - r.top,
    width: r.width,
    height: r.height,
  };
};

const targetAt = ({ x, y, width, height }: ReturnType<typeof position>) => {
  return buttonAt(game.mode, (x * view.width) / width, (y * view.height) / height, view);
};

screenEl.onpointermove = (e) => {
  if (game.mode === 'editor') return motion(e);
  if (needsRotation()) return;
  const point = position(e);

  if (game.pointers.has(e.pointerId)) {
    send('slide', e.pointerId, point.x, point.y);

    return;
  }

  if (e.pointerType === 'touch') return;
  send('hover', targetAt(point));
  screenEl.style.cursor = game.hover ? 'pointer' : 'default';
};

screenEl.onpointerleave = () => {
  send('hover', '');
};

screenEl.onpointerdown = (e) => {
  if (game.mode === 'editor') return press(e);
  if (needsRotation()) return;
  if (e.pointerType === 'touch') send('device', 'touch');
  if (e.isTrusted) screenEl.setPointerCapture(e.pointerId);
  const point = position(e);
  const contact =
    e.pointerType === 'touch' ? touchAt(point.x, point.y, point.width) : undefined;

  send('unlock');
  send('pointer', targetAt(point), e.pointerId, contact);
};

const lift = (e: PointerEvent) => {
  if (game.mode === 'editor') return release(e);
  send('lift', e.pointerId);
};

window.onpointerup = (e) => {
  if (game.mode === 'editor') return release(e);
  if (needsRotation()) return;
  // Touch and pen activate Web Audio on release, unlike a mouse press.
  if (e.pointerType !== 'mouse') send('unlock');

  // A fast flick may end before the browser delivers a move.
  if (game.pointers.get(e.pointerId)?.kind === 'swipe') {
    const { x, y } = position(e);

    send('slide', e.pointerId, x, y);
  }

  lift(e);
};

window.onpointercancel = screenEl.onlostpointercapture = lift;

window.onkeydown = (e) => {
  if (game.mode === 'editor') return editorKey(e);
  if (needsRotation() || e.metaKey || e.ctrlKey || e.altKey) return;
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
let rotating = false;
let last = 0,
  acc = 0;

const loop = (stamp: number) => {
  const elapsed = min(0.08, (stamp - last) / 1000);
  const pad = readPad();
  const rotate = needsRotation();

  if (rotate && !rotating) onBlur();
  rotating = rotate;

  if (pad || game.padKeys) {
    send('pad', pad, !rotate && document.hasFocus() && !document.hidden);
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
