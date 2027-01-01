import { send } from './game/machine.ts';
import { rules } from './game/rules.ts';
import { buttonAt } from './game/screens.ts';
import { game } from './game/state.ts';
import { screenEl, view } from './render/canvas.ts';
import { draw } from './render/scene.ts';
import { setMusic } from './audio.ts';
import { min } from './constants.ts';
import { tracks } from './soundtrack.ts';

const actionAt = (e: PointerEvent) => {
  const r = screenEl.getBoundingClientRect(),
    x = ((e.clientX - r.left) * view.width) / r.width,
    y = ((e.clientY - r.top) * view.height) / r.height;

  return buttonAt(game.mode, x, y, view);
};

screenEl.onpointermove = (e) => {
  send('hover', actionAt(e));
  screenEl.style.cursor = game.hover ? 'pointer' : 'default';
};

screenEl.onpointerleave = () => {
  send('hover', '');
};

screenEl.onpointerdown = (e) => {
  send('unlock');
  send('pointer', actionAt(e));
};

window.onpointerup = () => {
  send('up', 'Space');
};

window.onkeydown = (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  e.preventDefault();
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

document.onvisibilitychange = () => {
  if (document.hidden) onBlur();
};

let frame: number;
let last = 0,
  acc = 0;

const loop = (stamp: number) => {
  const elapsed = min(0.08, (stamp - last) / 1000);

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
