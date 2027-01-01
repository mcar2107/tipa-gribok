export type Mode = 'title' | 'play' | 'pause' | 'lost' | 'win' | 'clear'
export type Bonus = 'shield' | 'wings'
export type Ground = [left: number, right: number, top: number]
export interface Level {
  name: string
  land: Ground[]
  ledges: [x: number, y: number, blocks: number][]
  enemies: [left: number, right: number, y: number, speed: number, hp?: number][]
  arcs: [x: number, y: number, coins: number, height: number][]
  pads: [x: number, y: number][]
  floats: [x: number, y: number, width: number, amplitude: number, fragile?: 1][]
  jewels: [x: number, y: number][]
}
export interface Point {
  x: number
  y: number
}
export interface Collectible extends Point {
  got?: boolean
}
export interface Prize extends Collectible {
  base: number
  age: number
  kind: Bonus
}
export interface Raft extends Point {
  w: number
  home: number
  amp: number
  fragile?: 1
  t: number
}
export interface Enemy extends Point {
  a: number
  b: number
  s: number
  v: number
  hp: number
  z: number
  hit: number
  charge: number
}
export interface Player extends Point {
  vx: number
  vy: number
  face: number
  on: boolean
  coyote: number
  inv: number
  stun: number
  auto: boolean
  shield: number
  wings: number
  diving: boolean
  ride: Raft | null
}
export interface Ledge {
  left: number
  right: number
  top: number
  used: boolean
  kind: Bonus
  bump: number
  hit?: number
}
export interface Particle extends Point {
  vx: number
  vy: number
  t: number
  c: string
}
export interface Popup extends Point {
  s: string
  c: string
  t: number
}
export interface Wave extends Point {
  v: number
  dead?: boolean
}
