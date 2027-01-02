import { expect, test } from '@jest/globals';

import {
  copy,
  edgeAt,
  emptyLevel,
  hitTest,
  move,
  place,
  remove,
  resize,
} from '../../src/editor/model.ts';
import { spawnCoins } from '../../src/game/coins.ts';
import { parseDraft, problem } from '../../src/game/draft.ts';
import { levels } from '../../src/game/levels.ts';

test.each(levels)('$name round-trips as an independent editor draft', (level) => {
  const draft = parseDraft(JSON.stringify(level));

  expect(draft).toEqual(level);
  expect(draft.land).not.toBe(level.land);
});

test('cutting, filling and moving terrain keeps the start and exit on solid ground', () => {
  const level = emptyLevel();

  place(level, 'pit', { x: 320, y: 240 });
  expect(level.land).toEqual([
    [0, 288, 232],
    [352, 1536, 232],
  ]);
  const target = place(level, 'land', { x: 320, y: 212 });

  move(level, target, 80, -20);
  expect(level.land[1]).toEqual([288, 352, 192]);
  expect(problem(level)).toBe('');
  remove(level, target);
  remove(level, ['land', 0]);
  expect(problem(level)).not.toBe('');
});

test('placement snaps patrols to the ground, dragging preserves range and speed', () => {
  const level = emptyLevel();
  const target = place(level, 'enemies', { x: 300, y: 220 });

  expect(hitTest(level, { x: 300, y: 225 })).toEqual(target);
  move(level, target, 100, 2, true);
  expect(level.enemies).toEqual([[352, 448, 232, 45]]);
  remove(level, target);
  expect(level.enemies).toHaveLength(0);
});

test('bosses have independent patrols, triggers, health and JSON entries', () => {
  const level = emptyLevel();
  const first = place(level, 'arena', { x: 570, y: 232 });
  const second = place(level, 'arena', { x: 810, y: 232 });
  const trigger = level.arenas[0].trigger;

  move(level, first, 100, 0);
  level.arenas[0].hp = 5;
  resize(level, second, 'right', 20);
  expect(level.arenas[0].trigger).toBe(trigger + 100);
  expect(level.arenas[1].hp).toBe(3);
  expect(level.arenas[1].patrol).toEqual([722, 918, 232, 65]);
  expect(hitTest(level, { x: 820, y: 209 })).toEqual(second);
  expect(parseDraft(JSON.stringify(level))).toEqual(level);
  remove(level, first);
  expect(level.arenas).toHaveLength(1);
  expect(level.arenas[0].patrol[1]).toBe(918);
});

test('legacy drafts with and without a boss reopen', () => {
  const { arenas, ...old } = levels[2];

  expect(parseDraft(JSON.stringify({ ...old, arena: arenas[0] }))).toEqual(levels[2]);
  expect(parseDraft(JSON.stringify(old)).arenas).toEqual([]);
});

test('the gap between two pieces of ground has its own handles and moves as a unit', () => {
  const level = emptyLevel();
  const pit = place(level, 'pit', { x: 320, y: 232 });

  expect(hitTest(level, { x: 320, y: 250 })).toEqual(pit);
  expect(edgeAt(level, pit, { x: 288, y: 260 })).toBe('left');
  resize(level, pit, 'left', -40);
  resize(level, pit, 'right', 55);
  move(level, pit, 10, 0);
  expect(level.land).toEqual([
    [0, 258, 232],
    [417, 1536, 232],
  ]);
  resize(level, pit, 'left', -1000);
  resize(level, pit, 'right', 2000);
  expect(problem(level)).toBe('');
  remove(level, pit);
  expect(level.land).toEqual(emptyLevel().land);
});

test('resize handles keep the opposite end fixed when stretching rows and platforms', () => {
  const level = emptyLevel();
  const ledge = place(level, 'ledges', { x: 300, y: 130 });

  expect(edgeAt(level, ledge, { x: 336, y: 130 })).toBe('right');
  resize(level, ledge, 'right', 50);
  resize(level, ledge, 'left', -24);
  expect(level.ledges[0]).toEqual([240, 118, 6, 'shield']);
  const platform = place(level, 'floats', { x: 320, y: 175 });

  resize(level, platform, 'left', -40);
  expect(level.floats[0]).toEqual([300, 175, 112, 0, 'grass']);
  const coins = place(level, 'coinPaths', { x: 300, y: 90 });

  resize(level, coins, 'left', -24);
  expect(level.coinPaths[0]).toEqual([228, 107, 6, 'run']);
  resize(level, ['land', 0], 'right', 400);
  expect(level.land[0][1]).toBe(1936);
  expect(problem(level)).toBe('');
});

test('hit testing follows the actual coin arc and the topmost object', () => {
  const level = copy(levels[0]);
  const point = spawnCoins(level.coinPaths[0])[2];

  expect(hitTest(level, point)).toEqual(['coinPaths', 0]);
  const gem = place(level, 'jewels', point);

  expect(hitTest(level, point)).toEqual(gem);
  move(level, gem, 50, 40);
  expect(hitTest(level, point)).toEqual(['coinPaths', 0]);
  expect(levels[0].jewels).toHaveLength(3);
});

test.each([
  { land: [] },
  {
    land: [
      [0, 530, 230],
      [510, 640, 230],
    ],
  },
  {
    land: [
      [0, 20, 232],
      [200, 640, 232],
    ],
  },
  {
    land: [
      [0, 560, 232],
      [615, 640, 232],
    ],
  },
  { scenery: 'missing' },
  { track: 'missing' },
  { arenas: [{ patrol: [0, 20, 230, 1] }] },
  { floats: [[20, 94, 100, 10, 'bad']] },
  { hints: [null] },
  { coinPaths: [[12, 43, 100000000, 'run']] },
  { ledges: [[30, 100, 2, 'missing']] },
  { enemies: [[400, 300, 200, 60]] },
  { pads: [[60, null]] },
])('rejects invalid imported data %j', (changes) => {
  expect(() => {
    parseDraft(JSON.stringify({ ...emptyLevel(), ...changes }));
  }).toThrow();
});

test('all coins stay visible when a jump path is dragged to a corner', () => {
  const level = emptyLevel();

  level.coinPaths.push([200, 232, 6, 'jump']);
  move(level, ['coinPaths', 0], 2000, -500);
  expect(problem(level)).toBe('');
  const coins = spawnCoins(level.coinPaths[0]);

  expect(coins[coins.length - 1].x).toBe(1536 - 8);
  expect(
    Math.min(
      ...coins.map(({ y }) => {
        return y;
      })
    )
  ).toBe(9);
  level.coinPaths[0][0]++;
  expect(problem(level)).not.toBe('');
});

test('a large boss roster survives the same formatted JSON as a downloaded map', () => {
  const level = emptyLevel();

  for (let i = 0; i < 400; i++) place(level, 'arena', { x: i + 300, y: 232 });
  const restored = parseDraft(JSON.stringify(level, null, 2));

  expect(restored.arenas).toHaveLength(400);
  expect(restored.arenas[399]).toEqual(level.arenas[399]);
});
