import { abs, ink, marioHeight, pal, round, sin, white } from '../constants.ts';
import { game } from '../game/state.ts';
import type { Bonus } from '../game/types.ts';

import { bevel, blit, box, g, layer } from './canvas.ts';
const cap = [
  '        kkkkkkkk        ',
  '      kkroooooorkk      ',
  '    kkorwwwoorrwwwkk    ',
  '   koohhwwrrrrrwwwwrk   ',
  '  koohhwwprrrrrrppprrk  ',
  '  krrrrrrrrrwwrrrrrrdk  ',
  ' krwwwrrrrrwhhwrrrrrdkk ',
  ' kwwwwrrrrrwwwwrrwwwrdk ',
  'krwwwprrrrrrpprrrwwwrdkk',
  'krrrrrrrddddddddrrrrrddk',
  'kdrdddkkkppppppkkkkddrdk',
  ' kddkkpwwwwwwwwwwwpkddk ',
  '  kkkpwwwwkwwwwkwwwpkk  ',
  '    kpwwwwkwwwwkwwwpk   ',
  '    kpwsswwwwwwwwsspk   ',
  '     kppwwwkwwkwwwpk    ',
  '      kbpppwwwpppbk     ',
  '       kkaaaaaaakk      ',
  '      kwktteaaatkwk     ',
  '      kpkwpppppwkpk     ',
  '       kkbbbbbbbkk      ',
];
// Each character is one 64×64 cell from the supplied PNG, without transparent margins.
const marioColors: Record<string, string> = {
  '#': '#000000',
  A: '#a10000',
  B: '#c44757',
  C: '#faf449',
  D: '#c40034',
  E: '#aba11c',
  F: '#faefaa',
  G: '#f7a080',
  H: '#f7f7f7',
  I: '#f0f0f0',
  J: '#f7d5be',
  K: '#825200',
  L: '#0043a8',
  M: '#0087e0',
  N: '#91e2ff',
  O: '#854700',
};
const marioPixels = [
  '.......AAAAA...',
  '.....AABBCBBA..',
  '....ABBDECFDA..',
  '...ABDD#######.',
  '..ABD##########',
  '.ADD###########',
  '.ADD##GHIGIH##.',
  '.GJ##GGH#J#H...',
  'GKJ##GJH#J#HJK.',
  'GKG###JJGGJJJK.',
  '.GGG#JJ#KGGGGK.',
  '.##GGG#########',
  '..##GGJJ######.',
  '...#KGGGGGGGK..',
  '....ADDAAKKK...',
  '...ABBADKIIIK..',
  '..ADBBBKIIIIIK.',
  '..ADDBBKIIIIIK.',
  '..LADDBDKIIIK..',
  '..LLADDAAKKK...',
  '..LMLAAANNNML..',
  '..LMMMNNNNNML..',
  '...LMMMNNLML...',
  '...LMMMMMLML...',
  '....LLLLLLL....',
  '....OOOO#O#....',
  '....#OOOC#C#...',
  '....########...',
];
const marioStride = [
  '..LMMMMMLMML...',
  '.LMMMLLLLMMML..',
  '.LLLL#..#LLLL..',
  '.#OOO#..#OOOC#.',
  '..#OOC#.######.',
  '...####........',
];
const marioStep = [
  '...LMMMNNLML...',
  '...LMMMMLLML...',
  '..#LLLLLLL#....',
  '.#OOC#.#OOO#...',
  '..###..#OOOC#..',
  '.......######..',
];

const marioFrame = (rows: string[]) => {
  return layer(15, 28, () => {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const c = marioColors[row[i]];

        if (c) box(i, j, 1, 1, c);
      }
    });
  });
};

export const marioIdle = marioFrame(marioPixels);
const marioWalk = [
  marioIdle,
  marioFrame([...marioPixels.slice(0, 22), ...marioStep]),
  marioFrame([...marioPixels.slice(0, 22), ...marioStride]),
  marioFrame([...marioPixels.slice(0, 22), ...marioStep]),
];

const sprite = (rows: string[], x: number, y: number, z: number, flip = false) => {
  for (let j = 0; j < rows.length; j++) {
    const line = rows[j];

    for (let i = 0; i < line.length; i++) {
      const c = pal[line[i]];

      if (c) box(x + (flip ? 23 - i : i) * z, y + j * z, z, z, c);
    }
  }
};

const shoes = (x: number, y: number, z: number, phase: number, col: string) => {
  for (const i of [-1, 1]) {
    const dx = x + i * (4 + abs(phase) * 2) * z - 3 * z,
      dy = y - 4 * z - (phase * i > 0 ? 2 : 0) * z;

    bevel(dx, dy, 7 * z, 4 * z, ink, z);
    box(dx + z, dy + z, 5 * z, 2 * z, col);
    box(dx + 2 * z, dy + z, 2 * z, z, pal.p);
  }
};

export const hero = (
  x: number,
  y: number,
  z = 1,
  facing = 1,
  run: boolean = false,
  air = false,
  t = game.clock
) => {
  const bob = air ? 0 : run ? round(sin(t * 20)) : round(sin(t * 4) * 0.6),
    by = y - 23 * z + bob * z;

  shoes(x, y, z, air ? 1 : run ? Math.sign(sin(t * 20)) : 0, pal.n);
  const dx = x - (facing > 0 ? 13 : -3) * z,
    dy = by + (16 + round(sin(t * 8))) * z;

  bevel(dx, dy, 10 * z, 4 * z, ink, z);
  box(dx + z, dy + z, 8 * z, 2 * z, pal.a);
  sprite(cap, x - 12 * z, by, z, facing < 0);
  if (t % 4 > 3.85)
    for (const i of [10, 15])
      box(x + ((facing < 0 ? 23 - i : i) - 12) * z, by + 12 * z, z, z, pal.w);
};

export const rival = (x: number, y: number, z = 1, facing = -1, t = game.clock) => {
  const frame = game.mode === 'title' ? marioIdle : marioWalk[Math.floor(t * 11) % 4];

  g.save();
  g.translate(x, y);
  g.scale(facing * z, z);
  blit(frame, -7, -marioHeight);
  g.restore();
};

export const sparkle = (x: number, y: number, z = 1, c = white) => {
  box(x - z + 1, y - 3 * z, z * 2 - 1, 6 * z + 1, c);
  box(x - 3 * z, y - z + 1, 6 * z + 1, 2 * z - 1, c);
  box(x - z, y - z, 2 * z + 1, 2 * z + 1, c);
};

export const coin = (x: number, y: number, t: number | null, z = 1) => {
  const w = t === null ? 5 : [5, 5, 5, 4, 2, 1, 2, 4][Math.floor(t * 9) % 8];

  g.save();
  g.translate(round(x), round(y));
  g.scale(z, z);
  bevel(-w - 1, -8, w * 2 + 3, 17, '#713036', 3);
  bevel(-w, -7, w * 2 + 1, 15, '#ff8e13', 2);
  bevel(-w, -7, w * 2, 13, '#ffe43a', 2);

  if (w > 2) {
    bevel(-w + 2, -5, w * 2 - 3, 10, '#ea790d', 1);
    box(-w + 3, -4, w * 2 - 5, 8, '#ffbf11');
    box(0, -3, 1, 6, '#fff081');
    box(-w + 1, -5, 2, 3, white);
    box(-w + 2, -6, 3, 1, white);
  }

  g.restore();
};

const heart = [
  ' kk  kk ',
  'krrkkrrk',
  'kwrrrrrk',
  'krrrrrdk',
  ' krrrdk ',
  '  krdk  ',
  '   kk   ',
];

export const hp = (x: number, y: number, lit: boolean) => {
  sprite(
    lit
      ? heart
      : heart.map((s) => {
          return s.replace(/[rdw]/g, 'v');
        }),
    x,
    y,
    2
  );
};

export const bonusIcon = (x: number, y: number, kind: Bonus) => {
  const rows =
    kind === 'shield'
      ? [
          '     kk     ',
          '   kkwwkk   ',
          ' kkwwhhwwkk ',
          ' kwhaaaahwk ',
          ' kwahaaatwk ',
          ' kwaaaattwk ',
          ' kwaaatttwk ',
          '  kwatttwk  ',
          '  kwwttwwk  ',
          '   kwwwwk   ',
          '    kwwk    ',
          '     kk     ',
        ]
      : [
          '        kk  ',
          '     kkkwk  ',
          '   kkwllwk  ',
          ' kkwwlllwk  ',
          ' kwllllwkk  ',
          ' kwwwwwwk   ',
          '  kwllwk    ',
          ' kkwwwkk    ',
          ' kyyekk     ',
          'kyyekk      ',
          'keekk       ',
          ' kk         ',
        ];

  sprite(rows, round(x) - 6, round(y) - 6, 1);
};
