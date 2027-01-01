import { round, sin } from '../constants.ts'
import { game, save, resetKeys, spawnPlayer } from './state.ts'
import { syncTrack, audioOn, fx } from '../audio.ts'

import { setObstacles } from './obstacles.ts'

export function menu() {
  game.mode = 'title'
  game.stage = 0
  resetKeys()
}
export function loadLevel(i: number, again = false) {
  if (!again) {
    game.enterScore = game.score
    game.enterCoins = game.coins
  }
  game.score = game.enterScore
  game.coins = game.enterCoins
  game.combo = 0
  game.lives = 3
  game.stage = i
  game.camera = game.time = game.shake = game.freeze = 0
  game.player = spawnPlayer(game.level.land[0][2])
  game.checkpoint = [game.player.x, game.player.y]
  resetKeys()
  setObstacles()
  game.enemies = game.level.enemies.map(([a, b, y, s, hp = 1]) => ({
    x: (a + b) / 2,
    a,
    b,
    y,
    s,
    v: -s,
    hp,
    z: hp > 1 ? 2 : 1,
    hit: 0,
    charge: 0,
  }))
  game.prizes = []
  game.ledges = game.level.ledges.map(([x, y, n], i) => ({
    left: x,
    right: x + n * 24,
    top: y,
    used: false,
    kind: i % 2 ? 'wings' : 'shield',
    bump: 0,
  }))
  game.tokens = []
  for (let [x, y, n, h] of game.level.arcs)
    for (let i = 0; i < n; i++)
      game.tokens.push({ x: x + i * 24, y: y - 23 - round(sin((Math.PI * i) / (n - 1)) * h) })
  game.particles = []
  game.pops = []
  game.mode = 'play'
}
export function start() {
  game.score = game.coins = 0
  loadLevel(0)
  fx('click')
}
export function advance() {
  if (game.mode === 'title' || game.mode === 'win') start()
  else if (game.mode === 'lost') loadLevel(game.stage, true)
  else if (game.mode === 'clear') loadLevel(game.stage + 1)
  else if (game.mode === 'pause') {
    game.mode = 'play'
    resetKeys()
    fx('click')
  }
}
export function pause() {
  if (game.mode === 'play') {
    game.mode = 'pause'
    resetKeys()
    syncTrack()
  } else if (game.mode === 'pause') advance()
}
export function sound() {
  game.muted = !game.muted
  save()
  audioOn()
  fx('click')
}
