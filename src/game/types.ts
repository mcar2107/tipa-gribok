export type Mode = 'title' | 'play' | 'pause' | 'lost' | 'win' | 'clear';
export type Bonus = 'shield' | 'wings';
export type Ground = [left: number, right: number, top: number];

export type Level = {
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
  ledges: [x: number, y: number, blocks: number][];
  /**
   * Patrol limits, ground height, speed and optional hit points.
   */
  enemies: [left: number, right: number, y: number, speed: number, hp?: number][];
  /**
   * Coin paths with a starting position, coin count and peak height.
   */
  arcs: [x: number, y: number, coins: number, height: number][];
  /**
   * Spring positions measured at the centre of the base.
   */
  pads: [x: number, y: number][];
  /**
   * Floating platforms with horizontal travel and optional collapse.
   */
  floats: [x: number, y: number, width: number, amplitude: number, fragile?: 1][];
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

export type Raft = {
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
   * A value of 1 makes the platform collapse after landing.
   */
  fragile?: 1;
  /**
   * Seconds since collapse was triggered, or zero when stable.
   */
  t: number;
} & Point;

export type Enemy = {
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
   * Sprite and collision scale. A scale of 2 identifies the boss.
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
   * Horizontal velocity of the shockwave in pixels per second.
   */
  v: number;
  /**
   * Marks a wave for removal after hitting the player.
   */
  dead?: boolean;
} & Point;
