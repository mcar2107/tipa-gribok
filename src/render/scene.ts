import { syncTrack } from '../audio.ts';
import { abs, cos, gold, pal, round, sin, white } from '../constants.ts';
import { game } from '../game/state.ts';

import { background, block, flower, ground, river, scenery, sign } from './background.ts';
import { box, g, label, oval } from './canvas.ts';
import { drawCourse, gate } from './course.ts';
import { bonusIcon, coin, hero, hp, rival, sparkle } from './sprites.ts';
import { arrow, banner, controls, hud, overlay, title } from './ui.ts';
let lastStage = -1;

const scene = () => {
  const left = game.enemies.filter((b) => {
      return b.hp;
    }),
    closed = left.length > 0;

  background(game.camera);
  river();
  g.save();
  g.translate(
    -round(game.camera) + (game.shake ? round(sin(game.time * 70) * 2) : 0),
    game.shake ? round(sin(game.time * 104) * 2) : 0
  );

  for (const [a, b, y] of game.level.land) {
    ground(a, y, b - a);

    for (let x = a + 21; x < b - 12; x += 83) {
      if (x < game.camera - 10 || x > game.camera + 522) continue;
      flower(x, y, 12 + round(5 * sin(x)), x % 3 ? white : '#ff8092');
      if (x % 2) flower(x + 12, y, 9, '#ff8092');
    }
  }

  drawCourse();
  sign(102, game.level.land[0][2]);
  gate(game.worldWidth - 47, game.level.land[game.level.land.length - 1][2], !closed);

  for (const row of game.ledges) {
    const { left: a, right: b, top: y } = row;

    for (let x = a, i = 0; x < b; x += 24, i++) {
      const dy = i === row.hit ? round(5 * sin((Math.PI * row.bump) / 0.16)) : 0;

      block(x, y - dy, i === 1 ? (row.used ? 2 : 1) : 0);
    }
  }

  for (const r of game.prizes) {
    sparkle(r.x + 8, r.y - 6, 1);
    bonusIcon(r.x, r.y, r.kind);
  }

  for (const c of game.tokens)
    if (!c.got && abs(c.x - game.camera - 256) < 268)
      coin(c.x, c.y + 2 * sin(game.clock * 4 + c.x * 0.05), game.clock + c.x * 0.009);

  for (const b of left) {
    if (abs(b.x - game.camera - 256) > 293) continue;
    oval(b.x, b.y, 9 * b.z, 2, '#27703f');

    if (b.z === 2) {
      if (b.charge > 2.8) label('!', b.x, b.y - 99, 2, gold);
      for (let i = 0; i < 3; i++) hp(round(b.x) + i * 18 - 26, b.y - 76, i < b.hp);
    }

    if (!b.hit || round(b.hit * 24) % 2)
      rival(round(b.x), b.y, b.z, Math.sign(b.v), game.clock);
  }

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
  for (const a of game.particles) box(a.x, a.y, 3, 3, a.c);
  for (const a of game.pops) label(a.s, a.x, a.y, 1, a.c);
  g.restore();
  hud(left.length);
  if (
    closed &&
    game.player.x > game.worldWidth - 245 &&
    left.every((b) => {
      return b.x < game.player.x - 55;
    })
  )
    banner('← ОСТАЛОСЬ СОПЕРНИКОВ: ' + left.length, 49, gold);
  else if (!closed) banner('ВОРОТА ОТКРЫТЫ!  →', 49, gold);
  else if (
    game.stage === 0 &&
    game.player.x > 303 &&
    game.player.x < 478 &&
    !game.ledges[0].used
  )
    banner('УДАРЬ ЗОЛОТОЙ БЛОК СНИЗУ!', 49, gold);
  else if (game.time < 6 && game.player.x < 322)
    banner(game.stage === 0 ? 'ПРЫГАЙ НА КЕПКУ МАРИО!' : game.level.name, 49);
  else if (game.stage === 0 && game.player.x > 550 && game.player.x < 830)
    banner('ТРИ КРИСТАЛЛА ДАЮТ ЩИТ', 45);
  else if (game.stage === 0 && game.player.x > 1380 && game.player.x < 1540)
    banner('БЕГИ ПО ГРИБУ  →', 45);
  else if (game.stage === 1 && game.player.x > 315 && game.player.x < 620)
    banner('ПРЫГАЙ НА ПЛАТФОРМУ!', 45);
  else if (game.stage === 2 && game.player.x > 315 && game.player.x < 615)
    banner('МОСТ РУШИТСЯ! БЕГИ!', 45);
  else if (game.stage === 2 && game.player.x > 1190 && game.player.x < 1300)
    banner('ПРЫЖОК НА СТУПЕНЬ!', 45);
  else if (game.player.x > 1896 && game.boss?.hp && game.boss.charge > 2.8)
    banner('ПЕРЕПРЫГНИ ОГОНЬ!', 45, gold);
  else if (game.player.x > 1896 && game.boss?.hp)
    banner(
      ['', 'ЕЩЁ ОДИН ПРЫЖОК!', 'ЕЩЁ ДВА ПРЫЖКА!', 'ТРИ ПРЫЖКА НА МАРИО!'][game.boss.hp],
      49
    );
  if (game.stage === 0 && game.time < 10 && game.player.x < 360) controls(257);
  if (game.mode !== 'play') overlay();
};

export const draw = () => {
  if (lastStage !== game.stage) {
    scenery();
    lastStage = game.stage;
  }

  syncTrack();
  if (game.mode === 'title') title();
  else scene();
};
