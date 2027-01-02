import '@fontsource/bowlby-one/400.css'
import '@fontsource/barlow-semi-condensed/500.css'
import '@fontsource/barlow-semi-condensed/600.css'
import '@fontsource/barlow-semi-condensed/700.css'
import './ui/style.css'
import { WorldMap } from './world/map'
import { loadSurfaces } from './world/surface'
import { Game, newSave } from './game'
import { State, type Save } from './systems/state'
import { importa } from './systems/traspaso'
import { eligeIdioma } from './places/traduccion'
import { llegada } from './ui/sitio'
import { cuenta, cuentaYa, empieza, firma } from './ui/estadisticas'
import { almacen, vigila } from './systems/partida'
import { UI, $ } from './ui/ui'
import { AVISO_NOMBRE, deSerie, home, maker } from './player/creator'
import { adelanta, loadPeople } from './player/people'
import { Intro } from './audio/intro'

/** Pantalla de carga: vive en index.html para verse antes de que llegue este archivo. */
const carga = (window as unknown as { carga: ((n: number, t: string) => void) & { falla(t: string): void } }).carga,
  q = new URLSearchParams(location.search)
async function boot() {
  // quien viene de la dirección antigua trae su partida y su idioma en el enlace
  const viene = llegada(location.hash)
  let saved = State.load(almacen()),
    llega: { partida: Save | null; guardada: boolean } | undefined
  if (viene) {
    history.replaceState(null, '', location.pathname + location.search)
    if (viene.l) eligeIdioma(viene.l)
    if (viene.codigo) {
      const partida = await importa(viene.codigo),
        guardada = !!partida && !saved
      if (guardada) new State((saved = partida), almacen()).save()
      llega = { partida, guardada }
    }
  }
  empieza()
  // sin gráficos 3D no hay juego: se dice antes de bajar nada más, y cómo arreglarlo
  if (!document.createElement('canvas').getContext('webgl2')) {
    cuenta('fallo', 'sin3d')
    return carga.falla(SIN_3D)
  }
  const intro = new Intro(saved?.volume.music)
  void intro.abre()
  // mapa y texturas ya se están bajando a la vez desde index.html
  const texturas = loadSurfaces(),
    map = new WorldMap()
  await Promise.all([map.init(), document.fonts.load('400 30px "Bowlby One"'), document.fonts.load('700 14px "Barlow Semi Condensed"')])
  // la red queda libre mientras se construye el pueblo: se adelantan los archivos de las personas
  void texturas.then(() => adelanta(saved?.look))
  const ui = new UI(),
    game = new Game(map, ui, $<HTMLCanvasElement>('#view'))
  await game.build(carga, texturas)
  carga(1, 'Listo')
  $('#boot').classList.add('off')
  setTimeout(() => $('#boot').remove(), 600)
  // segundo plano: con la portada en marcha llegan las personas
  const gente = loadPeople(saved?.look)
  intro.descarga(gente.todos)
  if (q.has('debug') || import.meta.env.DEV) {
    Object.assign(window, { game })
    const { debug } = await import('./ui/debug')
    if (q.has('debug')) debug(game)
  }
  const sigue = await home(ui, saved, gente, llega)
  if (sigue) {
    const l = sigue.look
    // las partidas de antes del aviso: se pregunta una vez, y cerrar la ficha es que no
    if (l.apodo === undefined && cuentaYa())
      l.apodo =
        !deSerie(l.name) &&
        (await ui.card(
          `Juegas como ${l.name}`,
          `${AVISO_NOMBRE.replace(/ Usa.*/, '')} Puedes cambiarlo en el menú, en «Cambiar de aspecto».`,
          [{ t: 'De acuerdo', main: true }],
          {
            close: 'No enviarlo',
          },
        )) === 0
    firma(l)
    intro.cierra()
    game.begin(sigue, false)
    game.save()
  } else {
    const look = await maker((l, t, p) => game.showcase(l, t, p), undefined, gente.todos)
    firma(look)
    intro.cierra()
    game.begin(newSave(look), true)
  }
  vigila(game)
  // enlace directo a la zona de prueba
  if (q.has('azud')) game.act.alAzud()
}
const SIN_3D =
  'Tu navegador no puede mostrar gráficos 3D. En Chrome, abre Configuración, Sistema, activa «Usar aceleración gráfica cuando esté disponible» y reinicia el navegador.'
boot().catch(e => {
  console.error(e)
  cuenta('fallo', 'error')
  carga.falla('No se ha podido cargar el juego. Comprueba la conexión y que el navegador admite WebGL, y recarga la página.')
})
