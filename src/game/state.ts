import { levels } from './levels.ts';
import type {
  Collectible,
  Enemy,
  Ledge,
  Mode,
  Particle,
  Player,
  Point,
  Popup,
  Prize,
  Raft,
  Wave,
} from './types.ts';

export const spawnPlayer = (y: number): Player => {
  return {
    x: 57,
    y,
    vx: 0,
    vy: 0,
    face: 1,
    on: true,
    coyote: 0.1,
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
      return enemy.z === 2;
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
  jumpBuffer = 0;
  hover = '';
  score = 0;
  coins = 0;
  lives = 3;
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
  pads: (Point & {
    /**
     * Seconds until the spring can launch the player again.
     */
    t: number;
  })[] = [];
  rafts: Raft[] = [];
  shockwaves: Wave[] = [];
  prizes: Prize[] = [];
  particles: Particle[] = [];
  pops: Popup[] = [];
}
export const game = new GameState();

export const resetKeys = () => {
  game.keys.clear();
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
