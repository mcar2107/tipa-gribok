import { gold, H, ink, pal, round, sin, W, white } from '../constants.ts';
import { rules } from '../game/rules.ts';
import { game } from '../game/state.ts';

import { background, block, flower, ground, sign } from './background.ts';
import { bevel, blit, box, g, label, layer, oval, screenEl, view } from './canvas.ts';
import { gem } from './course.ts';
import { bonusIcon, coin, hero, hp, marioIdle, rival, sparkle } from './sprites.ts';

const letters = [
  [
    '1111111',
    '1111111',
    '1100000',
    '1100000',
    '1100000',
    '1100000',
    '1100000',
    '1100000',
    '1100000',
  ],
  [
    '1111110',
    '1111111',
    '1100011',
    '1100011',
    '1111111',
    '1111110',
    '1100000',
    '1100000',
    '1100000',
  ],
  [
    '1100011',
    '1100011',
    '1100111',
    '1101111',
    '1111111',
    '1111011',
    '1110011',
    '1100011',
    '1100011',
  ],
  [
    '1111111',
    '1111111',
    '1100000',
    '1111110',
    '1111111',
    '1100011',
    '1100011',
    '1111111',
    '1111110',
  ],
  [
    '0111110',
    '1111111',
    '1100011',
    '1100011',
    '1100011',
    '1100011',
    '1100011',
    '1111111',
    '0111110',
  ],
  [
    '1111111',
    '1111111',
    '0011100',
    '0011100',
    '0011100',
    '0011100',
    '0011100',
    '0011100',
    '0011100',
  ],
  [
    '1111111',
    '1111111',
    '1100011',
    '1100011',
    '1100011',
    '1100011',
    '1100011',
    '1100011',
    '1100011',
  ],
  [
    '0111110',
    '1111111',
    '1100011',
    '1100011',
    '1111111',
    '1111111',
    '1100011',
    '1100011',
    '1100011',
  ],
  [
    '1100011',
    '1100011',
    '1100110',
    '1101100',
    '1111000',
    '1101100',
    '1100110',
    '1100011',
    '1100011',
  ],
];
const logo = layer(438, 82, () => {
  const pts: [number, number, number, boolean][] = [];
  let x = 9;

  for (const i of [5, 2, 6, 7, 0, 1, 2, 3, 4, 8]) {
    if (i === 0) x += 14;
    const y = round(7 + 8 * ((x - 201) / 200) ** 2);

    letters[i].forEach((row, j) => {
      return [...row].forEach((v, k) => {
        if (+v) pts.push([x + k * 5, y + j * 5, j, letters[i][j - 1]?.[k] !== '1']);
      });
    });
    x += letters[i][0].length * 5 + 6;
  }

  for (const [r, dy, c] of [
    [5, 7, ink],
    [5, 0, ink],
    [3, 6, '#903045'],
    [3, 3, '#ce4630'],
    [2, 0, ink],
  ] as const)
    for (const [a, b] of pts) bevel(a - r, b - r + dy, 5 + 2 * r, 5 + 2 * r, c, 2);

  for (const [a, b, j, top] of pts) {
    box(
      a,
      b,
      5,
      5,
      [
        '#fff9b4',
        '#ffef75',
        '#ffe147',
        '#ffd626',
        '#ffca1b',
        '#ffbb17',
        '#ffa017',
        '#ff8b1a',
        '#ff7527',
      ][j]
    );
    if (top) box(a, b, 5, 2, white);
  }
});

const button = (x: number, y: number, w: number, s: string, id = 'go') => {
  y -= game.hover === id ? 2 : 0;
  bevel(x - w / 2 - 2, y - 2, w + 4, 37, ink, 5);
  bevel(x - w / 2, y, w, 33, '#881f3d', 4);
  bevel(x - w / 2, y, w, 29, '#f94a28', 4);
  box(x - w / 2 + 4, y, w - 8, 3, '#ffba52');
  box(x - w / 2 + 3, y + 3, w - 6, 3, '#ff7b37');
  box(x - w / 2 + 4, y + 25, w - 8, 3, '#de3027');
  box(x - w / 2 + 4, y + 3, 6, 2, white);
  label(s, x, y + 7, 2);
};

const icon = (x: number, y: number, what: 'sound' | 'pause' | 'music') => {
  x += view.width - W;
  bevel(x, y, 23, 22, ink, 4);
  bevel(x + 1, y + 1, 21, 18, game.hover === what ? '#725798' : '#383058', 3);

  if (what === 'music') {
    const c = game.musicOff || game.muted ? '#918499' : gold;

    box(x + 8, y + 6, 2, 8, c);
    box(x + 8, y + 5, 9, 3, c);
    box(x + 15, y + 6, 2, 7, c);
    oval(x + 7, y + 14, 2, 2, c);
    oval(x + 14, y + 13, 2, 2, c);
    if (game.musicOff || game.muted)
      for (let i = 0; i < 14; i++) box(x + 4 + i, y + 16 - i, 2, 2, pal.s);
  } else if (what === 'pause') {
    box(x + 7, y + 5, 3, 11, white);
    box(x + 13, y + 5, 3, 11, white);
  } else {
    box(x + 4, y + 9, 4, 5, white);
    for (let i = 0; i < 5; i++) box(x + 7 + i, y + 9 - i, 1, 5 + i * 2, white);

    if (game.muted) {
      for (let i = 0; i < 5; i++) {
        box(x + 14 + i, y + 9 + i, 1, 2, pal.s);
        box(x + 18 - i, y + 9 + i, 1, 2, pal.s);
      }
    } else {
      box(x + 14, y + 9, 1, 5, white);
      box(x + 17, y + 8, 1, 7, white);
      box(x + 16, y + 6, 1, 2, white);
      box(x + 16, y + 15, 1, 2, white);
    }
  }
};

const keycap = (x: number, y: number, s: string) => {
  const w = s.length * 6 + 9;

  bevel(x, y, w, 16, ink);
  bevel(x + 1, y, w - 2, 15, '#c69895');
  bevel(x + 1, y, w - 2, 12, white);
  label(s, x + w / 2, y + 3, 1, ink, 'center', false);
};

export const touchControls = () => {
  if (game.device !== 'touch') return;

  const scale = view.width / screenEl.clientWidth;

  for (const contact of game.pointers.values()) {
    const x = round(contact.x * scale);
    const y = round((contact.y * view.height) / screenEl.clientHeight);

    if (contact.kind === 'swipe' && contact.key) {
      const up = contact.key === 'TouchJump';

      label(up ? '↑' : '↓', x, y + round((up ? -44 : 44) * scale) - 7, 2, gold);
    }

    if (contact.kind !== 'stick') continue;
    const r = round(rules.touch.stickTravel * scale);
    const knob = round(r * 0.55);
    const cx = x + round(contact.offset * scale);

    oval(x, y, r + knob, r + knob, '#28193366');
    oval(x, y, r + knob - 2, r + knob - 2, '#392e6a66');
    if (contact.offset >= 0) label('←', x - r, y - 7, 2, white);
    if (contact.offset <= 0) label('→', x + r, y - 7, 2, white);

    oval(cx, y, knob + 2, knob + 2, ink);
    oval(cx, y, knob, knob, contact.key ? gold : pal.m);
    oval(cx, y - 2, knob - 2, knob - 2, contact.key ? pal.l : pal.i);
    if (contact.key)
      label(contact.offset < 0 ? '←' : '→', cx, y - 7, 2, ink, 'center', false);
  }
};

const touchHint = (y: number) => {
  if (game.mode !== 'title') return;

  if (view.height >= 500) {
    const top = y - 78;

    bevel(110, top, 292, 72, ink, 6);
    box(255, top + 10, 2, 52, pal.v);
    label('ДЖОЙСТИК', 183, top + 9, 2, gold);
    label('← ВЛЕВО', 183, top + 30, 2);
    label('→ ВПРАВО', 183, top + 49, 2);
    label('СВАЙПЫ', 329, top + 9, 2, gold);
    label('↑ ПРЫЖОК', 329, top + 30, 2);
    label('↓ НЫРОК', 329, top + 49, 2);

    return;
  }

  bevel(105, y - 5, 302, 26, ink, 5);
  label('СЛЕВА', 117, y + 4, 1, gold, 'left', false);
  label('← БЕГ →', 154, y + 4, 1, white, 'left', false);
  label('СПРАВА', 217, y + 4, 1, gold, 'left', false);
  label('СВАЙП ↑ ПРЫЖОК  ↓ НЫРОК', 260, y + 4, 1, white, 'left', false);
};

export const controls = () => {
  const y = view.height - 31;
  const wrap = view.width < 420;
  const pad = game.device === 'gamepad';

  g.save();
  g.translate(view.dx, 0);

  if (game.device === 'touch') {
    touchHint(y);
    g.restore();

    return;
  }

  if (wrap) {
    bevel(125, y - 25, 262, 46, ink, 5);
    g.translate(72, -20);
  } else bevel(55, y - 5, 402, 26, ink, 5);
  keycap(64, y, pad ? 'B' : '↓');
  label('ПАДЕНИЕ', 84, y + 4, 1, white, 'left', false);
  g.translate(38, 0);
  keycap(106, y, '←');
  keycap(123, y, '→');
  label('БЕГ', 144, y + 4, 1, white, 'left', false);
  keycap(180, y, pad ? 'A' : 'ПРОБЕЛ');
  label('ПРЫЖОК', pad ? 201 : 232, y + 4, 1, white, 'left', false);
  if (wrap) g.translate(-202, 20);
  keycap(pad ? 275 : 287, y, pad ? 'START' : 'ESC');
  label('ПАУЗА', 320, y + 4, 1, white, 'left', false);
  keycap(365, y, pad ? 'LB' : 'M');
  label('ЗВУК', pad ? 392 : 386, y + 4, 1, white, 'left', false);
  g.restore();
};

const titleBackground = () => {
  g.save();
  g.translate(0, view.top);
  background(0);
  ground(-3, 232, view.width + 6);
  g.restore();
};

export const rotatePrompt = () => {
  titleBackground();
  g.save();
  g.translate(round(view.width / 2), round(view.height / 2));
  bevel(-72, -96, 144, 78, ink, 9);
  bevel(-69, -93, 138, 70, white, 7);
  bevel(-64, -66, 3, 16, ink, 1);
  oval(62, -58, 4, 4, ink);
  oval(62, -58, 2, 2, white);
  bevel(-56, -89, 112, 62, ink, 4);
  bevel(-53, -86, 106, 56, '#66d7ff');
  box(-53, -39, 106, 9, '#39ae40');
  box(-53, -39, 106, 4, '#b8f846');
  hero(0, -39, 2, 1);
  coin(34, -60, null);
  sparkle(-35, -68, 2, white);
  label('ПОВЕРНИ ЭКРАН', 0, 6, 3, gold);
  label('ГОРИЗОНТАЛЬНО', 0, 39, 2);
  g.restore();
};

export const title = () => {
  titleBackground();
  g.save();
  g.translate(0, view.dy);
  for (const i of [0, 1, 2, 3]) block(i * 24 - 11, 149, i === 2);
  for (const i of [0, 1, 2, 3]) block(view.width - 83 + i * 24, 149, i === 1);
  for (const i of [0, 1, 2])
    for (const x of [1, -1])
      coin(
        x > 0 ? 13 + 24 * i : view.width - 13 - 24 * i,
        129 + sin(game.clock * 4 + i) * 2,
        game.clock + i * 0.12
      );
  button(view.dx + 256, 137, 134, '▶ ИГРАТЬ');
  const y = game.hover === 'edit' ? 178 : 180;

  bevel(view.dx + 187, y - 2, 138, 31, ink, 4);
  bevel(view.dx + 189, y, 134, 27, '#392e6a', 3);
  bevel(view.dx + 189, y, 134, 23, '#6553aa', 3);
  box(view.dx + 192, y, 128, 2, pal.m);
  label('РЕДАКТОР', view.dx + 256, y + 5, 2);
  g.restore();
  g.save();
  g.translate(view.dx, view.top);
  for (const [x, h] of [
    [8, 17],
    [26, 11],
    [87, 12],
    [173, 17],
    [188, 10],
    [324, 14],
    [339, 9],
    [472, 16],
    [489, 10],
    [502, 20],
  ])
    flower(x, 232, h, x % 2 ? white : '#ff7694');
  if (view.width >= 408) sign(438, 232);
  oval(126, 232, 23, 3, '#217b43');
  oval(386, 232, 22, 3, '#217b43');
  hero(126, 232, 2, 1);
  rival(386, 232, 2);
  arrow(126, 171 + round(sin(game.clock * 5) * 2));
  g.restore();
  g.save();
  const stacked = view.width < 460;
  const bob = round(sin(game.clock * 2) * 2);

  g.translate(view.dx, round(view.dy * 0.6) - (stacked ? 19 : 0));
  if (stacked) {
    const split = 174;

    g.drawImage(logo, 0, 0, split, 82, 169, 18 + bob, split, 82);
    g.drawImage(logo, split, 0, 264, 82, 124, 88 + bob, 264, 82);
  } else blit(logo, 37, 35 + bob);
  for (const [x, y] of [
    [28, 78],
    [111, 111],
    [358, 36],
    [482, 56],
    [396, 113],
    [157, 39],
  ])
    sparkle(x, y + bob, 1 + Number(sin(game.clock * 4 + x) > 0.15));
  g.restore();
  controls();

  if (game.best) {
    coin(21, 21, null);
    label('РЕКОРД ' + game.best, 34, 17, 1, white, 'left');
  }

  icon(446, 10, 'music');
  icon(477, 10, 'sound');
};

export const arrow = (x: number, y: number) => {
  for (let i = 0; i < 8; i++) box(x - 8 + i, y + i, 17 - i * 2, 2, ink);
  for (let i = 0; i < 5; i++) box(x - 5 + i, y + 1 + i, 11 - i * 2, 1, gold);
};

export const hud = (left: number) => {
  bevel(11, 10, 119, 23, ink, 4);
  for (let i = 0; i < rules.lives; i++) hp(16 + i * 19, 14, i < game.lives);
  coin(84, 21, null);
  label(String(game.coins).padStart(2, '0'), 94, 14, 2, white, 'left', false);

  g.save();
  if (view.width < W && view.height >= H) g.translate(49, 30);

  if (game.player.shield) {
    bonusIcon(142, 21, 'shield');
    label(String(game.player.shield), 153, 18);
  }

  if (game.player.wings) {
    bonusIcon(169, 21, 'wings');
    label(String(Math.ceil(game.player.wings)), 185, 18);
  }

  g.restore();
  g.save();
  if (view.width < W) g.translate(-191, 30);
  else g.translate(view.dx, 0);
  bevel(202, 10, 108, 23, ink, 4);
  label(
    game.custom ? 'ТЕСТ' : 'МИР ' + (game.stage + 1),
    211,
    18,
    1,
    white,
    'left',
    false
  );
  g.drawImage(marioIdle, 0, 0, 15, 14, 255, 14, 15, 14);
  label(
    game.enemies.length - left + '/' + game.enemies.length,
    290,
    18,
    1,
    gold,
    'center',
    false
  );
  gem(326, 21);
  label(game.found + '/' + game.jewels.length, 349, 18, 1, white);
  g.restore();
  label(String(game.score).padStart(6, '0'), view.width - 77, 14, 2, white, 'right');
  icon(446, 10, 'sound');
  icon(477, 10, 'pause');
};

export const banner = (s: string, y: number, col = white) => {
  const w = s.length * 6 + 17;
  let x = view.dx + 256;

  if (view.width < W) {
    if (view.height < H) x = view.width - 11 - w / 2;
    else y += 30;
  }

  bevel(x - w / 2, y, w, 21, ink, 4);
  label(s, x, y + 7, 1, col, 'center', false);
};

const prompts = {
  pause: ['ПАУЗА', 'ПРОДОЛЖИТЬ'],
  lost: ['УПС!', 'ЕЩЁ РАЗ'],
  clear: ['МИР ПРОЙДЕН', 'ДАЛЬШЕ'],
  win: ['ПОБЕДА!', 'СНАЧАЛА'],
};

export const overlay = () => {
  if (game.mode === 'title' || game.mode === 'play' || game.mode === 'editor') return;
  box(0, 0, view.width, view.height, 'rgba(22,13,53,.48)');

  if (game.mode === 'pause') {
    icon(446, 10, 'music');
    icon(477, 10, 'sound');
  }

  g.save();
  g.translate(view.dx, view.dy);
  // Leave the music and sound buttons outside the panel on small phones.
  const inset = view.height < H && view.width < 440 ? 30 : 0;

  bevel(110 + inset, 53, 292 - 2 * inset, 186, ink, 8);
  bevel(113 + inset, 56, 286 - 2 * inset, 177, '#f59a4c', 7);
  bevel(115 + inset, 58, 282 - 2 * inset, 172, '#fff1a7', 6);
  bevel(118 + inset, 61, 276 - 2 * inset, 166, '#392751', 5);
  const [heading, action] =
    game.custom && game.mode !== 'pause'
      ? [game.mode === 'win' ? 'ПРОЙДЕНО!' : 'УПС!', 'В РЕДАКТОР']
      : prompts[game.mode];

  label(heading, 256, 80, 3, gold);
  label(
    game.mode === 'pause' ? game.level.name : 'СЧЁТ ' + game.score,
    256,
    117,
    2,
    white
  );
  const pad = game.device === 'gamepad';
  const touch = game.device === 'touch';

  button(256, 151, 174, (pad ? 'A ' : '▶ ') + action);
  if (game.mode === 'pause') {
    label(
      (pad ? 'RB  ' : touch ? '' : 'N  ') + 'МУЗЫКА ' + (game.musicOff ? 'ВЫКЛ' : 'ВКЛ'),
      256,
      140,
      1,
      game.hover === 'music' ? gold : white
    );
    label(
      (pad ? 'X  ' : touch ? '' : 'R  ') + 'ЗАНОВО',
      199,
      202,
      1,
      game.hover === 'restart' ? gold : white
    );
    label(
      (pad ? 'Y  ' : touch || !game.custom ? '' : 'Q  ') +
        (game.custom ? 'В РЕДАКТОР' : 'В МЕНЮ'),
      324,
      202,
      1,
      game.hover === 'quit' ? gold : white
    );
  } else label(game.custom ? 'ПРОБНЫЙ ЗАБЕГ' : 'РЕКОРД ' + game.best, 256, 203, 1, gold);
  g.restore();
};
