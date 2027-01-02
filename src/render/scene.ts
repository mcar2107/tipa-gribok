import { abs, cos, gold, pal, round, sin, white } from '../constants.ts';
import { drawGuides, editorView, syncEditor } from '../editor/editor.ts';
import { currentHint } from '../game/hints.ts';
import { send } from '../game/machine.ts';
import { rules } from '../game/rules.ts';
import { game } from '../game/state.ts';
import type { Enemy, Level, Mode } from '../game/types.ts';
import { cameraLeft, cameraLift } from '../viewport.ts';

import { background, block, flower, ground, river, scenery, sign } from './background.ts';
import { box, fitCanvas, g, label, needsRotation, oval, view } from './canvas.ts';
import { drawCourse, gate } from './course.ts';
import { bonusIcon, coin, hero, hp, rival, sparkle } from './sprites.ts';
import {
  arrow,
  banner,
  controls,
  hud,
  overlay,
  rotatePrompt,
  title,
  touchControls,
} from './ui.ts';

const terrain = (camera: number) => {
  for (const [a, b, y] of game.level.land) {
    ground(a, y, b - a);

    for (let x = a + 21; x < b - 12; x += 83) {
      if (x < camera - 10 || x > camera + view.width + 10) continue;
      flower(x, y, 12 + round(5 * sin(x)), x % 3 ? white : '#ff8092');
      if (x % 2) flower(x + 12, y, 9, '#ff8092');
    }
  }
};

const landmarks = (_camera: number, left: Enemy[]) => {
  sign(102, game.level.land[0][2]);
  gate(game.gateX, game.level.land[game.level.land.length - 1][2], !left.length);
};

const blocks = () => {
  for (const row of game.ledges) {
    const { left: a, right: b, top: y } = row;

    for (let x = a, i = 0; x < b; x += rules.brick.size, i++) {
      const dy =
        i === row.hit ? round(5 * sin((Math.PI * row.bump) / rules.brick.bump)) : 0;

      block(x, y - dy, i === rules.brick.bonusIndex ? (row.used ? 2 : 1) : 0);
    }
  }
};

const pickups = (camera: number) => {
  for (const r of game.prizes) {
    sparkle(r.x + 8, r.y - 6, 1);
    bonusIcon(r.x, r.y, r.kind);
  }

  for (const c of game.tokens)
    if (!c.got && c.x > camera - 12 && c.x < camera + view.width + 12)
      coin(c.x, c.y + 2 * sin(game.clock * 4 + c.x * 0.05), game.clock + c.x * 0.009);
};

const opponents = (camera: number, left: Enemy[]) => {
  for (const b of left) {
    if (b.x < camera - 37 || b.x > camera + view.width + 37) continue;
    if (b.on) oval(b.x, b.y, 9 * b.z, 2, '#27703f');
    else if (game.mode === 'editor') label('↓', b.x, b.y + 4, 2, gold);

    if (b.arena) {
      if (b.charge > b.arena.attack[1]) label('!', b.x, b.y - 99, 2, gold);
      for (let i = 0; i < b.maxHp; i++)
        hp(round(b.x) + i * 18 - (b.maxHp - 1) * 9 - 8, b.y - 76, i < b.hp);
    }

    if (!b.hit || round(b.hit * 24) % 2)
      rival(round(b.x), b.y, b.z, Math.sign(b.v), game.clock);
  }
};

const player = () => {
  if (game.player.diving) {
    for (let i = -1; i <= 1; i++) {
      const len = 6 + round(4 * sin(game.time * 50 + i * 4));

      box(game.player.x + i * 8 - 1, game.player.y - 27 - len, 2, len, white);
      box(game.player.x + i * 8 - 1, game.player.y - 28 - len, 2, 2, gold);
    }
  }

  if (game.player.on) oval(game.player.x, game.player.y, 11, 2, '#27703f');

  if (game.player.shield) {
    g.save();
    g.globalAlpha = 0.3;
    oval(game.player.x, game.player.y - 12, 16, 16, '#7effff');
    g.restore();
    for (let i = 0; i < 32; i++)
      box(
        game.player.x + 16 * cos(i * 0.196 + game.clock) - 1,
        game.player.y - 12 + 16 * sin(i * 0.196 + game.clock),
        2,
        1,
        i % 4 ? pal.a : white
      );
  }

  if (game.player.wings) {
    for (const i of [-1, 1])
      sparkle(
        game.player.x + i * 13,
        game.player.y - 4 + 2 * sin(game.clock * 8),
        1,
        gold
      );
  }

  if (!game.player.inv || round(game.player.inv * 15) % 3)
    hero(
      round(game.player.x),
      round(game.player.y),
      1,
      game.player.face,
      abs(game.player.vx) > 10,
      !game.player.on
    );
  if (game.time < 3 && game.player.x < 105)
    arrow(game.player.x, game.player.y - 41 + 2 * sin(game.clock * 5));
};

const particles = () => {
  for (const a of game.particles) box(a.x, a.y, 3, 3, a.c);
  for (const a of game.pops) label(a.s, a.x, a.y, 1, a.c);
};

const worldLayers = [
  terrain,
  drawCourse,
  landmarks,
  blocks,
  pickups,
  opponents,
  player,
  particles,
];

const scene = () => {
  const left = game.remaining;
  const { tutorial } = game.level;
  const camera =
    game.mode === 'editor'
      ? editorView()
      : cameraLeft(game.camera, game.player.x, game.worldWidth, view.width);

  g.save();
  g.translate(0, view.top);
  background(camera);
  g.translate(0, cameraLift(view, game.player.y));
  river();
  g.translate(
    -camera + (game.shake ? round(sin(game.time * 70) * 2) : 0),
    game.shake ? round(sin(game.time * 104) * 2) : 0
  );
  for (const layer of worldLayers) layer(camera, left);
  g.restore();
  if (game.mode === 'editor') return drawGuides();
  hud(left.length);

  const hint = currentHint(left);

  if (hint) banner(hint[0], hint[1], hint[2] ? gold : white);
  if (tutorial && game.time < tutorial[0] && game.player.x < tutorial[1]) controls();
};

const screens: Record<Mode, (() => void)[]> = {
  title: [title],
  editor: [scene],
  play: [scene, touchControls],
  pause: [scene, overlay],
  lost: [scene, overlay],
  win: [scene, overlay],
  clear: [scene, overlay],
};

let lastScenery: Level['scenery'] | undefined;

export const draw = () => {
  syncEditor();

  if (fitCanvas(game.mode) || lastScenery !== game.level.scenery) {
    scenery();
    lastScenery = game.level.scenery;
  }

  send('sync');
  if (game.mode !== 'editor' && needsRotation()) return rotatePrompt();
  for (const layer of screens[game.mode]) layer();
};
