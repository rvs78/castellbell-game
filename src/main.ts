import '@fontsource/bowlby-one/400.css'
import '@fontsource/barlow-semi-condensed/500.css'
import '@fontsource/barlow-semi-condensed/600.css'
import '@fontsource/barlow-semi-condensed/700.css'
import './ui/style.css'
import { WorldMap } from './world/map'
import { Game, newSave } from './game'
import { State } from './systems/state'
import { almacen, vigila } from './systems/partida'
import { UI, $ } from './ui/ui'
import { home, maker } from './player/creator'
import { Intro } from './audio/intro'

const bar = $('.load i'),
  msg = $('#bootmsg'),
  progress = (n: number, t: string) => {
    bar.style.width = n * 100 + '%'
    msg.textContent = t
  },
  q = new URLSearchParams(location.search)
async function boot() {
  progress(0.08, 'Descargando el mapa…')
  const map = new WorldMap()
  await Promise.all([map.init(), document.fonts.load('400 30px "Bowlby One"'), document.fonts.load('700 14px "Barlow Semi Condensed"')])
  const ui = new UI(),
    game = new Game(map, ui, $<HTMLCanvasElement>('#view'))
  await game.build(progress)
  progress(1, 'Listo')
  $('#boot').classList.add('off')
  setTimeout(() => $('#boot').remove(), 600)
  if (q.has('debug') || import.meta.env.DEV) {
    Object.assign(window, { game })
    const { debug } = await import('./ui/debug')
    if (q.has('debug')) debug(game)
  }
  const saved = State.load(almacen()),
    intro = new Intro(saved?.volume.music)
  void intro.abre()
  if ((await home(ui, saved)) === 'continue' && saved) {
    intro.cierra()
    game.begin(saved, false)
  } else {
    const look = await maker((l, t, p) => game.showcase(l, t, p))
    intro.cierra()
    game.begin(newSave(look), true)
  }
  vigila(game)
  // enlace directo a la zona de prueba
  if (q.has('azud')) game.act.alAzud()
}
boot().catch(e => {
  console.error(e)
  msg.textContent = 'No se ha podido cargar el juego. Comprueba la conexión y que el navegador admite WebGL, y recarga la página.'
  bar.style.background = 'var(--red)'
})
