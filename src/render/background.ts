import { abs, cos, gold, ink, max, min, round, sin, W, white } from '../constants.ts';
import { game } from '../game/state.ts';

import { bevel, blit, box, g, layer, oval, seed, view } from './canvas.ts';
import { sparkle } from './sprites.ts';

const palettes = {
  meadow: [
    '#3284f7',
    '#66d7ff',
    '#fffdc3',
    '#fffef2',
    '#c2eaff',
    '#94cdf9',
    '#78c9e9',
    '#4eaddd',
    '#b7f1ee',
    '#52c3a1',
    '#259ca1',
    '#a1eb62',
    '#5ace58',
    '#208556',
    '#b8f846',
    '#70d635',
    '#39ae40',
  ],
  canyon: [
    '#9551c3',
    '#ff9472',
    '#ffe997',
    '#fff4c3',
    '#ffc898',
    '#ec8c8d',
    '#ce81aa',
    '#ae659c',
    '#ffbc9b',
    '#c05488',
    '#903278',
    '#ffb543',
    '#df6c47',
    '#aa3743',
    '#fff365',
    '#ffc337',
    '#ee792b',
  ],
  castle: [
    '#231953',
    '#5049ad',
    '#f490bc',
    '#ae9fe4',
    '#867aca',
    '#6964b7',
    '#5653a8',
    '#40398b',
    '#9583ce',
    '#34539a',
    '#2d3169',
    '#6ed598',
    '#3ba1a1',
    '#315675',
    '#8bfaca',
    '#3ddacc',
    '#2288a0',
  ],
};
const earth = ['#74304a', '#b65233', '#df7940'];
const themes = {
  meadow: {
    seed: 987,
    sky: 'day',
    foreground: 'hills',
    soil: earth,
    water: {
      y: 254,
      fill: '#1292d5',
      crest: '#24dbe6',
      foam: '#cefaff',
      light: '#6fffff',
    },
  },
  canyon: {
    seed: 988,
    sky: 'sunset',
    foreground: 'mills',
    soil: earth,
    water: null,
  },
  castle: {
    seed: 989,
    sky: 'night',
    foreground: 'towers',
    soil: ['#392552', '#593873', '#78518e'],
    water: {
      y: 263,
      fill: '#ec4162',
      crest: '#ff8131',
      foam: '#fff376',
      light: '#ffb02e',
    },
  },
};
let colors = palettes.meadow,
  sky: HTMLCanvasElement,
  far: HTMLCanvasElement,
  near: HTMLCanvasElement,
  soil: HTMLCanvasElement;

const cloud = (x: number, y: number, k: number) => {
  g.save();
  g.translate(x, y);
  g.scale(k, k);

  for (const [d, c] of [
    [3, colors[5]],
    [1, colors[4]],
    [0, colors[3]],
  ] as const) {
    for (const [a, b, r] of [
      [-31, -5, 9],
      [-20, -11, 12],
      [-5, -18, 18],
      [12, -12, 12],
      [25, -8, 10],
      [36, -4, 6],
    ])
      oval(a, b + d, r, r, c);
    bevel(-39, -7 + d, 80, 11, c, 4);
  }

  for (const [a, b, r] of [
    [-24, -2, 7],
    [-13, -6, 8],
    [0, -4, 6],
    [10, -2, 5],
    [24, -3, 7],
  ])
    oval(a, b, r, r, colors[4]);
  box(-30, 0, 63, 4, colors[4]);
  bevel(22, 10, 19, 3, colors[3], 1);
  bevel(-49, 1, 9, 3, colors[3], 1);
  g.restore();
};

const hill = (
  x: number,
  base: number,
  w: number,
  h: number,
  c: string,
  shadow: string,
  light: string
) => {
  for (let i = -w; i <= w; i++) {
    const u = i / w,
      dh = round(h * Math.pow(1 - abs(u) ** 2.55, 1.8));

    if (!dh) continue;
    box(x + i, base - dh, 1, dh, c);
    if (u > 0.25) box(x + i, base - dh + 2, 1, dh - 2, shadow);
    if (u > -0.72 && u < -0.07 && dh > 6)
      box(x + i, base - dh + 2, 1, min(dh - 2, round(h * 0.1)), light);
  }
};

const bush = (
  x: number,
  y: number,
  z: number,
  c = colors[12],
  l = colors[11],
  d = colors[13]
) => {
  g.save();
  g.translate(round(x), y);
  g.scale(z, z);

  for (const [a, b, r] of [
    [-12, -6, 8],
    [0, -11, 12],
    [11, -7, 8],
    [18, -4, 5],
  ]) {
    oval(a, b, r, r, d);
    oval(a, b - 2, r - 1, r - 1, l);
    oval(a + 1, b, r - 2, r - 2, c);
    box(a - 4, b - r + 2, 3, 2, l);
    box(a, b - r + 3, 2, 2, l);
  }

  g.restore();
};

export const scenery = () => {
  colors = palettes[game.level.scenery];
  const theme = themes[game.level.scenery];
  const c = colors,
    rng = seed(theme.seed);

  const { width, height, top } = view;
  const bottom = height - top;

  sky = layer(width, height, () => {
    g.translate(0, top);
    const grad = g.createLinearGradient(0, -top, 0, 221);

    grad.addColorStop(0, c[0]);
    grad.addColorStop(0.53, c[1]);
    grad.addColorStop(1, c[2]);
    g.fillStyle = grad;
    g.fillRect(0, -top, width, height);

    if (theme.sky === 'night') {
      for (let i = 0; i < (130 * width * (155 + top)) / (W * 155); i++) {
        const x = rng() * width,
          y = rng() * (155 + top) - top;

        if (i % 9) box(x, y, 1, 1, white);
        else sparkle(x, y);
      }

      blit(
        layer(54, 54, () => {
          oval(27, 27, 26, 26, '#fff8c9');
          g.globalCompositeOperation = 'destination-out';
          oval(20, 20, 23, 23, ink);
        }),
        round(width * 0.75) - 3,
        41 - view.dy
      );
    }

    if (theme.sky === 'sunset') {
      const sun = round(width * 0.75) - 3;

      oval(sun, 118, 38, 38, '#fff280');
      for (let i = 0; i < 4; i++) box(sun - 41, 127 + i * 7, 82, 1 + i, '#ffbf7b');
    }

    for (let x = -10; x < width + 48; x += 19)
      oval(x, 170 + rng() * 8, 26, round(11 + rng() * 24), c[3]);
  });
  far = layer(W, bottom, () => {
    for (const [x, y, w, h] of [
      [52, 215, 58, 99],
      [114, 215, 49, 77],
      [244, 215, 56, 66],
      [340, 215, 50, 83],
      [457, 215, 70, 119],
      [515, 215, 49, 70],
    ]) {
      hill(x, y, w, h, c[6], c[7], c[8]);

      for (let i = 0; i < 9; i++) {
        const dx = round(rng() * w * 0.67 - w * 0.37);

        bevel(
          x + dx,
          y - h * 0.71 + rng() * h * 0.4,
          2 + round(rng() * 2),
          5 + round(rng() * 9),
          dx < 0 ? c[8] : c[7],
          1
        );
      }
    }

    for (const [x, y, w, h] of [
      [0, 230, 78, 87],
      [134, 230, 97, 59],
      [220, 230, 90, 45],
      [317, 230, 69, 72],
      [459, 230, 95, 65],
      [512, 230, 78, 87],
    ])
      hill(x, y, w, h, c[9], c[10], c[6]);
    box(0, 200, W, bottom - 200, c[10]);
    for (let x = 0; x < 530; x += 6)
      oval(x, 198 + sin(x / 24) * 5, 7, round(rng() * 8 + 8), c[10]);
  });
  near = layer(W, bottom, () => {
    for (let x = -88; x < 670; x += 128) {
      hill(x, 250, 110, round(50 + 12 * sin(x)), c[12], c[13], c[11]);
    }

    for (let x = -5; x < 550; x += 26)
      bush(x, 232 + round(sin(x * 0.063) * 8), 1 + Math.floor(rng() * 2));
    box(0, 238, W, bottom - 238, c[13]);
  });
  const depth = max(100, bottom - 200);

  soil = layer(128, depth, () => {
    const [dark, brown, light] = theme.soil;

    box(0, 0, 128, depth, brown);

    for (let j = 0; j * 13 < depth; j++)
      for (let i = -1; i < 9; i++) {
        const x = i * 16 + (j % 2) * 8,
          y = j * 13;

        bevel(x, y, 15, 12, i % 3 ? light : brown, 3);
        bevel(x + 2, y + 2, 13, 10, i % 3 ? brown : dark, 2);
        box(x + 4, y + 2, 3, 2, light);
        box(x + 11, y + 7, 3, 3, dark);
        box(x + 9, y + 9, 2, 1, dark);
      }

    for (let x = 0; x < 128; x += 16) {
      for (const [y, col] of [
        [5, ink],
        [3, dark],
        [1, '#1b6047'],
        [-1, c[16]],
        [-4, c[15]],
      ] as const) {
        box(x, y + 2, 16, 10, col);
        box(x + 2, y + 11, 11, 3, col);
        box(x + 4, y + 13, 6, 3, col);
      }

      box(x, 1, 16, 4, c[14]);
      box(x + 1, 4, 4, 2, c[14]);
      box(x + 8, 6, 3, 3, c[14]);
      box(x + 12, 7, 2, 2, c[16]);
      box(x + 3, 1, 6, 2, '#f1ff8a');
    }

    box(0, 0, 128, 1, ink);
  });
};

const tile = (el: HTMLCanvasElement, dx: number) => {
  for (let x = -(((round(dx) % W) + W) % W); x < view.width; x += W) blit(el, x, 0);
};

export const background = (cam: number) => {
  blit(sky, 0, -view.top);

  for (const [x, y, z] of [
    [32, 88, 1],
    [151, 129, 0.6],
    [467, 86, 1],
    [310, 122, 0.5],
    [385, 47, 0.5],
    [83, 41, 0.5],
    [544, 146, 0.65],
  ]) {
    for (let row = 0; y - row * 156 >= -view.top - 16; row++) {
      const shift = x + row * 241 - cam * 0.12 - game.clock * 2;
      const start = round((((shift + 80) % 700) + 700) % 700) - 80;

      for (let cx = start; cx < view.width + 50; cx += 700) cloud(cx, y - row * 156, z);
    }
  }

  tile(far, cam * 0.23);
  const { foreground } = themes[game.level.scenery];

  if (foreground === 'hills') tile(near, cam * 0.5);
  else {
    const period = foreground === 'mills' ? 664 : 658;

    for (let x = 0; x < view.width + 72; x += period) skyline(cam, x);
  }
};

export const flower = (x: number, y: number, h: number, tint: string) => {
  const u = round(x + sin(game.clock * 3 + x) * 1.4);

  box(x - 1, y - h, 3, h, '#185042');
  box(x, y - h, 1, h, colors[14]);
  bevel(x - 5, y - 6, 5, 3, '#209948', 1);
  box(x + 1, y - 8, 4, 3, colors[15]);
  for (let i = 0; i < 4; i++)
    bevel(u + cos(i * 1.57) * 3 - 2, y - h + sin(i * 1.57) * 3 - 2, 5, 5, tint, 1);
  bevel(u - 2, y - h - 2, 5, 5, '#e76c21', 1);
  box(u - 1, y - h - 2, 3, 3, '#ffea39');
};

export const ground = (x: number, y: number, w: number) => {
  g.save();
  g.beginPath();
  g.rect(round(x), y, w, soil.height);
  g.clip();
  for (let i = 0; i * 128 < w; i++) blit(soil, x + i * 128, y);
  box(x, y + 2, 2, soil.height, ink);
  box(x + w - 2, y + 2, 2, soil.height, ink);
  g.restore();

  for (let i = 12; i < w - 5; i += 17) {
    const u = x + i;
    const h = round(2 + sin(i * 33) * 2);

    box(u - 2, y - h, 2, h, colors[15]);
    box(u + 1, y - h - 2, 2, h + 2, colors[14]);
    box(u - 4, y - h - 2, 2, 2, colors[15]);
  }
};

export const block = (x: number, y: number, type: number | boolean) => {
  if (type === 2) {
    bevel(x, y, 24, 24, ink);
    bevel(x + 2, y + 2, 20, 20, '#70424b');
    box(x + 2, y + 2, 20, 17, '#a46b58');
    box(x + 3, y + 2, 18, 2, '#d99d6d');
    for (const i of [5, 17]) for (const j of [5, 16]) box(x + i, y + j, 2, 2, ink);

    return;
  }

  bevel(x, y, 24, 24, ink, 2);

  if (type) {
    bevel(x + 2, y + 2, 20, 20, '#b44b24', 1);
    box(x + 2, y + 2, 20, 17, gold);
    box(x + 3, y + 2, 18, 2, '#fff89a');
    box(x + 3, y + 4, 1, 13, '#fff186');
    for (const i of [5, 18]) for (const j of [5, 17]) box(x + i, y + j, 2, 2, '#9d4923');
    sparkle(x + 12, y + 12, 2, '#da6521');
    sparkle(x + 11, y + 11, 2, white);
  } else {
    box(x + 1, y + 1, 22, 22, '#6f3040');

    for (const [a, b, w] of [
      [1, 1, 22],
      [1, 9, 10],
      [13, 9, 10],
      [1, 17, 22],
    ]) {
      box(x + a, y + b, w, 6, '#c6502b');
      box(x + a, y + b, w - 2, 5, '#f37b3c');
      box(x + a, y + b, w - 2, 1, '#ffca66');
      box(x + a, y + b, 1, 4, '#ffa555');
    }
  }
};

export const sign = (x: number, y: number, dir = 1) => {
  box(x - 4, y - 26, 8, 26, ink);
  box(x - 2, y - 26, 4, 26, '#bb6038');
  bevel(x - 17, y - 35, 34, 21, ink);
  bevel(x - 15, y - 33, 30, 17, '#a64526');
  box(x - 14, y - 33, 28, 14, '#ec9044');
  box(x - 14, y - 33, 28, 2, '#ffdc77');
  for (let i = 0; i < 6; i++) box(x + dir * i - 1, y - 32 + i, 4, 12 - 2 * i, white);
  box(x - (dir === 1 ? 10 : 0), y - 28, 11, 4, white);
};

export const river = () => {
  const { water } = themes[game.level.scenery];

  if (!water) return;
  const { y, fill, crest, foam, light } = water;

  box(0, y, view.width, view.height - view.top - y, fill);

  for (let i = 0; i < view.width + 8; i += 6) {
    const dy = round(2 * sin(i * 0.08 + game.time * 4));

    box(i, y + dy - 4, 6, 10, crest);
    box(i, y + dy - 5, 6, 3, foam);
    if (i % 24 === 0)
      box(i + 4 * sin(game.time * 3), y + 10 + 7 * sin(i + game.time), 12, 2, light);
  }
};

const skyline = (camera: number, offset: number) => {
  const { foreground } = themes[game.level.scenery];
  const bottom = view.height - view.top;

  if (foreground === 'mills') {
    for (let i = 0; i < 4; i++) {
      const x = offset + ((i * 166 + 9000 - round(camera * 0.45)) % 664) - 65,
        y = 132 + (i % 3) * 18;

      box(x - 16, y, 32, bottom - y, '#ad5276');
      box(x - 10, y, 8, bottom - y, '#de7a75');
      for (let j = -1; j <= 1; j++) box(x + 13 * j - 4, y - 8, 8, 14, '#ad5276');

      for (let j = 0; j < 4; j++) {
        const a = j * 1.571 + game.time * 0.7;

        for (let k = 0; k < 43; k++)
          box(x + k * cos(a) - 1, y + k * sin(a) - 1, 3, 3, '#973a66');
        for (let k = 13; k < 41; k++)
          box(x + k * cos(a) - 3, y + k * sin(a) - 3, 7, 7, '#ffcd85');
      }

      oval(x, y, 6, 6, '#84335b');
      oval(x, y, 3, 3, '#ffd780');
    }
  } else if (foreground === 'towers') {
    for (let i = 0; i < 7; i++) {
      const x = offset + ((i * 94 + 9212 - round(camera * 0.43)) % 658) - 72,
        y = 92 + round(38 * (1 + sin(i * 21)));
      const c = i % 2 ? '#35235c' : '#29204c';

      box(x, y, 48, bottom - y, c);
      box(x + 3, y, 7, bottom - y, '#483774');
      box(x - 3, y, 54, 8, '#211943');
      for (let j = 0; j < 5; j++) box(x - 3 + j * 11, y - 9, 10, 11, c);
      for (let j = 0; j < 4; j++)
        for (let k = 0; k < 2; k++)
          bevel(
            x + 12 + k * 19,
            y + 16 + j * 30,
            6,
            13,
            (i + j + k) % 3 ? '#191934' : '#ffaf42',
            2
          );
    }
  }
};
