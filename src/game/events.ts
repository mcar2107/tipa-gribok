import type { fx } from '../audio.ts';

import type { Command, Contact, Device } from './screens.ts';
import type {
  Actor,
  Collectible,
  Enemy,
  Ground,
  Ledge,
  Level,
  Mode,
  Pad,
  Prize,
  Raft,
  Wave,
} from './types.ts';

// Payloads use world pixels and seconds. Only the dispatcher can change the mode.
type Events = {
  /**
   * Restore preferences and show the title on first launch.
   */
  boot: [];
  /**
   * Enable audio on a user gesture.
   */
  unlock: [];
  /**
   * Update the highlighted button.
   */
  hover: [command: Command | ''];
  /**
   * Press a button or tap the playfield.
   */
  pointer: [command: Command | '', id?: number, contact?: Contact];
  /**
   * Move a held finger relative to the playfield in CSS pixels.
   */
  slide: [id: number, x: number, y: number];
  /**
   * End or cancel a pointer contact.
   */
  lift: [id: number];
  /**
   * Choose the controls shown in the interface.
   */
  device: [device: Device];
  /**
   * Buttons held on a standard controller, or null on disconnect.
   */
  pad: [keys: Set<string> | null, focused?: boolean];
  /**
   * Return to the title screen.
   */
  menu: [];
  /**
   * Open the level editor from the title screen.
   */
  edit: [];
  /**
   * Rebuild the static scene from the edited layout.
   */
  layout: [level: Level];
  /**
   * Persist a completed edit.
   */
  saveDraft: [];
  /**
   * Play the draft from its starting position.
   */
  preview: [];
  /**
   * Start a new run.
   */
  start: [];
  /**
   * Enter a world with the current score.
   */
  load: [stage: number];
  /**
   * Replay the current world with the entry score.
   */
  restart: [];
  /**
   * Activate the primary button.
   */
  go: [];
  /**
   * Toggle pause.
   */
  pause: [];
  /**
   * Leave a paused run.
   */
  quit: [];
  /**
   * Finish a world.
   */
  finish: [];
  /**
   * Browser lost focus.
   */
  blur: [];
  /**
   * Physical or virtual key pressed.
   */
  down: [code: string, repeat?: boolean];
  /**
   * Physical or virtual key released.
   */
  up: [code: string];
  /**
   * Begin a fast descent.
   */
  dive: [];
  /**
   * Advance the animation clock by elapsed seconds.
   */
  clock: [elapsed: number];
  /**
   * Run a fixed simulation step.
   */
  tick: [];
  /**
   * Apply gravity and resolve surface contacts.
   */
  move: [previousY: number];
  /**
   * Resolve hazards after platform and wave contacts.
   */
  hazards: [previousY: number];
  /**
   * Resolve pickups and the goal after enemy contacts.
   */
  progress: [];
  /**
   * Attempt a buffered jump.
   */
  jump: [];
  /**
   * Limit a released jump.
   */
  release: [];
  /**
   * Resolve a horizontal wall contact.
   */
  wall: [actor: Actor, x: number];
  /**
   * Hit a brick from below.
   */
  brick: [actor: Actor, row: Ledge, index: number];
  /**
   * Release the prize in a brick.
   */
  reveal: [row: Ledge, index: number];
  /**
   * Land on a solid surface.
   */
  land: [actor: Actor, y: number, ground?: Ground];
  /**
   * Land on a floating platform.
   */
  ride: [actor: Actor, raft: Raft];
  /**
   * Touch a spring.
   */
  spring: [actor: Actor, pad: Pad];
  /**
   * Check whether a dive has ended.
   */
  endDive: [];
  /**
   * Touch an enemy.
   */
  contact: [enemy: Enemy, previousY: number];
  /**
   * Bounce off an enemy.
   */
  stomp: [enemy: Enemy];
  /**
   * Change patrol direction.
   */
  turn: [enemy: Enemy];
  /**
   * Remove an opponent that fell below the world, without a stomp reward.
   */
  enemyFall: [enemy: Enemy];
  /**
   * Take damage from contact or falling.
   */
  damage: [cause: 'fall' | 'contact'];
  /**
   * Update a boss attack.
   */
  charge: [boss: Enemy];
  /**
   * Release a charged attack.
   */
  fire: [boss: Enemy];
  /**
   * Touch a wave.
   */
  wave: [wave: Wave];
  /**
   * Collect a coin.
   */
  coin: [coin: Collectible];
  /**
   * Resolve the recurring coin reward.
   */
  milestone: [];
  /**
   * Collect a crystal.
   */
  jewel: [jewel: Collectible];
  /**
   * Collect a released block prize.
   */
  prize: [prize: Prize];
  /**
   * Apply a shield charge.
   */
  shield: [];
  /**
   * Apply enhanced jumping.
   */
  wings: [];
  /**
   * Persist score and preferences.
   */
  save: [];
  /**
   * Toggle effects and music.
   */
  sound: [];
  /**
   * Toggle background music.
   */
  music: [];
  /**
   * Synchronize playback with the current scene.
   */
  sync: [];
  /**
   * Play a sound effect.
   */
  fx: Parameters<typeof fx>;
  /**
   * Spawn particles.
   */
  burst: [x: number, y: number, color: string, count?: number];
  /**
   * Display a floating message.
   */
  pop: [x: number, y: number, text: string, color?: string];
};

export type Event = keyof Events;
export type Send = <E extends Event>(event: E, ...args: Events[E]) => void;
export type Action<E extends Event> = (send: Send, ...args: Events[E]) => void;
type Transition<E extends Event> = {
  /**
   * Restrict the transition to this mode.
   */
  from?: Mode;
  /**
   * Extra condition evaluated before any action runs.
   */
  when?: (...args: Events[E]) => boolean;
  /**
   * Enter this mode before dispatching nested events.
   */
  to?: Mode;
  /**
   * Run in order, including synchronous nested events.
   */
  actions: readonly Action<E>[];
};
export type Transitions = { [E in Event]: Transition<E>[] };

export const emit = <E extends Event>(event: E, ...args: Events[E]) => {
  return (send: Send) => {
    send(event, ...args);
  };
};
