import { screenEl } from './render/canvas.ts'
import { W, H, min } from './constants.ts'
import { game, save, resetKeys, loadPreferences } from './game/state.ts'
import { syncTrack, toggleTrack, audioOn, setMusic } from './audio.ts'
import { menu, loadLevel, advance, pause, sound } from './game/session.ts'
import { down } from './game/input.ts'
import { update } from './game/simulation.ts'
import { draw } from './render/scene.ts'
import { tracks } from './soundtrack.ts'
function actionAt(e: PointerEvent) {
  const r = screenEl.getBoundingClientRect(),
    x = ((e.clientX - r.left) * W) / r.width,
    y = ((e.clientY - r.top) * H) / r.height
  if (game.mode === 'title') {
    if (x >= 442 && x < 472 && y < 38) return 'music'
    if (x > 472 && y < 38) return 'sound'
    if (x >= 186 && x <= 326 && y >= 132 && y <= 174) return 'go'
  } else if (game.mode === 'play') {
    if (x >= 472 && y < 39) return 'pause'
    if (x >= 442 && y < 39) return 'sound'
  } else {
    if (game.mode === 'pause' && y < 38 && x >= 442) return x < 472 ? 'music' : 'sound'
    if (game.mode === 'pause' && y >= 135 && y < 150 && x >= 205 && x <= 307) return 'music'
    if (x >= 166 && x <= 346 && y >= 146 && y <= 189) return 'go'
    if (game.mode === 'pause' && y >= 194 && y <= 220 && x > 135 && x < 377)
      return x < 256 ? 'restart' : 'menu'
  }
  return ''
}
screenEl.onpointermove = (e) => {
  game.hover = actionAt(e)
  screenEl.style.cursor = game.hover ? 'pointer' : 'default'
}
screenEl.onpointerleave = () => {
  game.hover = ''
}
screenEl.onpointerdown = (e) => {
  audioOn()
  let a = actionAt(e)
  if (a === 'music') toggleTrack()
  if (a === 'go') advance()
  if (a === 'pause') pause()
  if (a === 'sound') sound()
  if (a === 'restart') loadLevel(game.stage, true)
  if (a === 'menu') {
    save()
    menu()
  }
  if (!a && game.mode === 'play') down('Space')
  game.hover = ''
}
window.onpointerup = () => game.keys.delete('Space')
window.onkeydown = (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  e.preventDefault()
  audioOn()
  down(e.code, e.repeat)
}
window.onkeyup = (e) => game.keys.delete(e.code)
const onBlur = () => {
  resetKeys()
  if (game.mode === 'play') pause()
  syncTrack()
}
window.onblur = onBlur
document.onvisibilitychange = () => {
  if (document.hidden) onBlur()
}
let frame: number
let last = 0,
  acc = 0
function loop(stamp: number) {
  const elapsed = min(0.08, (stamp - last) / 1000)
  last = stamp
  if (game.mode === 'title' || game.mode === 'play') game.clock += elapsed
  acc += elapsed
  while (acc >= 1 / 120) {
    update(1 / 120)
    acc -= 1 / 120
  }
  draw()
  frame = requestAnimationFrame(loop)
}

const previous = import.meta.webpackHot?.data as
  | { game: typeof game; last: number; acc: number }
  | undefined
if (previous) {
  // Keep the new GameState prototype and the live references between players and platforms.
  Object.assign(game, previous.game)
  last = previous.last
  acc = previous.acc
} else {
  loadPreferences()
  menu()
}
setMusic(tracks)
draw()
frame = requestAnimationFrame(loop)

if (import.meta.webpackHot) {
  import.meta.webpackHot.accept()
  import.meta.webpackHot.dispose((data) => {
    cancelAnimationFrame(frame)
    Object.assign(data, { game, last, acc })
  })
}
