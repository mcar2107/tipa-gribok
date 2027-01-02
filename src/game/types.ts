import type { Track } from './music.ts';

export type Mode = 'title' | 'editor' | 'play' | 'pause' | 'lost' | 'win' | 'clear';
export type Bonus = 'shield' | 'wings';
export type Ground = [left: number, right: number, top: number];

export type Patrol = [left: number, right: number, y: number, speed: number];
export type Hint = {
  /**
   * Open interval of player positions in world pixels.
   */
  range: [number, number];
  /**
   * Text displayed in the banner, defaults to the level name.
   */
  text?: string;
  /**
   * Hide after this many seconds of play.
   */
  until?: number;
  /**
   * Show until the ledge at this x coordinate releases its prize.
   */
  unusedAt?: number;
  /**
   * Screen y coordinate in pixels.
   */
  y?: number;
  /**
   * Highlight this message in gold.
   */
  highlight?: boolean;
};

export type Arena = {
  /**
   * Boss patrol in pixels and pixels per second.
   */
  patrol: Patrol;
  /**
   * Number of stomps needed to win.
   */
  hp: number;
  /**
   * Left edge in pixels where waves disappear.
   */
  left: number;
  /**
   * Start charging and playing battle music past this x coordinate in pixels.
   */
  trigger: number;
  /**
   * Track while the boss is active.
   */
  track: Track;
  /**
   * Seconds between attacks and seconds elapsed when the warning appears.
   */
  attack: [interval: number, warnAt: number];
  /**
   * Horizontal wave speeds in pixels per second.
   */
  waves: number[];
  /**
   * One message per hit point, starting with one remaining hit.
   */
  hints: string[];
  /**
   * Message while a wave is about to launch.
   */
  warning: string;
};

export type CoinPath = [
  x: number,
  y: number,
  coins: number,
  kind: 'run' | 'jump' | 'spring',
  gapAfter?: number,
];

export type Level = {
  /**
   * Background preset independent of the campaign order.
   */
  scenery: 'meadow' | 'canyon' | 'castle';
  /**
   * Music outside the boss arena.
   */
  track: Track;
  /**
   * Ordered hints, first match wins.
   */
  hints: Hint[];
  /**
   * Keyboard tutorial limits in seconds and world pixels.
   */
  tutorial?: [until: number, beforeX: number];
  /**
   * Independent boss encounters, each with its own patrol and attack settings.
   */
  arenas: Arena[];
  /**
   * Level name shown in the game.
   */
  name: string;
  /**
   * Solid ground segments. Gaps between segments are pits.
   */
  land: Ground[];
  /**
   * Brick rows given by their top left corner and block count.
   */
  ledges: [x: number, y: number, blocks: number, bonus: Bonus][];
  /**
   * Patrol limits and ground height in pixels, speed in pixels per second.
   */
  enemies: Patrol[];
  /**
   * World coordinates in pixels of the first coin's support, jump takeoff or
   * spring base. Optionally leave room for a crystal after the given coin count.
   */
  coinPaths: CoinPath[];
  /**
   * Spring positions measured at the centre of the base.
   */
  pads: [x: number, y: number][];
  /**
   * Floating platforms with horizontal travel and optional collapse.
   */
  floats: [x: number, y: number, width: number, amplitude: number, kind: RaftKind][];
  /**
   * Crystal positions for the level's shield bonus.
   */
  jewels: [x: number, y: number][];
};

export type Point = {
  /**
   * Horizontal world coordinate in pixels, increasing to the right.
   */
  x: number;
  /**
   * Vertical world coordinate in pixels, increasing downwards.
   */
  y: number;
};

export type Collectible = {
  /**
   * Set on pickup to prevent collecting the same item twice.
   */
  got?: boolean;
} & Point;

export type Prize = {
  /**
   * Top edge of the brick the prize emerges from.
   */
  base: number;
  /**
   * Seconds since the brick released the prize.
   */
  age: number;
  /**
   * Effect applied on pickup.
   */
  kind: Bonus;
} & Collectible;

export type RaftKind = 'grass' | 'balloon' | 'bridge';
export type Pad = Point & {
  /**
   * Seconds until the spring can launch the player again.
   */
  t: number;
};

export type Raft = {
  /**
   * Horizontal displacement in pixels during the current step.
   */
  dx: number;
  /**
   * Full width of the landing surface in pixels.
   */
  w: number;
  /**
   * Horizontal centre of the platform's travel.
   */
  home: number;
  /**
   * Maximum horizontal distance from home in pixels.
   */
  amp: number;
  /**
   * Surface appearance and behaviour on landing.
   */
  kind: RaftKind;
  /**
   * Seconds since collapse was triggered, or zero when stable.
   */
  t: number;
} & Point;

export type Actor = Player | Enemy;

export type Enemy = {
  /**
   * Vertical velocity in pixels per second, negative when rising.
   */
  vy: number;
  /**
   * True while supported by terrain, blocks or a platform.
   */
  on: boolean;
  /**
   * Platform carrying this opponent during the next step.
   */
  ride: Raft | null;
  /**
   * Left patrol boundary.
   */
  a: number;
  /**
   * Right patrol boundary.
   */
  b: number;
  /**
   * Base patrol speed before taking damage, in pixels per second.
   */
  s: number;
  /**
   * Signed horizontal velocity in pixels per second.
   */
  v: number;
  /**
   * Stomps required to defeat the enemy.
   */
  hp: number;
  /**
   * Encounter settings for this opponent, absent for ordinary patrols.
   */
  arena?: Arena;
  /**
   * Starting health before the first stomp.
   */
  maxHp: number;
  /**
   * Sprite and collision scale.
   */
  z: number;
  /**
   * Remaining recovery time after a stomp, in seconds.
   */
  hit: number;
  /**
   * Seconds spent charging the next shockwave attack.
   */
  charge: number;
} & Point;

export type Player = {
  /**
   * Horizontal velocity in pixels per second.
   */
  vx: number;
  /**
   * Vertical velocity in pixels per second, negative when rising.
   */
  vy: number;
  /**
   * Facing direction used for rendering and knockback.
   */
  face: number;
  /**
   * True while standing on ground, bricks or a platform.
   */
  on: boolean;
  /**
   * Time in seconds during which a jump is still allowed after leaving a ledge.
   */
  coyote: number;
  /**
   * Seconds of protection from contact damage remaining.
   */
  inv: number;
  /**
   * Seconds until control returns after knockback.
   */
  stun: number;
  /**
   * Keeps a bounce at full height even when the jump key is released.
   */
  auto: boolean;
  /**
   * Number of hits the shield can absorb.
   */
  shield: number;
  /**
   * Seconds of enhanced jumping remaining.
   */
  wings: number;
  /**
   * True during a deliberate fast descent.
   */
  diving: boolean;
  /**
   * Reference to the platform carrying the player, if any.
   */
  ride: Raft | null;
} & Point;

export type Ledge = {
  /**
   * Left edge of the brick row in world pixels.
   */
  left: number;
  /**
   * Right edge of the brick row in world pixels.
   */
  right: number;
  /**
   * Landing height of the row.
   */
  top: number;
  /**
   * True once the row has released its prize.
   */
  used: boolean;
  /**
   * Bonus hidden in the second brick.
   */
  kind: Bonus;
  /**
   * Seconds remaining in the brick's bump animation.
   */
  bump: number;
  /**
   * Zero-based index of the last brick struck from below.
   */
  hit?: number;
};

export type Particle = {
  /**
   * Horizontal velocity in pixels per second.
   */
  vx: number;
  /**
   * Vertical velocity affected by gravity, in pixels per second.
   */
  vy: number;
  /**
   * Remaining lifetime in seconds.
   */
  t: number;
  /**
   * Fill colour of the particle.
   */
  c: string;
} & Point;

export type Popup = {
  /**
   * Floating score or bonus message.
   */
  s: string;
  /**
   * Text colour.
   */
  c: string;
  /**
   * Seconds until the message disappears.
   */
  t: number;
} & Point;

export type Wave = {
  /**
   * Source of this wave, which determines its range and lifetime.
   */
  owner: Enemy;
  /**
   * Horizontal velocity of the shockwave in pixels per second.
   */
  v: number;
  /**
   * Marks a wave for removal after hitting the player.
   */
  dead?: boolean;
} & Point;
