import { H, W } from '../constants.ts';

import { spawnCoins } from './coins.ts';
import { music } from './music.ts';
import { rules } from './rules.ts';
import { game } from './state.ts';
import type { Level } from './types.ts';

const between = (n: number, low: number, high: number) => {
  return Number.isInteger(n) && n >= low && n <= high;
};

const track = (value: string) => {
  return music.some(({ name }) => {
    return name === value;
  });
};

const tuple = (v: unknown, size: number) => {
  return Array.isArray(v) && v.length === size;
};

const message = (s: string) => {
  return typeof s === 'string' && s.length <= 80;
};

// The editor and the JSON reader share limits so every saved draft can reopen.
export const problem = (level: Level): string => {
  if (
    !level ||
    typeof level.name !== 'string' ||
    !level.name.trim() ||
    level.name.length > 20
  )
    return 'Введите название до 20 символов';
  if (!['meadow', 'canyon', 'castle'].includes(level.scenery) || !track(level.track))
    return 'Проверьте фон и музыку';
  const {
    land,
    ledges,
    floats,
    enemies,
    coinPaths,
    pads,
    jewels,
    arenas,
    hints,
    tutorial,
  } = level;

  if (
    ![land, ledges, floats, enemies, coinPaths, pads, jewels, hints].every((list) => {
      return Array.isArray(list) && list.length <= 200;
    })
  )
    return 'Ожидаются списки до 200 объектов каждого типа';
  if (
    !land.length ||
    land.some((row) => {
      return !tuple(row, 3);
    })
  )
    return 'Нужна земля для старта и ворот';
  const last = land[land.length - 1];
  const width = last[1];

  if (!between(width, W, 10000)) return 'Длина карты от 512 до 10 000 пикселей';
  if (
    land[0][0] !== 0 ||
    land[0][1] < rules.player.spawnX + 16 ||
    last[0] > width - rules.gate.offset - 24
  )
    return 'Оставьте землю под стартом и воротами';
  if (
    land.some(([a, b, y], i) => {
      return (
        !between(a, i ? land[i - 1][1] : 0, b - 24) ||
        !between(b, 24, width) ||
        !between(y, 80, 260)
      );
    })
  )
    return 'Участки земли от 24 пикселей не должны пересекаться';

  const point = (x: number, y: number) => {
    return between(x, 0, width) && between(y, 10, H - 10);
  };

  const patrol = (row: Level['enemies'][number]) => {
    return (
      tuple(row, 4) &&
      point(row[0], row[2]) &&
      between(row[1], row[0] + 1, width) &&
      between(row[3], 1, 300)
    );
  };

  if (
    [...pads, ...jewels].some((row) => {
      return !tuple(row, 2) || !point(row[0], row[1]);
    })
  )
    return 'Пружина или кристалл за краем карты';
  if (!enemies.every(patrol)) return 'Проверьте границы патруля и скорость (1–300)';
  if (
    ledges.some((row) => {
      return (
        !tuple(row, 4) ||
        !point(row[0], row[1]) ||
        !between(row[2], 1, 32) ||
        row[0] + row[2] * rules.brick.size > width ||
        !['wings', 'shield'].includes(row[3])
      );
    })
  )
    return 'Ряд из 1–32 блоков должен помещаться на карте';
  if (
    floats.some((row) => {
      return (
        !tuple(row, 5) ||
        !point(row[0], row[1]) ||
        !between(row[2], 24, 512) ||
        !between(row[3], 0, 512) ||
        !['balloon', 'grass', 'bridge'].includes(row[4])
      );
    })
  )
    return 'Проверьте платформу, ширину (24–512) и ход (0–512)';
  if (
    coinPaths.some((row) => {
      return (
        !(tuple(row, 4) || (tuple(row, 5) && between(row[4]!, 1, row[2] - 1))) ||
        !point(row[0], row[1]) ||
        !between(row[2], 1, 32) ||
        !['jump', 'run', 'spring'].includes(row[3])
      );
    })
  )
    return 'Ряд из 1–32 монет, разрыв только между монетами';
  if (
    coinPaths.some((path) => {
      return spawnCoins(path).some(({ x, y }) => {
        return x < 8 || x > width - 8 || y < 9;
      });
    })
  )
    return 'Монеты выходят за край карты';
  if (tutorial !== undefined && (!tuple(tutorial, 2) || !tutorial.every(Number.isFinite)))
    return 'Проверьте обучение';
  if (
    hints.some((hint) => {
      return (
        !hint ||
        !tuple(hint.range, 2) ||
        !hint.range.every(Number.isFinite) ||
        (hint.text !== undefined && !message(hint.text)) ||
        (hint.highlight !== undefined && typeof hint.highlight !== 'boolean') ||
        [hint.until, hint.unusedAt, hint.y].some((n) => {
          return n !== undefined && !Number.isFinite(n);
        })
      );
    })
  )
    return 'Проверьте подсказки';
  if (
    !Array.isArray(arenas) ||
    arenas.some((arena) => {
      return (
        !arena ||
        !patrol(arena.patrol) ||
        !between(arena.hp, 1, 10) ||
        !between(arena.left, 0, width) ||
        !between(arena.trigger, 0, width) ||
        !track(arena.track) ||
        !tuple(arena.attack, 2) ||
        !arena.attack.every(Number.isFinite) ||
        arena.attack[0] < 0.5 ||
        !Array.isArray(arena.waves) ||
        arena.waves.length > 12 ||
        !arena.waves.every((v) => {
          return Number.isFinite(v) && Math.abs(v) >= 20;
        }) ||
        !Array.isArray(arena.hints) ||
        !arena.hints.every(message) ||
        !message(arena.warning)
      );
    })
  )
    return 'Проверьте настройки босса';

  return '';
};

export const parseDraft = (json: string): Level => {
  const level = JSON.parse(json);

  // Older files and local drafts stored a single optional encounter.
  if (level && typeof level === 'object' && !('arenas' in level)) {
    level.arenas = 'arena' in level ? [level.arena] : [];
    delete level.arena;
  }

  if (level && typeof level === 'object' && 'arena' in level)
    throw new Error('Используйте только список arenas');
  const error = problem(level);

  if (error) throw new Error(error);

  return level;
};

const key = 'boom.editor';
let recent: Level | undefined;

export const readDraft = () => {
  if (recent) return recent;

  try {
    const json = localStorage.getItem(key);

    if (json) {
      recent = parseDraft(json);
      game.draftSaved = true;
    }
  } catch {
    // Invalid or unavailable storage must not prevent opening the editor.
  }

  return recent;
};

export const saveDraft = () => {
  recent = game.custom;

  try {
    localStorage.setItem(key, JSON.stringify(recent));
    game.draftSaved = true;
  } catch {
    game.draftSaved = false;
  }
};
