export const W = 512,
  H = 288,
  ink = '#281933',
  white = '#fffbe7',
  gold = '#ffca29';

export const round = Math.round,
  abs = Math.abs,
  sin = Math.sin,
  cos = Math.cos,
  min = Math.min,
  max = Math.max,
  clamp = (x: number, a: number, b: number) => {
    return min(b, max(a, x));
  };

export const pal: Record<string, string> = {
  k: ink,
  r: '#f33935',
  d: '#ad2342',
  o: '#ff763b',
  w: '#fff8dd',
  h: '#ffffff',
  p: '#ffc690',
  b: '#e78962',
  a: '#11c6bc',
  t: '#00748e',
  s: '#ff8173',
  n: '#76364a',
  y: '#ffc42e',
  l: '#ffec72',
  u: '#6553aa',
  v: '#392e6a',
  m: '#ab8bff',
  i: '#e6d6ff',
  e: '#fe8c26',
};
export const marioHeight = 28;
