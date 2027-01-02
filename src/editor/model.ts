import { clamp, H, marioHeight, round } from '../constants.ts';
import { spawnCoins } from '../game/coins.ts';
import { castleArena } from '../game/levels.ts';
import { rules } from '../game/rules.ts';
import type { Level, Point } from '../game/types.ts';

export const tools = {
  select: 'Выбор',
  land: 'Земля',
  pit: 'Яма',
  ledges: 'Блоки',
  floats: 'Платформа',
  pads: 'Пружина',
  coinPaths: 'Монеты',
  jewels: 'Кристалл',
  enemies: 'Противник',
  arena: 'Босс',
  erase: 'Ластик',
};

export type Tool = keyof typeof tools;
type Group = Exclude<Tool, 'select' | 'erase'>;
export type Selection = [group: Group, index: number];
type Rect = [x: number, y: number, width: number, height: number];

export const emptyLevel = (): Level => {
  return {
    name: 'МОЙ УРОВЕНЬ',
    scenery: 'meadow',
    track: 'meadow',
    hints: [],
    arenas: [],
    land: [[0, 1536, 232]],
    ledges: [],
    floats: [],
    pads: [],
    coinPaths: [],
    jewels: [],
    enemies: [],
  };
};

export const copy = (level: Level): Level => {
  return JSON.parse(JSON.stringify(level));
};

export const rowAt = (level: Level, [group, i]: Selection) => {
  if (group === 'pit') {
    const [left, right] = level.land.slice(i, i + 2);

    return [left[1], right[0], Math.min(left[2], right[2])] as const;
  }

  return group === 'arena' ? level.arenas[i].patrol : level[group][i];
};

export const bounds = (level: Level, selection: Selection): Rect => {
  const [kind, i] = selection;
  const [x, y] = rowAt(level, selection);

  switch (kind) {
    case 'pit':

    case 'land': {
      const top = rowAt(level, selection)[2]!;

      return [x, top, y - x, H - top];
    }

    case 'enemies':

    case 'arena': {
      const scale = kind === 'arena' ? 2 : 1;
      const top = rowAt(level, selection)[2]!;

      return [
        (x + y) / 2 - 12 * scale,
        top - marioHeight * scale,
        24 * scale,
        marioHeight * scale,
      ];
    }

    case 'ledges': {
      return [x, y, level.ledges[i][2] * rules.brick.size, rules.brick.size];
    }

    case 'floats': {
      const [, , width, , type] = level.floats[i];
      const above = type === 'balloon' ? 52 : 0;

      return [x - width / 2, y - above, width, above + 14];
    }

    case 'coinPaths': {
      const coins = spawnCoins(level.coinPaths[i]);
      const heights = coins.map((coin) => {
        return coin.y;
      });
      const top = Math.min(...heights);

      return [
        coins[0].x - 8,
        top - 9,
        coins[coins.length - 1].x - coins[0].x + 16,
        Math.max(...heights) - top + 18,
      ];
    }

    case 'pads': {
      return [x - 19, y - 32, 38, 32];
    }

    case 'jewels': {
      return [x - 11, y - 11, 22, 22];
    }
  }
};

const order: Group[] = [
  'arena',
  'enemies',
  'jewels',
  'coinPaths',
  'pads',
  'ledges',
  'floats',
  'land',
  'pit',
];

export const hitTest = (level: Level, point: Point): Selection | undefined => {
  for (const kind of order) {
    const count =
      kind === 'pit'
        ? level.land.length - 1
        : kind === 'arena'
          ? level.arenas.length
          : level[kind].length;

    for (let i = count - 1; i >= 0; i--) {
      const target: Selection = [kind, i];
      const [x, y, w, h] = bounds(level, target);

      if (!w) continue;
      if (
        point.x < x - 2 ||
        point.x > x + w + 2 ||
        point.y < y - 2 ||
        point.y > y + h + 2
      )
        continue;
      if (
        kind === 'coinPaths' &&
        !spawnCoins(level.coinPaths[i]).some((c) => {
          return Math.abs(c.x - point.x) <= 11 && Math.abs(c.y - point.y) <= 12;
        })
      )
        continue;

      return target;
    }
  }
};

const floor = (level: Level, x: number, y: number) => {
  return (
    level.land.find(([a, b, top]) => {
      return a <= x && x <= b && Math.abs(top - y) <= 28;
    })?.[2] ?? y
  );
};

export const place = (
  level: Level,
  tool: Exclude<Tool, 'select' | 'erase'>,
  point: Point
): Selection => {
  const width = level.land[level.land.length - 1][1];

  if (point.x > width) throw new Error('За воротами карта закончилась');
  const x = clamp(point.x, 0, width);
  const y = clamp(point.y, 10, H - 10);
  const base = floor(level, x, y);

  switch (tool) {
    case 'land':

    case 'pit': {
      const i = level.land.findIndex(([, b]) => {
        return x <= b;
      });
      const [a, b, top] = level.land[i];

      if (tool === 'pit') {
        if (x - a < 56 || b - x < 56)
          throw new Error('Для ямы нажмите ближе к центру земли');
        level.land.splice(i, 1, [a, x - 32, top], [x + 32, b, top]);

        return ['pit', i];
      }

      if (x >= a) throw new Error('Добавьте землю в разрыв или выберите участок');
      level.land.splice(i, 0, [level.land[i - 1][1], a, clamp(y, 80, 260)]);

      return ['land', i];
    }

    case 'ledges': {
      level.ledges.push([
        clamp(x - 36, 0, width - 72),
        Math.max(10, y - 12),
        3,
        'shield',
      ]);
      break;
    }

    case 'floats': {
      level.floats.push([x, y, 72, 0, 'grass']);
      break;
    }

    case 'pads': {
      level.pads.push([x, base]);
      break;
    }

    case 'coinPaths': {
      level.coinPaths.push([
        clamp(x - 48, 8, width - 104),
        Math.min(y + rules.coin.rowHeight, H - 10),
        5,
        'run',
      ]);
      break;
    }

    case 'jewels': {
      level.jewels.push([x, y]);
      break;
    }

    case 'enemies':

    case 'arena': {
      const boss = tool === 'arena';
      const half = boss ? 88 : 48;
      const center = clamp(x, half, width - half);
      const patrol: Level['enemies'][number] = [
        center - half,
        center + half,
        base,
        boss ? 65 : 45,
      ];

      if (boss) {
        const left = Math.max(0, center - 220);

        level.arenas.push({ ...castleArena, patrol, left, trigger: left + 4 });

        return ['arena', level.arenas.length - 1];
      }

      level.enemies.push(patrol);
      break;
    }
  }

  return [tool, level[tool].length - 1];
};

export const remove = (level: Level, [kind, i]: Selection) => {
  if (kind === 'pit') {
    const left = level.land[i];
    const right = level.land[i + 1];

    if (left[2] === right[2]) {
      left[1] = right[1];
      level.land.splice(i + 1, 1);
    } else left[1] = right[0];

    return;
  }

  level[kind === 'arena' ? 'arenas' : kind].splice(i, 1);
};

// Keep the starting point and gate on solid ground.
const minEnd = (level: Level, i: number) => {
  const start = i === 0 ? rules.player.spawnX + 16 : level.land[i][0] + 24;

  return i === level.land.length - 1
    ? Math.max(start, level.land[i][0] + rules.gate.offset + 24, 512)
    : start;
};

const maxStart = (level: Level, i: number) => {
  return level.land[i][1] - (i === level.land.length - 1 ? rules.gate.offset + 24 : 24);
};

export type Edge = 'left' | 'right';
type Handle = [side: Edge, x: number, y: number];

export const handles = (level: Level, selection: Selection): Handle[] => {
  const [kind, i] = selection;

  if (kind === 'pads' || kind === 'jewels') return [];
  const [a, b, top] = rowAt(level, selection);

  if (kind === 'enemies' || kind === 'arena')
    return [
      ['left', a, top!],
      ['right', b, top!],
    ];
  const [x, y, w, h] = bounds(level, selection);
  const center = kind === 'floats' ? level.floats[i][1] + 6 : y + round(h / 2);
  const result: Handle[] = [['right', x + w, center]];

  if (kind !== 'land' || i > 0) result.push(['left', x, center]);

  return result;
};

export const edgeAt = (level: Level, selection: Selection | undefined, point: Point) => {
  if (!selection) return;

  return handles(level, selection).find(([, x, y]) => {
    return Math.abs(point.x - x) <= 8 && Math.abs(point.y - y) <= 10;
  })?.[0];
};

export const resize = (level: Level, selection: Selection, edge: Edge, dx: number) => {
  const [kind, i] = selection;
  const left = edge === 'left';
  const width = level.land[level.land.length - 1][1];
  const delta = left ? -dx : dx;

  switch (kind) {
    case 'pit': {
      const a = level.land[i],
        b = level.land[i + 1];

      if (left) a[1] = clamp(a[1] + dx, minEnd(level, i), b[0] - 1);
      else b[0] = clamp(b[0] + dx, a[1] + 1, maxStart(level, i + 1));
      break;
    }

    case 'land': {
      const row = level.land[i];

      if (left) {
        if (i) row[0] = clamp(row[0] + dx, level.land[i - 1][1], maxStart(level, i));
      } else
        row[1] = clamp(row[1] + dx, minEnd(level, i), level.land[i + 1]?.[0] ?? 10000);
      break;
    }

    case 'arena':

    case 'enemies': {
      const row = kind === 'arena' ? level.arenas[i].patrol : level.enemies[i];

      if (left) row[0] = clamp(row[0] + dx, 0, row[1] - 1);
      else row[1] = clamp(row[1] + dx, row[0] + 1, width);
      break;
    }

    case 'floats': {
      const row = level.floats[i];
      const change = clamp(round(delta / 2) * 2, 24 - row[2], 512 - row[2]);

      row[0] += round((left ? -change : change) / 2);
      row[2] += change;
      break;
    }

    case 'ledges':

    case 'coinPaths': {
      const row = level[kind][i];
      const arc = kind === 'coinPaths' && row[3] !== 'run';
      const step = arc ? rules.coin.spacing : rules.brick.size;
      const available = left ? row[0] : width - row[0];
      const margin = kind === 'coinPaths' ? 8 : 0;
      const limit = left
        ? row[2] + Math.floor((available - margin) / step)
        : Math.floor((available - margin) / step) + Number(kind === 'coinPaths');
      const count = clamp(
        row[2] + round(delta / step),
        1,
        arc ? 32 : Math.min(32, limit)
      );

      if (left && !arc) row[0] -= (count - row[2]) * step;
      row[2] = count;
      if (kind === 'coinPaths' && (row[4] ?? 0) >= count) row.length = 4;
      break;
    }
  }
};

export const move = (
  level: Level,
  selection: Selection,
  dx: number,
  dy: number,
  snap = false
) => {
  const [kind, i] = selection;

  if (kind === 'pit') {
    const left = level.land[i],
      right = level.land[i + 1];

    dx = clamp(dx, minEnd(level, i) - left[1], maxStart(level, i + 1) - right[0]);
    left[1] += dx;
    right[0] += dx;

    return;
  }

  const row = kind === 'arena' ? level.arenas[i].patrol : level[kind][i];
  const width = level.land[level.land.length - 1][1];

  if (kind === 'land') {
    const ground = level.land[i];

    ground[2] = clamp(ground[2] + dy, 80, 260);

    if (i && i < level.land.length - 1) {
      dx = clamp(dx, level.land[i - 1][1] - ground[0], level.land[i + 1][0] - ground[1]);
      ground[0] += dx;
      ground[1] += dx;
    }

    return;
  }

  if (kind === 'arena' || kind === 'enemies') {
    const patrol = kind === 'arena' ? level.arenas[i].patrol : level.enemies[i];

    dx = clamp(dx, -patrol[0], width - patrol[1]);
    patrol[0] += dx;
    patrol[1] += dx;
    patrol[2] = clamp(patrol[2] + dy, 10, H - 10);
    if (snap) patrol[2] = floor(level, round((patrol[0] + patrol[1]) / 2), patrol[2]);

    if (kind === 'arena') {
      const arena = level.arenas[i];

      arena.left = clamp(arena.left + dx, 0, width);
      arena.trigger = clamp(arena.trigger + dx, 0, width);
    }

    return;
  }

  if (kind === 'coinPaths') {
    const [x, y, w] = bounds(level, selection);

    row[0] += clamp(dx, Math.max(-row[0], -x), width - x - w);
    row[1] += clamp(dy, Math.max(10 - row[1], -y), H - 10 - row[1]);

    return;
  }

  const length = kind === 'ledges' ? level.ledges[i][2] * rules.brick.size : 0;

  row[0] = clamp(row[0] + dx, 0, width - length);
  row[1] = clamp(row[1] + dy, 10, H - 10);
  if (kind === 'pads' && snap) row[1] = floor(level, row[0], row[1]);
};
