import { ink, round, white } from '../constants.ts';
import type { Mode } from '../game/types.ts';
import { viewport } from '../viewport.ts';

export const screenEl = document.querySelector('canvas')!;
export const touchScreen = matchMedia('(pointer: coarse)');

export const needsRotation = () => {
  return touchScreen.matches && screenEl.clientWidth < screenEl.clientHeight;
};

export let g = screenEl.getContext('2d')!;
g.imageSmoothingEnabled = false;

export let view = viewport(screenEl.width, screenEl.height);

export const fitCanvas = (mode: Mode) => {
  const next = viewport(
    screenEl.clientWidth,
    screenEl.clientHeight,
    touchScreen.matches,
    mode
  );

  if (
    view.width === next.width &&
    view.height === next.height &&
    screenEl.width === next.width &&
    screenEl.height === next.height
  )
    return false;
  screenEl.width = next.width;
  screenEl.height = next.height;
  g.imageSmoothingEnabled = false;
  view = next;

  return true;
};

export const box = (x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(round(x), round(y), round(w), round(h));
};

export const bevel = (x: number, y: number, w: number, h: number, c: string, r = 2) => {
  box(x + r, y, w - 2 * r, h, c);
  box(x, y + r, w, h - 2 * r, c);
  if (r > 1) box(x + 1, y + 1, w - 2, h - 2, c);
};

export const oval = (x: number, y: number, a: number, b: number, c: string) => {
  for (let i = -b; i <= b; i++) {
    const dx = round(a * Math.sqrt(1 - (i * i) / (b + 0.3) ** 2));

    box(x - dx, y + i, 2 * dx + 1, 1, c);
  }
};

export const seed = (s: number) => {
  return () => {
    return (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296;
  };
};

export const layer = (w: number, h: number, fn: () => void) => {
  const el = document.createElement('canvas');

  el.width = w;
  el.height = h;
  const old = g;

  g = el.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  fn();
  g = old;

  return el;
};

export const blit = (el: HTMLCanvasElement, x: number, y: number) => {
  g.drawImage(el, round(x), round(y));
};

const specs: Record<string, string> = {
  А: '0e11111f111111',
  Б: '1f10101e11111e',
  В: '1e11111e11111e',
  Г: '1f101010101010',
  Д: '0f090909091f11',
  Е: '1f10101e10101f',
  Ё: '0a001f101e101f',
  Ж: '1515150e151515',
  З: '1e01010e01011e',
  И: '11111315191111',
  Й: '0a041113151911',
  К: '11121418141211',
  Л: '0f090909090919',
  М: '111b1515111111',
  Н: '1111111f111111',
  О: '0e11111111110e',
  П: '1f111111111111',
  Р: '1e11111e101010',
  С: '0f10101010100f',
  Т: '1f040404040404',
  У: '1111110f01010e',
  Ф: '040e1515150e04',
  Х: '11110a040a1111',
  Ц: '12121212121f01',
  Ч: '1111110f010101',
  Ш: '1515151515151f',
  Щ: '15151515151f01',
  Ъ: '1810101e11111e',
  Ы: '1111111d15151d',
  Ь: '1010101e11111e',
  Э: '1e01010f01011e',
  Ю: '1215151d151512',
  Я: '0f11110f050911',
  '0': '0e11131519110e',
  '1': '040c040404040e',
  '2': '0e11010204081f',
  '3': '1e01010e01011e',
  '4': '02060a121f0202',
  '5': '1f10101e01011e',
  '6': '0e10101e11110e',
  '7': '1f010204040404',
  '8': '0e11110e11110e',
  '9': '0e11110f01010e',
  '!': '04040404040004',
  '?': '0e110102040004',
  '-': '0000000e000000',
  '+': '0004041f040400',
  '/': '01010204081010',
  ':': '00040000000400',
  '.': '00000000000004',
  '×': '000a040a000000',
  E: '1f10101e10101f',
  S: '0f10100e01011e',
  C: '0f10101010100f',
  N: '11191915131311',
  M: '111b1515111111',
  D: '1e11111111111e',
  F: '1f10101e101010',
  G: '0f10101711110f',
  H: '1111111f111111',
  I: '0e04040404040e',
  J: '0702020212120c',
  K: '11121418141211',
  O: '0e11111111110e',
  P: '1e11111e101010',
  Q: '0e11111115120d',
  U: '1111111111110e',
  V: '11111111110a04',
  W: '11111115151b11',
  Z: '1f01020408101f',
  R: '1e11111e141211',
  A: '0e11111f111111',
  B: '1e11111e11111e',
  L: '1010101010101f',
  T: '1f040404040404',
  X: '11110a040a1111',
  Y: '11110a04040404',
  '←': '0004081f080400',
  '↑': '040e1504040404',
  '↓': '04040404150e04',
  '→': '0004021f020400',
  '▶': '10181c1e1c1810',
  '•': '0000040e040000',
  ' ': '00000000000000',
};

const glyph = (s: string, x: number, y: number, z: number, c: string) => {
  for (let k = 0; k < s.length; k++) {
    const f = specs[s[k]] || specs['?'];

    for (let j = 0; j < 7; j++) {
      const v = parseInt(f.slice(j * 2, j * 2 + 2), 16);

      for (let i = 0; i < 5; i++)
        if (v & (16 >> i)) box(x + (k * 6 + i) * z, y + j * z, z, z, c);
    }
  }
};

export const label = (
  s: string,
  x: number,
  y: number,
  z = 1,
  c = white,
  align = 'center',
  edge = true
) => {
  const w = (s.length * 6 - 1) * z;

  x = round(x - (align === 'center' ? w / 2 : align === 'right' ? w : 0));

  if (edge) {
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 2; j++) glyph(s, x + i, y + j, z, ink);
  }

  glyph(s, x, y, z, c);
};
