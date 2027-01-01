import { gold, ink, round, sin, white } from '../constants.ts';
import { rules } from '../game/rules.ts';
import { game } from '../game/state.ts';

import { bevel, box, label, oval, view } from './canvas.ts';
import { sparkle } from './sprites.ts';

export const gem = (x: number, y: number) => {
  const tint = ['#162347', '#d9ffff', '#26ebff', '#078be8', '#2754a5'];
  const shape = [
    '   00000   ',
    '  0111220  ',
    ' 012222230 ',
    '01112222230',
    '02212333340',
    ' 022233340 ',
    '  0223340  ',
    '   02340   ',
    '    030    ',
    '     0     ',
  ];

  shape.forEach((s, j) => {
    for (let i = 0; i < s.length; i++)
      if (s[i] !== ' ') box(x - 10 + i * 2, y - 10 + 2 * j, 2, 2, tint[Number(s[i])]);
  });
};

export const drawCourse = (camera: number) => {
  for (const s of game.pads) {
    const x = s.x,
      y = s.y - rules.spring.height + round((5 * s.t) / rules.spring.cooldown);

    bevel(x - 8, y, 16, 13, ink);
    box(x - 5, y, 10, 11, '#ffdfac');
    bevel(x - 19, y - 2, 38, 11, ink, 4);
    bevel(x - 17, y, 34, 7, '#cd2160', 3);
    box(x - 13, y, 26, 4, '#ff6481');
    for (const i of [-12, 0, 12]) box(x + i - 2, y + 1, 5, 3, white);
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 5; i++)
        box(x - i, y - 19 - j * 6 + i + round(2 * sin(game.time * 4)), 2 * i + 2, 1, ink);
    sparkle(x, y - 15 + round(2 * sin(game.time * 4)), 1, gold);
  }

  for (const r of game.rafts) {
    const x = round(r.x),
      w = r.w,
      y = r.y,
      l = x - w / 2;

    if (l > camera + view.width + 15 || l + w < camera - 15) continue;

    if (r.kind === 'bridge') {
      if (r.t >= rules.raft.collapse) {
        if (r.t < 1.15)
          for (let j = 0; j < 4; j++)
            bevel(
              l + 13 * j,
              y + round((r.t - rules.raft.collapse) ** 2 * 530) + j * 2,
              11,
              9,
              '#af667d'
            );
        else for (let j = 0; j < w; j += 7) box(l + j, y, 4, 1, '#eeb4fc');
        continue;
      }

      const dy = r.t ? round(sin(r.t * 67) * 2) : 0;

      bevel(l, y + dy, w, 14, ink);

      for (let i = 0; i < 3; i++) {
        const a = l + 2 + round(((w - 3) * i) / 3);

        bevel(a, y + dy + 1, 16, 11, r.t ? '#f35153' : '#8055a7');
        box(a + 1, y + dy + 1, 14, 3, r.t ? '#ffd962' : '#e9b8ff');
        for (let k = 0; k < 4; k++)
          box(a + 6 + (k % 2) * 2, y + dy + 2 + 2 * k, 2, 3, ink);
      }
    } else if (r.kind === 'balloon') {
      for (const d of [-1, 1]) {
        const a = x + d * (w / 2 - 6);

        box(a - 1, y - 27, 2, 30, '#87375a');
        oval(a, y - 35, 13, 17, ink);
        oval(a, y - 36, 11, 15, '#cf3152');
        oval(a - 4, y - 39, 6, 11, '#ff6655');
        oval(a - 5, y - 42, 3, 5, white);
        box(a - 10, y - 32, 21, 3, '#ffcc37');
        box(a - 3, y - 21, 7, 5, ink);
      }

      bevel(l, y, w, 14, ink);
      box(l + 2, y + 2, w - 4, 9, '#bc5331');
      box(l + 2, y + 1, w - 4, 3, '#ffdc75');
      for (let j = 6; j < w - 4; j += 12) box(l + j, y + 5, 4, 4, '#fc9a42');
      label('←  →', x, y + 4, 1, white);
    } else {
      bevel(l, y, w, 12, ink, 4);
      bevel(l + 2, y + 2, w - 4, 8, '#30975e', 3);
      box(l + 5, y + 1, w - 10, 4, '#c5f859');
      for (let i = 10; i < w - 8; i += 14) box(l + i, y + 5, 7, 2, '#7bd534');
    }
  }

  for (const j of game.jewels)
    if (!j.got) {
      const y = j.y + round(2 * sin(game.time * 4 + j.x));

      gem(j.x, y);
      if (sin(game.time * 5 + j.x) > 0) sparkle(j.x + 10, y - 8, 1);
    }

  for (const s of game.shockwaves) {
    for (let i = 3; i >= 0; i--)
      oval(s.x - i * Math.sign(s.v) * 4, s.y, 7 - i, 7 - i, i ? '#ff6328' : ink);
    oval(s.x, s.y, 6, 6, '#ff4f18');
    oval(s.x, s.y - 1, 4, 4, gold);
    box(s.x - 1, s.y - 3, 3, 4, white);
  }
};

export const gate = (x: number, y: number, open: boolean) => {
  const c = open ? gold : '#978ba6';

  bevel(x - 23, y - 63, 46, 63, ink, 6);
  bevel(x - 21, y - 61, 42, 61, c, 5);
  bevel(x - 17, y - 57, 34, 57, ink, 4);
  bevel(x - 15, y - 55, 30, 55, open ? '#45efe2' : '#614666', 4);
  for (let i = -1; i <= 1; i++)
    box(x + i * 9 - 2, y - 51, 4, 51, open ? '#99fff0' : '#392b4c');

  if (open) {
    for (let i = 0; i < 6; i++)
      sparkle(
        x + sin(game.clock * 3 + 7 * i) * 12,
        y - ((game.clock * 32 + 23 * i) % 48) - 4,
        1
      );
  } else {
    bevel(x - 6, y - 39, 12, 12, ink);
    bevel(x - 4, y - 37, 8, 9, c);
    box(x - 2, y - 35, 4, 7, ink);
    bevel(x - 9, y - 32, 18, 13, ink);
    bevel(x - 7, y - 30, 14, 9, gold);
    box(x - 1, y - 28, 3, 6, ink);
  }

  bevel(x - 11, y - 73, 22, 22, ink, 5);
  bevel(x - 9, y - 71, 18, 18, c, 4);
  sparkle(x, y - 62, 2, white);
};
