import { levels } from './levels.ts';
import { rules } from './rules.ts';
import type { Command, Device, TouchKey } from './screens.ts';
import type {
  Collectible,
  Enemy,
  Ledge,
  Mode,
  Pad,
  Particle,
  Player,
  Popup,
  Prize,
  Raft,
  Wave,
} from './types.ts';

export const spawnPlayer = (y: number): Player => {
  return {
    x: rules.player.spawnX,
    y,
    vx: 0,
    vy: 0,
    face: 1,
    on: true,
    coyote: rules.player.coyote,
    inv: 0,
    stun: 0,
    auto: false,
    shield: 0,
    wings: 0,
    diving: false,
    ride: null,
  };
};

class GameState {
  mode: Mode = 'title';
  stage = 0;
  get level() {
    return levels[this.stage];
  }
  get worldWidth() {
    return this.level.land[this.level.land.length - 1][1];
  }
  get boss() {
    return this.enemies.find((enemy) => {
      return enemy.boss;
    });
  }
  get battle() {
    const arena = this.level.arena;

    return arena && this.player.x > arena.trigger && this.boss?.hp ? arena : undefined;
  }
  get gateX() {
    return this.worldWidth - rules.gate.offset;
  }
  get remaining() {
    return this.enemies.filter((enemy) => {
      return enemy.hp > 0;
    });
  }
  player = spawnPlayer(this.level.land[0][2]);
  camera = 0;
  clock = 0;
  time = 0;
  shake = 0;
  freeze = 0;
  checkpoint: [number, number] = [this.player.x, this.player.y];
  keys = new Set<string>();
  device: Device = 'keyboard';
  pointers = new Map<number, TouchKey | ''>();
  padKeys: Set<string> | null = null;
  jumpBuffer = 0;
  hover: Command | '' = '';
  score = 0;
  coins = 0;
  lives = rules.lives;
  combo = 0;
  found = 0;
  enterScore = 0;
  enterCoins = 0;
  best = 0;
  muted = false;
  musicOff = false;
  enemies: Enemy[] = [];
  ledges: Ledge[] = [];
  tokens: Collectible[] = [];
  jewels: Collectible[] = [];
  pads: Pad[] = [];
  rafts: Raft[] = [];
  shockwaves: Wave[] = [];
  prizes: Prize[] = [];
  particles: Particle[] = [];
  pops: Popup[] = [];
}
export const game = new GameState();

export const resetKeys = () => {
  game.keys.clear();
  game.pointers.clear();
  game.jumpBuffer = 0;
};

export const loadPreferences = () => {
  try {
    game.best = Number(localStorage.getItem('boom.best')) || 0;
    game.muted = localStorage.getItem('boom.mute') === 'true';
    game.musicOff = localStorage.getItem('boom.musicOff') === 'true';
  } catch {
    /* Storage is optional in file:// contexts. */
  }
};

export const save = () => {
  game.best = Math.max(game.score, game.best);

  try {
    localStorage.setItem('boom.best', String(game.best));
    localStorage.setItem('boom.mute', String(game.muted));
    localStorage.setItem('boom.musicOff', String(game.musicOff));
  } catch {
    /* Keep playing if persistence is unavailable. */
  }
};
