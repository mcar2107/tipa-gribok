import assert from 'node:assert/strict';

import { expect, test } from '@jest/globals';

import { emptyLevel, place } from '../src/editor/model.ts';
import { currentHint } from '../src/game/hints.ts';
import { levels } from '../src/game/levels.ts';
import { send } from '../src/game/machine.ts';
import { rules } from '../src/game/rules.ts';
import { buttonAt, touchAt } from '../src/game/screens.ts';
import { game } from '../src/game/state.ts';

const tick = (n: number) => {
  for (let i = 0; i < n; i++) send('tick');
};

const airborne = (x: number, y: number) => {
  Object.assign(game.player, { x, y, on: false, vy: 0 });
};

const jump = () => {
  send('up', 'Space');
  send('down', 'Space');
};

test('a running jump collects the first arc and rebounds off the enemy cap', () => {
  send('start');
  send('down', 'ArrowRight');
  tick(25);
  jump();
  tick(97);
  assert.equal(game.coins, 5);
  assert.equal(game.enemies[0].hp, 0);
  assert.equal(game.lives, 3);
  assert(game.player.vy < 0);
  assert.equal(game.player.y, 205);
});

test('running over the spring collects the whole coin arc before landing', () => {
  send('start');
  game.player.x = 1450;
  send('down', 'ArrowRight');
  tick(40);
  assert(game.player.auto);
  tick(120);
  assert(!game.player.on);
  assert.equal(game.coins, 9);
});

test('a tap just before landing triggers one short jump on the next step', () => {
  send('start');
  const player = game.player;
  const floor = player.y;

  airborne(player.x, floor - 1);
  player.coyote = 0;
  player.vy = 150;
  send('down', 'Space');
  send('up', 'Space');
  tick(1);
  expect(player.on).toBe(true);
  expect(game.jumpBuffer).toBeGreaterThan(0);

  tick(1);
  expect(player.on).toBe(false);
  expect(player.vy).toBeCloseTo(
    rules.player.shortJump + rules.player.fall.gravity * rules.step
  );
  tick(120);
  expect(player.on).toBe(true);
  expect(player.y).toBe(floor);
});

test('holding jump beyond the buffer does not auto-jump on landing', () => {
  send('start');
  const player = game.player;

  airborne(player.x, player.y - 40);
  player.coyote = 0;
  send('down', 'Space');
  tick(45);
  expect(player.on).toBe(true);
  send('down', 'Space', true);
  tick(1);
  expect(player.on).toBe(true);
  jump();
  tick(1);
  expect(player.vy).toBeLessThan(0);
});

test('blur freezes both clocks and cancels a pending jump until fresh input', () => {
  send('start');
  const clock = game.clock;

  send('down', 'Space');
  send('blur');
  send('clock', 1);
  tick(120);
  expect(game.mode).toBe('pause');
  expect(game.clock).toBe(clock);
  expect(game.time).toBe(0);
  send('go');
  send('clock', rules.step);
  tick(1);
  expect(game.clock).toBeCloseTo(clock + rules.step);
  expect(game.time).toBe(rules.step);
  expect(game.player.on).toBe(true);
});

test('audio controls work independently without resuming the paused game', () => {
  send('start');
  send('pause');
  const { muted, musicOff } = game;

  try {
    send('down', 'KeyM');
    send('down', 'KeyM', true);
    expect(game.muted).toBe(!muted);
    expect(game.musicOff).toBe(musicOff);
    send('pointer', buttonAt(game.mode, 256, 148));
    expect(game.musicOff).toBe(!musicOff);
    expect(game.muted).toBe(!muted);
    expect(game.mode).toBe('pause');
  } finally {
    game.muted = muted;
    game.musicOff = musicOff;
  }
});

test('a blocked gate points back to enemies and pays the life bonus only once', () => {
  send('start');
  game.player.x = game.gateX;
  game.lives = 2;
  tick(1);
  expect(game.mode).toBe('play');
  expect(currentHint(game.remaining)?.[0]).toBe(
    '← ОСТАЛОСЬ СОПЕРНИКОВ: ' + game.remaining.length
  );

  game.enemies = [];
  expect(currentHint(game.remaining)?.[0]).toBe('ВОРОТА ОТКРЫТЫ!  →');
  tick(1);
  expect(game.mode).toBe('clear');
  send('finish');
  tick(1);
  expect(game.score).toBe(2 * rules.gate.pointsPerLife);
});

test('retry rolls back only the current world and restores its pickups', () => {
  send('start');
  send('coin', game.tokens[0]);
  send('finish');
  const score = game.score;

  send('go');
  const coin = game.tokens[0];

  send('coin', coin);
  expect(game.coins).toBe(2);
  expect(game.score).toBeGreaterThan(score);
  game.lives = 1;
  send('damage', 'fall');
  expect(game.mode).toBe('lost');
  send('down', 'Enter');
  expect(game.stage).toBe(1);
  expect(game.score).toBe(score);
  expect(game.coins).toBe(1);
  expect(game.lives).toBe(rules.lives);
  expect(game.tokens[0]).not.toBe(coin);
  send('coin', game.tokens[0]);
  expect(game.coins).toBe(2);
});

test('the boss warning replaces the hit count until the attack fires', () => {
  send('start');
  send('load', 2);
  const arena = game.level.arenas[0];
  const boss = game.boss!;

  game.player.x = arena.trigger + 1;
  boss.charge = arena.attack[1];
  expect(currentHint(game.remaining)?.[0]).toBe(arena.hints[boss.hp - 1]);
  tick(1);
  expect(currentHint(game.remaining)?.[0]).toBe(arena.warning);
  expect(game.shockwaves).toHaveLength(0);

  boss.charge = arena.attack[0] - rules.step;
  tick(1);
  expect(game.shockwaves).toHaveLength(arena.waves.length);
  expect(currentHint(game.remaining)?.[0]).toBe(arena.hints[boss.hp - 1]);
});

test('down is inert on land and dives during ascent, apex and descent', () => {
  send('start');
  send('down', 'ArrowDown');
  tick(2);
  assert(!game.player.diving);
  assert.equal(game.player.y, 233);

  for (const n of [10, 48, 70]) {
    send('start');
    jump();
    tick(n);
    assert(!game.player.on);
    const y: number = game.player.y;

    send('down', 'ArrowDown');
    send('up', 'ArrowDown');
    tick(1);
    assert(game.player.y > y && game.player.diving && game.player.vy >= 315);
    tick(24);
    assert(game.player.on && !game.player.diving && game.player.y === 233);
  }
});
test('diving lands on bricks and balloons, rebounds on springs and enemies', () => {
  send('start');
  airborne(405, 142);
  game.player.vy = 180;
  send('down', 'ArrowDown');
  tick(10);
  assert(game.player.on && !game.player.diving && game.player.y === 165);
  send('start');
  airborne(game.enemies[0].x, 158);
  send('down', 'ArrowDown');
  tick(13);
  assert(
    game.enemies[0].hp === 0 &&
      game.player.vy < 0 &&
      !game.player.diving &&
      game.lives === 3
  );
  send('load', 2);
  const boss = game.boss!;

  airborne(boss.x, 125);
  send('down', 'ArrowDown');
  tick(13);
  assert(boss.hp === 2 && game.player.vy < 0 && !game.player.diving && game.lives === 3);
  send('load', 1);
  airborne(game.rafts[0].x, 130);
  send('down', 'ArrowDown');
  tick(20);
  assert(game.player.on && game.player.ride === game.rafts[0] && !game.player.diving);
  send('start');
  airborne(1514, 171);
  send('down', 'ArrowDown');
  tick(14);
  assert(game.player.auto && !game.player.diving && game.player.vy < 0);
});
test('collecting all three gems grants a shield', () => {
  send('start');

  for (const j of game.jewels) {
    airborne(j.x, j.y + 11);
    tick(1);
  }

  assert.equal(game.found, 3);
  assert.equal(game.player.shield, 1);
});
test('moving platforms carry the player, fragile ones fall and recover', () => {
  send('load', 1);
  const ride = game.rafts[0];

  airborne(ride.x, ride.y);
  tick(1);
  const dx = game.player.x - ride.x;

  tick(100);
  assert.equal(game.player.ride, ride);
  assert(Math.abs(game.player.x - ride.x - dx) < 0.01);
  send('load', 2);
  const bridge = game.rafts[0];

  airborne(bridge.x, bridge.y);
  tick(1);
  assert.equal(game.player.ride, bridge);
  tick(85);
  assert.equal(game.player.ride, null);
  assert(game.player.y > bridge.y);
  tick(220);
  assert.equal(bridge.t, 0);
});
test('boss attacks in both directions and fire costs a heart', () => {
  send('load', 2);
  game.player.x = 1915;
  game.boss!.charge = 3.599;
  tick(1);
  assert.equal(game.shockwaves.length, 2);
  game.player.x = game.shockwaves[0].x - 40;
  tick(26);
  assert.equal(game.lives, 2);
});

for (const [i, level] of levels.entries()) {
  test(
    level.name + ' — each coin path fits one running jump, spring bounce or ledge',
    () => {
      let offset = 0;

      for (const [x, y, count, kind] of level.coinPaths) {
        send('load', i);
        game.enemies = [];
        const coins = game.tokens.slice(offset, offset + count);
        const p = game.player;

        offset += count;
        p.x = kind === 'spring' ? x - rules.spring.halfWidth : x;
        p.y = y;
        p.vx = rules.player.speed;
        send('down', 'ArrowRight');
        tick(1);

        if (kind === 'jump') {
          assert(p.on);
          jump();
        }

        if (kind === 'spring') assert(p.auto);

        for (let frame = 0; frame < 2 / rules.step; frame++) {
          tick(1);
          if (kind === 'run' ? !p.on : p.on) break;
          if (kind === 'jump' && p.auto) break;
        }

        assert.equal(game.lives, rules.lives);
        assert.equal(
          coins.filter((coin) => {
            return coin.got;
          }).length,
          count,
          `${kind} at x=${x}`
        );
      }
    }
  );

  test(level.name + ' — every bonus block is solid and pays exactly once', () => {
    for (const j of level.ledges.keys()) {
      send('load', i);
      game.enemies = [];
      game.tokens = [];
      const row = game.ledges[j],
        p = game.player;

      p.x = row.left + 36;
      const floor = level.land.find(([a, b]) => {
        return a <= p.x && b >= p.x;
      })![2];

      p.y = floor;
      jump();
      let highest = floor;

      for (let n = 0; n < 156; n++) {
        tick(1);
        highest = Math.min(highest, p.y);
      }

      assert.equal(highest, row.top + 47);
      assert.equal(p.y, floor);
      assert(row.used);
      assert.equal(game.prizes.length, 0);
      assert.equal(p.shield, j % 2 ? 0 : 1);
      assert.equal(p.wings > 0, !!(j % 2));
      jump();
      tick(120);
      assert.equal(p.shield, j % 2 ? 0 : 1);
      assert.equal(game.prizes.length, 0);

      if (p.wings) {
        assert(p.wings < 14);
        tick(1800);
        assert.equal(p.wings, 0);
      }

      if (p.shield) {
        send('damage', 'contact');
        assert.equal(p.shield, 0);
        assert.equal(game.lives, 3);
      }

      airborne(p.x, row.top - 2);
      p.vy = 100;
      tick(10);
      assert.equal(p.y, row.top);
      send('down', 'ArrowDown');
      tick(10);
      assert.equal(p.y, row.top);
    }
  });
}

test('blocks stop lateral motion on both sides and ordinary bricks give no prize', () => {
  send('start');
  airborne(350, 180);
  game.player.vx = 201;
  send('down', 'ArrowRight');
  tick(10);
  assert.equal(game.player.x, 359);
  send('start');
  airborne(480, 171);
  game.player.vx = -201;
  send('down', 'ArrowLeft');
  tick(10);
  assert.equal(game.player.x, 473);
  send('start');
  game.player.x = 380;
  jump();
  tick(15);
  assert(!game.ledges[0].used);
  assert.equal(game.prizes.length, 0);
  assert(game.player.y >= 212);
  send('start');
  game.player.wings = 15;
  jump();
  tick(62);
  assert(game.player.y < 110);
});
test('pause clears input, falling uses the checkpoint, retry restores lives', () => {
  send('start');
  send('down', 'ArrowRight');
  tick(115);
  assert.equal(game.lives, 2);
  send('pause');
  const pos = game.player.x;

  tick(200);
  assert.equal(game.player.x, pos);
  send('pause');
  assert.equal(game.keys.size, 0);
  send('start');
  airborne(574, 234);
  tick(70);
  assert.equal(game.lives, 2);
  assert(game.player.x < 100);
  airborne(574, 234);
  tick(68);
  airborne(574, 234);
  tick(68);
  assert.equal(game.mode, 'lost');
  send('go');
  assert.equal(game.lives, 3);
  assert.equal(game.mode, 'play');
});

// Same input policy as the v1.3.0 JavaScript baseline.
test('play through all worlds with keyboard controls, then restart', () => {
  send('start');
  const results = [];

  for (let i = 0; i < levels.length; i++) {
    const p = game.player;

    for (let frame = 0; game.mode === 'play' && frame < 7200; frame++) {
      const enemy = game.enemies.find((b) => {
        return b.hp;
      });
      const target = enemy ? enemy.x : game.worldWidth - 11;
      const next = game.level.land.find((f) => {
        return f[0] > p.x;
      });
      const land = game.level.land.find((f) => {
        return p.x >= f[0] && p.x <= f[1];
      });
      const gap = land && next && land[1] - p.x < 24 && target > land[1];
      const dx = target - p.x,
        aim = dx - p.vx * 0.07;

      send('up', 'ArrowRight');
      send('up', 'ArrowLeft');
      const fromRaft =
        p.ride &&
        p.ride.kind !== 'bridge' &&
        (i !== 0 || (p.x > 1560 && p.x < 1700)) &&
        p.x >= p.ride.x - 6;
      const bridge = i === 2 && land && [390, 1232].includes(land[1]);
      const onSpring =
        p.auto && i === 0 && p.x >= 630 && p.x < 1890 && p.y < 216 && !game.combo;

      if ((!p.auto || onSpring) && Math.abs(aim) > 3)
        send('down', aim > 0 ? 'ArrowRight' : 'ArrowLeft');
      const nearEnemy =
        enemy && Math.abs(dx) < (enemy.z === 2 ? 103 : 81) && land && enemy.x < land[1];
      const step =
        p.ride?.kind === 'bridge' &&
        ((p.x > 547 && p.x < 600) || (p.x > 1270 && p.x < 1320));

      if (p.on && (fromRaft || (gap && !bridge) || nearEnemy || step)) jump();
      tick(1);
    }

    results.push([game.mode, game.coins, game.score]);
    send('go');
  }

  assert.deepEqual(results, [
    ['clear', 20, 3350],
    ['clear', 49, 7350],
    ['win', 74, 11550],
  ]);
  assert.equal(game.stage, 0);
  assert.equal(game.score, 0);
  assert.equal(game.mode, 'play');
});

test('keyboard and pointer use the same pause, retry and menu transitions', () => {
  const click = (x: number, y: number) => {
    send('pointer', buttonAt(game.mode, x, y));
  };

  send('menu');
  click(256, 154);
  send('down', 'KeyD');
  tick(5);
  const player = game.player;

  click(488, 22);
  assert.equal(game.mode, 'pause');
  assert.equal(game.keys.size, 0);
  assert.equal(buttonAt(game.mode, 256, 148), 'music');
  send('blur');
  send('down', 'Enter', true);
  assert.equal(game.mode, 'pause');
  send('down', 'Space');
  assert.equal(game.player, player);
  assert.equal(game.jumpBuffer, 0);
  send('down', 'Escape');
  click(199, 202);
  assert.notEqual(game.player, player);
  assert.equal(game.mode, 'play');
  send('blur');
  send('down', 'KeyQ');
  assert.equal(game.mode, 'title');
  send('down', 'KeyR');
  assert.equal(game.mode, 'title');
});

test('contact consumes a shield first, falling bypasses shield and invulnerability', () => {
  send('start');
  game.lives = 1;
  game.player.shield = 2;
  send('damage', 'contact');
  send('damage', 'contact');
  assert.equal(game.player.shield, 1);
  assert.equal(game.lives, 1);
  assert.deepEqual(
    game.pops.map((p) => {
      return p.s;
    }),
    ['ЩИТ']
  );
  send('pause');
  send('damage', 'fall');
  assert.equal(game.lives, 1);
  send('go');
  send('damage', 'fall');
  assert.equal(game.player.shield, 1);
  assert.equal(game.lives, 0);
  assert.equal(game.mode, 'lost');
});

test('fatal enemy contact stops the tick before coin pickup and gate scoring', () => {
  send('start');
  game.lives = 1;
  const enemy = game.enemies[0];
  const coin = { x: enemy.x, y: enemy.y - 11 };

  game.player.x = enemy.x;
  game.tokens = [coin];
  game.coins = 9;
  tick(1);
  assert.equal(game.mode, 'lost');
  assert.equal(game.coins, 9);
  assert.equal(game.score, 0);
  assert.equal(game.lives, 0);
});

test('a pickup pays once and a tenth coin restores a life or awards points', () => {
  send('start');
  game.coins = 9;
  game.lives = 2;
  const [a, b] = game.tokens;

  send('coin', a);
  send('coin', a);
  assert.equal(game.lives, 3);
  assert.equal(game.coins, 10);
  assert.equal(game.score, 50);
  assert.equal(game.particles.length, 6);
  game.coins = 19;
  send('coin', b);
  assert.equal(game.score, 250);
  assert.deepEqual(
    game.pops.map((p) => {
      return p.s;
    }),
    ['+1', '+150']
  );
});

test('a new final world takes its bonuses, gem count and arena from the level data', () => {
  const original = levels[2];
  const arena = original.arenas[0];
  const index =
    levels.push({
      ...original,
      ledges: [[120, 165, 3, 'wings']],
      jewels: [[100, 222]],
      arenas: [{ ...arena, trigger: 98, attack: [1, 0.8], waves: [-100], hp: 2 }],
      hints: [{ range: [0, 150], text: 'БОНУС', unusedAt: 120 }],
    }) - 1;

  try {
    send('start');
    send('load', index);
    const boss = game.boss!;

    assert.equal(game.ledges[0].kind, 'wings');
    assert.equal(currentHint(game.remaining)?.[0], 'БОНУС');
    game.ledges[0].used = true;
    assert.equal(currentHint(game.remaining), undefined);
    assert.equal(boss.hp, 2);
    assert.equal(game.player.x < 98, true);
    game.player.x = 100;
    boss.charge = 0.999;
    tick(1);
    assert.equal(game.battle?.track, 'boss');
    assert.equal(game.player.shield, 1);
    assert.equal(game.shockwaves.length, 1);
    assert.equal(game.shockwaves[0].v, -100);
    game.enemies = [];
    game.player.x = game.gateX;
    tick(1);
    assert.equal(game.mode, 'win');
  } finally {
    levels.pop();
    send('start');
  }
});

test('two fingers run and jump independently, then swipe down to dive and turn', () => {
  send('start');
  send('pointer', '', 1, touchAt(80, 250, 640));
  send('slide', 1, 115, 250);
  tick(10);
  send('pointer', '', 2, touchAt(580, 220, 640));
  send('slide', 2, 580, 180);
  tick(12);
  expect(game.player.vx).toBeGreaterThan(0);
  expect(game.player.vy).toBeLessThan(0);
  send('slide', 2, 580, 120);
  expect(game.jumpBuffer).toBeLessThanOrEqual(0);
  send('slide', 2, 580, 150);
  expect(game.player.diving).toBe(true);
  send('lift', 2);
  expect(game.keys).toEqual(new Set(['TouchRight']));
  send('slide', 1, 42, 250);
  tick(24);
  expect(game.player.vx).toBeLessThan(0);
  send('slide', 1, 80, 250);
  tick(24);
  expect(game.player.vx).toBe(0);
  send('lift', 1);
  send('slide', 1, 130, 250);
  expect(game.keys.size).toBe(0);
});

test('taps and jitter stay neutral, and only the first left finger controls the stick', () => {
  send('start');
  send('pointer', '', 1, touchAt(90, 220, 640));
  send('slide', 1, 93, 80);
  send('pointer', '', 2, touchAt(500, 200, 640));
  send('slide', 2, 499, 195);
  send('lift', 2);
  send('pointer', '', 3, touchAt(160, 200, 640));
  send('slide', 3, 40, 200);
  tick(5);
  expect(game.player.on).toBe(true);
  expect(game.player.vx).toBe(0);
  expect(game.keys.size).toBe(0);
  send('lift', 1);
  send('pointer', '', 4, touchAt(200, 140, 640));
  send('slide', 4, 180, 140);
  expect(game.keys).toEqual(new Set(['TouchLeft']));
});

test('a quick swipe jumps short while a held swipe jumps high and a fresh swipe dives', () => {
  send('start');
  send('pointer', '', 1, touchAt(500, 260, 640));
  send('slide', 1, 500, 205);
  send('lift', 1);
  tick(10);
  const shortY = game.player.y;

  send('start');
  send('pointer', '', 2, touchAt(500, 260, 640));
  send('slide', 2, 500, 205);
  tick(10);
  expect(game.player.y).toBeLessThan(shortY);
  send('lift', 2);
  send('pointer', '', 3, touchAt(500, 110, 640));
  send('slide', 3, 500, 160);
  expect(game.player.diving).toBe(true);
});

test('releasing a mouse click preserves a swipe and physical keys, pause clears both hands', () => {
  send('start');
  send('down', 'Space');
  send('pointer', '', 1);
  expect(game.keys.has('TouchJump')).toBe(true);
  send('pointer', '', 2, touchAt(500, 220, 640));
  send('slide', 2, 500, 170);
  send('lift', 1);
  expect(game.keys).toEqual(new Set(['Space', 'TouchJump']));
  send('lift', 2);
  expect(game.keys).toEqual(new Set(['Space']));
  send('pointer', '', 3, touchAt(90, 220, 640));
  send('slide', 3, 120, 220);
  send('pointer', 'pause', 4, touchAt(620, 20, 640));
  expect(game.mode).toBe('pause');
  expect(game.pointers.size).toBe(0);
  send('go');
  send('slide', 3, 50, 220);
  tick(1);
  expect(game.player.vx).toBe(0);
  expect(game.player.on).toBe(true);
});

test('controller buttons trigger once, with pause taking priority over jump', () => {
  send('menu');
  send('pad', new Set(['PadJump']));
  send('pad', new Set(['PadJump']));
  tick(2);
  expect(game.mode).toBe('play');
  expect(game.player.on).toBe(true);
  send('pad', new Set(['PadRight']));
  tick(25);
  send('pad', new Set(['PadRight', 'PadJump']));
  tick(97);
  expect(game.enemies[0].hp).toBe(0);
  send('pad', new Set());
  send('pad', new Set(['PadPause', 'PadJump']));
  send('pad', new Set(['PadPause', 'PadJump']));
  expect(game.mode).toBe('pause');
  expect(game.keys.size).toBe(0);
  send('pad', new Set(['PadRestart']));
  expect(game.mode).toBe('play');
  expect(game.enemies[0].hp).toBe(1);
  send('pad', new Set(['PadPause']));
  send('pad', new Set(['PadQuit']));
  expect(game.mode).toBe('title');
  send('pad', null);
});

test('controller input is ignored in the background and disconnection pauses play', () => {
  send('start');
  send('pad', new Set(['PadJump']));
  tick(10);
  send('pad', new Set(['PadDive']));
  expect(game.player.diving).toBe(true);
  send('blur');
  send('pad', new Set(['PadJump']), false);
  send('pad', new Set(['PadJump']));
  expect(game.mode).toBe('pause');
  send('pad', new Set());
  send('pad', new Set(['PadPause']));
  expect(game.mode).toBe('play');
  send('pad', new Set(['PadLeft']));
  tick(12);
  expect(game.player.vx).toBeLessThan(0);
  send('pad', null);
  expect(game.mode).toBe('pause');
  expect(game.keys.size).toBe(0);
});

test('a held stick moves after Start without immediately pausing again', () => {
  send('menu');
  send('pad', new Set(['PadRight']));
  send('pad', new Set(['PadPause', 'PadRight']));
  send('pad', new Set(['PadPause', 'PadRight']));
  tick(10);
  expect(game.mode).toBe('play');
  expect(game.player.x).toBeGreaterThan(rules.player.spawnX);
  send('down', 'ArrowRight');
  send('pad', new Set());
  expect(game.keys).toEqual(new Set(['ArrowRight']));
  send('pad', null);
});

test('the editor freezes simulation and previews a separate, restartable world', () => {
  send('menu');
  send('pointer', buttonAt('title', 255, 191));
  expect(game.mode).toBe('editor');
  expect(game.level).not.toBe(levels[0]);
  const custom = { ...levels[1], name: 'ПРОБА' };

  send('layout', custom);
  tick(50);
  expect(game.time).toBe(0);
  expect(game.rafts).toHaveLength(custom.floats.length);
  send('down', 'KeyP');
  send('down', 'ArrowRight');
  tick(25);
  expect(game.player.x).toBeGreaterThan(rules.player.spawnX);
  send('down', 'Escape');
  send('down', 'KeyR');
  expect(game.player.x).toBe(rules.player.spawnX);
  expect(game.level).toBe(custom);
  send('pause');
  send('down', 'KeyQ');
  expect(game.mode).toBe('editor');
  expect(game.level).toBe(custom);
  send('down', 'Escape');
  expect(game.mode).toBe('title');
  send('go');
  expect(game.level).toBe(levels[0]);
});

test('finishing a draft returns to editing instead of advancing or saving a record', () => {
  send('menu');
  send('down', 'KeyE');
  const course = { ...levels[0], enemies: [] };
  const record = game.best;

  send('layout', course);
  send('preview');
  game.score = record + 500;
  send('save');
  expect(game.best).toBe(record);
  game.player.x = game.gateX;
  tick(1);
  expect(game.mode).toBe('win');
  expect(game.best).toBe(record);
  send('go');
  expect(game.mode).toBe('editor');
  expect(game.level).toBe(course);
  expect(game.score).toBe(0);
  send('menu');
});

test('a failed preview offers the editor even when the spawn is unsafe', () => {
  send('menu');
  send('edit');
  send('preview');
  game.lives = 1;
  game.player.y = 400;
  tick(1);
  expect(game.mode).toBe('lost');
  send('go');
  expect(game.mode).toBe('editor');
  send('menu');
});

const preview = (level: ReturnType<typeof emptyLevel>) => {
  send('menu');
  send('edit');
  send('layout', level);
  send('preview');
};

test.each(['enemies', 'arena'] as const)(
  'digging under %s makes it fall and unlocks the gate without a stomp',
  (kind) => {
    const level = emptyLevel();

    place(level, kind, { x: 310, y: 232 });
    place(level, 'pit', { x: 310, y: 232 });
    preview(level);
    const enemy = game.enemies[0];

    tick(10);
    expect(enemy.y).toBeGreaterThan(232);
    expect(enemy.vy).toBeCloseTo(rules.player.fall.gravity * rules.step * 10);
    expect(enemy.on).toBe(false);
    tick(50);
    expect(game.remaining).toHaveLength(0);
    expect(game.score).toBe(0);
    expect(game.lives).toBe(rules.lives);
    expect(game.battle).toBeUndefined();
    game.player.x = game.gateX;
    tick(1);
    expect(game.mode).toBe('win');
    send('menu');
  }
);

test('a patrol walks off a cliff and lands on lower ground without changing the checkpoint', () => {
  const level = emptyLevel();

  level.land = [
    [0, 220, 232],
    [244, 1536, 170],
  ];
  level.enemies = [[120, 410, 170, 100]];
  preview(level);
  tick(30);
  const checkpoint = game.checkpoint;

  tick(60);
  expect(game.enemies[0].y).toBe(232);
  expect(game.enemies[0].on).toBe(true);
  expect(game.checkpoint).toEqual(checkpoint);
  send('menu');
});

test('blocks support patrols and turn enemies that walk into their sides', () => {
  const level = emptyLevel();

  level.ledges = [[300, 210, 4, 'shield']];
  level.enemies = [
    [300, 410, 130, 20],
    [320, 540, 232, 80],
  ];
  preview(level);
  tick(60);
  const [above, beside] = game.enemies;

  expect(above.y).toBe(210);
  expect(above.on).toBe(true);
  expect(beside.v).toBe(80);
  expect(beside.x).toBeGreaterThan(396);
  send('menu');
});

test('a spring launches an enemy into the bonus brick without launching the player', () => {
  const level = emptyLevel();

  level.pads = [[300, 232]];
  level.enemies = [[295, 305, 232, 10]];
  level.ledges = [[264, 130, 3, 'shield']];
  preview(level);
  tick(1);
  expect(game.enemies[0].vy).toBe(rules.spring.launch);
  expect(game.player.auto).toBe(false);
  tick(18);
  expect(game.ledges[0].used).toBe(true);
  expect(game.enemies[0].vy).toBeGreaterThanOrEqual(0);
  expect(game.player.y).toBe(232);
  expect(game.prizes).toHaveLength(1);
  send('menu');
});

test('a moving platform carries a creep and a fragile bridge drops another into the pit', () => {
  const level = emptyLevel();

  level.land = [
    [0, 200, 232],
    [700, 1536, 232],
  ];
  level.floats = [
    [310, 190, 96, 22, 'balloon'],
    [560, 232, 72, 0, 'bridge'],
  ];
  level.enemies = [
    [210, 410, 190, 5],
    [510, 610, 232, 5],
  ];
  preview(level);
  tick(1);
  const [rider, walker] = game.enemies;

  expect(rider.ride).toBe(game.rafts[0]);
  const dx = rider.x - game.rafts[0].x;

  expect(game.rafts[1].t).toBeGreaterThan(0);
  tick(120);
  expect(rider.x - game.rafts[0].x).toBeCloseTo(dx - 5);
  expect(walker.ride).toBeNull();
  expect(walker.y).toBeGreaterThan(232);
  tick(30);
  expect(game.remaining).toEqual([rider]);
  send('menu');
});

test('boss triggers, charges, waves, music and defeats are independent', () => {
  const level = emptyLevel();

  place(level, 'arena', { x: 430, y: 232 });
  place(level, 'arena', { x: 920, y: 232 });
  const [a, b] = level.arenas;

  a.hp = 1;
  b.track = 'canyon';
  b.waves = [122];
  b.attack = [1, 0.8];
  b.warning = 'БЕРЕГИСЬ!';
  preview(level);
  const [first, second] = game.enemies;

  game.player.x = 300;
  tick(3);
  expect(first.charge).toBeGreaterThan(0);
  expect(second.charge).toBe(0);
  expect(game.battle).toBe(a);
  game.player.x = 780;
  first.charge = a.attack[0] - rules.step;
  second.charge = 0.9;
  tick(1);
  expect(currentHint(game.remaining)?.[0]).toBe(b.warning);
  expect(game.battle).toBe(b);
  expect(game.shockwaves).toHaveLength(2);
  tick(13);
  expect(game.shockwaves).toHaveLength(3);
  send('stomp', first);
  expect(game.remaining).toEqual([second]);
  expect(game.shockwaves).toHaveLength(1);
  expect(game.shockwaves[0].owner).toBe(second);
  expect(game.shockwaves[0].v).toBe(122);
  expect(game.battle).toBe(b);
  send('pause');
  send('restart');
  expect(game.remaining).toHaveLength(2);
  expect(game.shockwaves).toHaveLength(0);
  send('menu');
});

test('editor support updates immediately when a pit replaces the floor and a platform fills it', () => {
  const level = emptyLevel();

  place(level, 'enemies', { x: 270, y: 232 });
  send('menu');
  send('edit');
  send('layout', level);
  expect(game.enemies[0].on).toBe(true);
  place(level, 'pit', { x: 270, y: 232 });
  send('layout', level);
  expect(game.enemies[0].on).toBe(false);
  place(level, 'floats', { x: 270, y: 232 });
  send('layout', level);
  expect(game.enemies[0].ride).toBe(game.rafts[0]);
  send('menu');
});
