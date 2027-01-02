import { gold, H, ink, pal, round, white } from '../constants.ts';
import { game } from '../game/state.ts';
import { block } from '../render/background.ts';
import { bevel, box, g, layer, view } from '../render/canvas.ts';
import { gem } from '../render/course.ts';
import { coin, rival, sparkle } from '../render/sprites.ts';

import type { Selection, Tool } from './model.ts';
import { bounds, handles, rowAt } from './model.ts';

const icons: Record<Tool, () => void> = {
  select: () => {
    for (let i = 0; i < 20; i++) box(7, 3 + i, Math.min(18, i + 2, 40 - i * 1.5), 1, ink);
    for (let i = 0; i < 16; i++) box(9, 5 + i, Math.min(i + 1, 30 - i * 1.5), 1, white);
    for (let i = 0; i < 10; i++) box(14 + i / 2, 16 + i, 4, 1, white);
  },
  land: () => {
    bevel(3, 6, 24, 20, ink);
    box(5, 8, 20, 16, '#b65233');
    box(5, 8, 20, 6, '#70d635');
    box(5, 8, 20, 2, '#b8f846');
    for (let i = 0; i < 3; i++) box(6 + i * 7, 16 + (i % 2) * 4, 4, 3, '#df7940');
  },
  pit: () => {
    for (const x of [0, 22]) {
      box(x, 10, 8, 16, '#b65233');
      box(x, 10, 8, 4, '#b8f846');
    }

    box(14, 4, 2, 13, white);
    for (let i = 0; i < 6; i++) box(9 + i, 14 + i, 12 - i * 2, 1, white);
  },
  ledges: () => {
    block(3, 3, true);
  },
  floats: () => {
    bevel(0, 11, 30, 11, ink, 3);
    bevel(2, 12, 26, 7, '#30975e');
    box(4, 12, 22, 3, '#c5f859');
  },
  pads: () => {
    bevel(10, 16, 10, 10, ink);
    box(12, 16, 6, 8, '#ffdfac');
    bevel(0, 11, 30, 10, ink, 3);
    bevel(2, 12, 26, 7, '#f33955');
    for (const x of [5, 13, 21]) box(x, 13, 4, 3, white);
    sparkle(15, 5, 1, gold);
  },
  coinPaths: () => {
    coin(9, 17, null);
    coin(21, 12, null);
  },
  jewels: () => {
    gem(15, 16);
    sparkle(25, 6);
  },
  enemies: () => {
    rival(15, 29);
  },
  arena: () => {
    rival(15, 40, 1.15);
    for (const x of [6, 13, 20]) box(x, 1, 4, 8, gold);
    box(6, 6, 18, 5, gold);
    box(13, 6, 4, 4, pal.r);
  },
  erase: () => {
    g.translate(15, 15);
    g.rotate(Math.PI / 4);
    bevel(-8, -12, 16, 24, ink);
    box(-6, -10, 12, 13, pal.s);
    box(-6, 3, 12, 7, white);
    box(-5, -9, 2, 10, '#ffbfbd');
  },
};

export const icon = (tool: Tool) => {
  return layer(30, 30, icons[tool]);
};

export const guides = (left: number, chosen: Selection | undefined, grid: boolean) => {
  g.save();
  g.translate(-left, view.top);

  if (grid) {
    for (let x = Math.ceil(left / 16) * 16; x < left + view.width; x += 16) {
      for (let y = 16; y < H; y += 16) {
        box(x - 1, y, 3, 1, '#21204a44');
        box(x, y - 1, 1, 3, '#21204a44');
        box(x, y, 1, 1, '#ffffffcc');
      }
    }
  }

  if (chosen) {
    const [x, y, w, h] = bounds(game.level, chosen);
    const [kind, i] = chosen;
    const row = rowAt(game.level, chosen);

    if (kind === 'enemies' || kind === 'arena' || kind === 'floats') {
      const amp = kind === 'floats' ? game.level.floats[i][3] : 0;
      const a = row[0] - amp;
      const b = kind === 'floats' ? row[0] + amp : row[1];
      const top = kind === 'floats' ? row[1] : row[2]!;

      box(a, top - 1, b - a, 2, ink);
      box(a, top - 1, b - a, 1, gold);
      for (const end of [a, b]) box(end - 2, top - 4, 4, 8, gold);
    }

    g.strokeStyle = ink;
    g.lineWidth = 3;
    g.strokeRect(round(x) - 2.5, y - 2.5, w + 5, h + 5);
    g.lineWidth = 1;
    g.strokeStyle = gold;
    g.strokeRect(round(x) - 2.5, y - 2.5, w + 5, h + 5);

    for (const [, cx, cy] of handles(game.level, chosen)) {
      bevel(cx - 5, cy - 8, 11, 17, ink);
      bevel(cx - 4, cy - 7, 9, 15, gold);
      for (const d of [-2, 1]) box(cx + d, cy - 4, 1, 9, ink);
    }
  }

  if (left + view.width > game.worldWidth)
    box(game.worldWidth, -view.top, view.width, view.height, '#151127aa');
  g.restore();
};

export const overview = (canvas: HTMLCanvasElement, left: number) => {
  const ctx = canvas.getContext('2d')!;
  const scale = canvas.width / game.worldWidth;
  const sy = canvas.height / H;

  const mark = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      round(x * scale),
      round(y * sy),
      Math.max(3, round(w * scale)),
      Math.max(3, round(h * sy))
    );
  };

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const [a, b, y] of game.level.land) mark(a, y, b - a, H - y, '#79d777');
  for (const { left: a, right, top } of game.ledges)
    mark(a, top, right - a, 20, '#ff9a52');
  for (const { x, y, w } of game.rafts) mark(x - w / 2, y, w, 16, pal.m);
  for (const { x, y } of game.tokens) mark(x, y, 7, 8, gold);
  for (const { x, y } of game.jewels) mark(x - 5, y, 12, 22, '#79efff');
  for (const { x, y } of game.pads) mark(x - 14, y - 16, 28, 16, pal.s);
  for (const { x, y, z } of game.enemies)
    mark(x - 9 * z, y - 30 * z, 18 * z, 30 * z, '#ff585d');
  mark(
    game.gateX - 12,
    game.level.land[game.level.land.length - 1][2] - 60,
    24,
    60,
    white
  );
  const end = Math.min(canvas.width, (left + view.width) * scale);

  ctx.fillStyle = '#14112888';
  ctx.fillRect(0, 0, left * scale, canvas.height);
  ctx.fillRect(end, 0, canvas.width - end, canvas.height);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3;
  ctx.strokeRect(left * scale + 1.5, 1.5, end - left * scale - 3, canvas.height - 3);
};
