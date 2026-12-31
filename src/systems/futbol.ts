/** Partido en el campo del Castellbell: grada, porra previa y segunda pantalla. */
import { escribe } from '../places/traduccion'
import { DICE } from '../places/content'
import * as THREE from 'three'
import type { Game } from '../game'
import type { Modulo } from './registro'
import { ANCHO, Apuesta, CUOTAS, LARGO, Partido, resultado } from '../juegos/partido'
import { CAMPO } from '../places/ajustes'
import { EQUIPOS, enCampo, Estadio, GRADA, retransmite } from '../places/futbol'
import { mandos, reloj } from '../juegos/marco'
import { el, eur, $ } from '../ui/ui'

/** Segundos sobre el césped con el partido en juego hasta que se avisa a la policía. */
const AVISO = 3
let invade = 0,
  avisado = false
/** Quien pisa el césped para el partido; si no sale a tiempo, acude la policía. Devuelve si está dentro. */
function invasion(g: Game, dt: number) {
  const dx = g.x - CAMPO.x,
    dz = g.z - CAMPO.z,
    s = Math.sin(CAMPO.a),
    c = Math.cos(CAMPO.a),
    dentro =
      !p.fin &&
      (g.mode === 'walk' || g.mode === 'drive') &&
      g.y < CAMPO.y + 2.5 &&
      Math.abs(dx * c - dz * s) < LARGO &&
      Math.abs(dx * s + dz * c) < ANCHO
  if (!dentro) {
    invade = Math.max(0, invade - dt)
    if (!invade) avisado = false
    return false
  }
  if (!avisado && !invade) {
    g.audio.play('whistle')
    g.ui.onVoz('locutor', DICE.espontaneo)
    g.ui.toast('El partido se ha parado: sal del campo o vendrá la policía', 'bad', 3000)
  }
  invade += dt
  if (invade > AVISO && !avisado) {
    avisado = true
    invade = AVISO
    g.audio.play('whistle')
    g.state.addWanted(1)
    g.ui.toast('Has invadido el campo: te busca la policía', 'bad', 3600)
  }
  return true
}
let campo: Estadio | null = null,
  p = new Partido(),
  descanso = 0
const nombre = (a: Apuesta) => (a === 'empate' ? 'Empate' : `Gana ${EQUIPOS[a === 'local' ? 0 : 1].nombre}`)
async function mira(g: Game) {
  const d = g.state.d,
    tipos: Apuesta[] = ['local', 'empate', 'visitante']
  let quien: Apuesta | null = null,
    cuanto = 0
  const i = await g.ui.card(
    'Castellbell contra Atlètic Riusec',
    'Dos partes de poco más de un minuto. Antes de sentarte puedes jugar a la porra con dinero del juego: a la larga, siempre gana la casa.',
    [
      { t: 'Sentarse a ver el partido', main: true },
      ...tipos.map(a => ({ t: nombre(a), sub: 'Porra', price: `× ${String(CUOTAS[a]).replace('.', ',')}`, off: d.money < 5 })),
    ],
    { close: 'Ahora no' },
  )
  if (i < 0) return
  if (i > 0) {
    quien = tipos[i - 1]
    const L = [5, 20, 50],
      k = await g.ui.card(
        nombre(quien),
        '¿Cuánto pones en la porra?',
        L.map(n => ({ t: eur(n), sub: `Cobras ${eur(Math.round(n * CUOTAS[quien!] * 100) / 100)} si aciertas`, off: d.money < n })),
        { close: 'Solo mirar' },
      )
    if (k < 0) quien = null
    else {
      cuanto = L[k]
      g.state.pay(cuanto)
      g.audio.play('coin')
    }
  }
  const M = mandos(),
    cuadro = reloj(),
    hud = $('#hud'),
    caja = el('div', 'padel partido'),
    tele = el('canvas') as HTMLCanvasElement,
    voz = el('p'),
    sal = el('button', 'sec'),
    cam = el('button', 'sec cam'),
    info = el('div', 'porra')
  tele.width = 512
  tele.height = 288
  tele.setAttribute('aria-label', 'Retransmisión del partido')
  sal.textContent = 'Levantarse'
  sal.onclick = () => M.sal()
  cam.textContent = 'Acercar'
  voz.setAttribute('role', 'status')
  info.textContent = quien ? `${nombre(quien)}: ${eur(cuanto)}` : ''
  info.hidden = !quien
  let cerca = false
  cam.onclick = () => {
    cerca = !cerca
    cam.textContent = cerca ? 'Alejar' : 'Acercar'
  }
  caja.append(tele, voz, info, cam, sal)
  document.body.append(caja)
  g.mode = 'busy'
  hud.classList.add('pescando', 'jugando')
  p = new Partido()
  g.expuesto.partido = p
  descanso = 0
  const f = 3,
    u = GRADA.u + 1.2,
    v = GRADA.v + 1.3 + GRADA.hondo * (f + 0.5),
    [x, z] = enCampo(u, v)
  g.x = x
  g.z = z
  g.y = CAMPO.y + GRADA.alto * (f + 1) + 0.1
  g.yaw = CAMPO.a + Math.PI
  g.me.pose = 'sit'
  const ojo = new THREE.Vector3(),
    a = new THREE.Vector3(),
    c = tele.getContext('2d')!
  let bu = 0,
    bv = 0,
    t = 0,
    dice = 0,
    fin = 4
  g.fija = [ojo, a]
  g.audio.play('whistle')
  try {
    while (!M.fuera && fin > 0) {
      const dt = await cuadro()
      M.lee()
      t += dt
      dice -= dt
      if (dice <= 0) voz.textContent = ''
      const k = Math.min(1, dt * 2.2)
      bu += (p.b.u - bu) * k
      bv += (p.b.v - bv) * k
      const [ex, ez] = cerca ? enCampo(bu * 0.8, 32) : enCampo(u + bu * 0.12, v + 0.4),
        [mx, mz] = enCampo(bu, bv)
      ojo.set(ex, cerca ? CAMPO.y + 8 : g.y + 1.25, ez)
      a.set(mx, CAMPO.y + (cerca ? 0.8 : 1.4), mz)
      g.me.root.visible = false
      for (const s of p.sucesos.splice(0)) {
        const di = (q: string, n = 2.4, frase = q) => {
          g.ui.onVoz('locutor', frase)
          escribe(voz, q)
          dice = n
        }
        if (s === 'gol') {
          di(`Gol. ${EQUIPOS[0].corto} ${p.goles[0]}, ${EQUIPOS[1].corto} ${p.goles[1]}`, 3.4, DICE.gol)
          g.audio.play('win')
          g.audio.level('crowd', 0.5)
          const [gx, gz] = enCampo(p.b.u, p.b.v)
          g.fire.burst(gx, CAMPO.y + 5, gz, 60, 9)
        }
        if (s === 'parada') {
          di(DICE.paradon)
          g.audio.level('crowd', 0.3)
        }
        if (s === 'descanso') {
          di(DICE.descanso)
          g.audio.play('whistle')
        }
        if (s === 'final') {
          di(DICE.final, 9)
          g.audio.play('whistle')
        }
      }
      if (dice <= 0) g.audio.level('crowd', 0.14 + Math.max(0, Math.abs(p.b.u) - 25) * 0.006)
      if (Math.floor(t * 12) !== Math.floor((t - dt) * 12)) retransmite(c, p)
      if (p.fin) fin -= dt
    }
  } finally {
    M.suelta()
    caja.remove()
    g.fija = null
    g.audio.level('crowd', 0)
    hud.classList.remove('pescando', 'jugando')
    g.me.root.visible = true
    const [sx, sz] = enCampo(GRADA.u + 29, GRADA.v + 1),
      q = g.free(sx, sz)
    g.x = q[0]
    g.z = q[1]
    g.y = g.map.ground(q[0], q[1], 1e4)
    g.mode = 'walk'
    g.me.pose = 'idle'
    g.input.take('action')
  }
  g.state.emit({ type: 'partido' })
  if (!p.fin) {
    if (quien) g.ui.toast('Te vas antes de tiempo: la porra se da por perdida', 'bad')
  } else if (quien) {
    const r = resultado(p.goles)
    if (r === quien) {
      const n = Math.round(cuanto * CUOTAS[quien] * 100) / 100
      g.state.earn(n)
      g.audio.play('win')
      g.ui.toast(`Has acertado la porra: +${eur(n)}`, 'good', 4000)
    } else g.ui.toast(`${nombre(r)}. Esta vez no has acertado`, 'bad', 3600)
  }
  g.save()
}
export const futbol: Modulo = {
  lugar(g, q, k, pon) {
    if (q.id === 'futbol') pon('Ver el partido', k + 1, () => mira(g))
  },
  update(g, dt) {
    if (g.room) return
    const l = Math.hypot(g.x - CAMPO.x, g.z - CAMPO.z)
    if (!campo && l < 240) campo = new Estadio(g)
    if (!campo) return
    campo.grupo.visible = l < 260
    if (l > 260) return
    if (p.fin && g.mode !== 'busy') {
      if ((descanso += dt) > 14) {
        descanso = 0
        p = new Partido()
      }
    }
    // con alguien en el césped, el juego se detiene
    if (!invasion(g, dt)) p.paso(Math.min(dt, 0.05))
    if (g.mode !== 'busy') p.sucesos.length = 0
    campo.dibuja(p, dt, g.time)
  },
}
