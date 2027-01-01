import assert from 'node:assert/strict';
import { test } from 'node:test';

import { currentHint } from '../src/game/hints.ts';
import { levels } from '../src/game/levels.ts';
import { send } from '../src/game/machine.ts';
import { buttonAt } from '../src/game/screens.ts';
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

test('a running jump stomps the first enemy and rebounds off the cap', () => {
  send('start');
  send('down', 'ArrowRight');
  tick(25);
  jump();
  tick(97);
  assert.equal(game.enemies[0].hp, 0);
  assert.equal(game.lives, 3);
  assert(game.player.vy < 0);
  assert.equal(game.player.y, 205);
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
    const y = game.player.y;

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

// Same input policy and expected results as the v1.3.0 JavaScript baseline.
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
    ['clear', 22, 3450],
    ['clear', 42, 7000],
    ['win', 64, 10900],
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
  const arena = original.arena!;
  const index =
    levels.push({
      ...original,
      ledges: [[120, 165, 3, 'wings']],
      jewels: [[100, 222]],
      arena: { ...arena, trigger: 98, attack: [1, 0.8], waves: [-100], hp: 2 },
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
