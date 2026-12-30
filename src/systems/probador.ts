/** Probador: la prenda se ve puesta antes de pagarla. También cambia lo que ya se tiene. */
import * as THREE from 'three'
import type { Game } from '../game'
import { PROBADOR } from '../places/tiendaRopa'
import { $, el, eur } from '../ui/ui'
import { ROPA, SECCIONES, compra, leCabe, lleva, muestra, pone, type Prenda, type Seccion } from './escala'

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
export async function probador(g: Game, seccion: Seccion | 'mias' = 'top') {
  const d = g.state.d,
    mias = (d.ropero ??= []),
    antes = { x: g.x, z: g.z, yaw: g.yaw, mode: g.mode },
    hud = $('#hud')
  g.mode = 'busy'
  g.speed = 0
  g.x = PROBADOR.x
  g.z = PROBADOR.z
  g.me.pose = 'idle'
  hud.classList.add('jugando')
  document.body.classList.add('en-probador')
  const s = el(
      'div',
      'screen',
      `<div class="giro" aria-label="Arrastra para girar"><div class="vistas" role="group" aria-label="Vista"><button data-turn="0">Frente</button><button data-turn="1">Perfil</button><button data-turn="2">Espalda</button></div></div><div class="panel"><div class="caja"><h2>Probador</h2><b role="status"></b></div><div class="tabs" role="tablist"></div><div class="body perchas"></div><div class="pie"><button class="big"></button><button class="mas" data-sal="1">Salir del probador</button></div></div>`,
    ),
    tabs = $('.tabs', s),
    body = $('.body', s),
    paga = $<HTMLButtonElement>('.big', s),
    saldo = $('.caja b', s),
    giro = $('.giro', s)
  s.id = 'probador'
  $('#screens').append(s)
  let tab: Seccion | 'mias' = seccion === 'mias' && !mias.length ? 'top' : seccion,
    turno = 0,
    q: Prenda | null = null
  const encuadra = () => {
    const alto = innerWidth < innerHeight,
      W = innerWidth,
      H = innerHeight,
      cerca = !!q && (q.zona === 'gafas' || q.zona === 'gorro' || q.id === 'collar'),
      D = cerca ? 1.7 : alto ? 4.1 : 3.3,
      y = cerca ? 1.52 : 0.95
    g.fija = [V(PROBADOR.x - D * 0.18, y + 0.22, PROBADOR.z + D), V(PROBADOR.x, y, PROBADOR.z)]
    if (alto) g.cam.setViewOffset(W, H, 0, H * 0.27, W, H)
    else g.cam.setViewOffset(W, H, Math.min(460, W * 0.56) / 2, 0, W, H)
    g.yaw = PROBADOR.yaw - 0.18 + turno
  }
  const pinta = () => {
    const L =
        tab === 'mias'
          ? ROPA.filter(p => mias.includes(p.id))
          : ROPA.filter(p => (SECCIONES[tab as Seccion][1] as readonly string[]).includes(p.zona)),
      vale = L.filter(p => leCabe(d.look, p))
    saldo.textContent = eur(d.money)
    tabs.innerHTML = [...Object.entries(SECCIONES).map(([k, [n]]) => [k, n]), ['mias', 'Tu armario']]
      .map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}">${n}</button>`)
      .join('')
    $('[aria-selected="true"]', tabs).scrollIntoView({ block: 'nearest', inline: 'center' })
    body.innerHTML =
      vale
        .map(p => {
          const mia = mias.includes(p.id)
          return `<button data-id="${p.id}" aria-pressed="${q?.id === p.id}">${muestra(p)}<span>${p.nombre}</span>${p.marca ? `<small>${p.marca}</small>` : ''}<em>${lleva(d.look, p) ? 'La llevas' : mia ? 'Es tuya' : eur(p.precio)}</em></button>`
        })
        .join('') || '<p>Aún no has comprado nada. Elige una prenda y pruébatela: se paga después.</p>'
    const mia = !!q && mias.includes(q.id),
      puesta = !!q && lleva(d.look, q)
    paga.disabled = !q || (!mia && d.money < q.precio) || (puesta && !q.pieza)
    paga.textContent = !q
      ? 'Elige una prenda'
      : puesta
        ? q.pieza
          ? 'Quitártela'
          : 'Ya la llevas puesta'
        : mia
          ? 'Ponértela'
          : d.money < q.precio
            ? `Te faltan ${eur(q.precio - d.money)}`
            : `Comprar por ${eur(q.precio)}`
    encuadra()
  }
  const fin = new Promise<void>(res => {
    s.onclick = e => {
      const b = (e.target as HTMLElement).closest('button')
      if (!b) return
      const o = b.dataset
      if (o.sal) return res()
      if (o.turn) {
        turno = (+o.turn * Math.PI) / 2
        return encuadra()
      }
      let foco = ''
      if (o.tab) {
        tab = o.tab as Seccion
        q = null
        g.me.setLook(d.look)
        foco = `[data-tab="${tab}"]`
      } else if (o.id) {
        q = ROPA.find(p => p.id === o.id)!
        g.me.setLook(lleva(d.look, q) ? d.look : pone(d.look, q))
        foco = `[data-id="${q.id}"]`
      } else if (b === paga && q) {
        if (!compra(g, q)) return
      } else return
      const y = o.tab ? 0 : body.scrollTop
      pinta()
      body.scrollTop = y
      if (foco) ($(foco, s) as HTMLElement | null)?.focus({ preventScroll: true })
    }
    addEventListener('keydown', function f(e) {
      if (!s.isConnected) return removeEventListener('keydown', f)
      if (e.code === 'Escape') res()
    })
  })
  let x0: number | null = null
  giro.onpointerdown = e => {
    if ((e.target as HTMLElement).closest('button')) return
    x0 = e.clientX
    giro.setPointerCapture(e.pointerId)
  }
  giro.onpointermove = e => {
    if (x0 === null) return
    turno += (e.clientX - x0) * 0.012
    x0 = e.clientX
    encuadra()
  }
  giro.onpointerup = giro.onpointercancel = () => (x0 = null)
  addEventListener('resize', encuadra)
  try {
    pinta()
    await fin
  } finally {
    removeEventListener('resize', encuadra)
    s.remove()
    // lo que se ha probado sin comprar se queda en la tienda
    g.me.setLook(d.look)
    g.fija = null
    g.cam.clearViewOffset()
    hud.classList.remove('jugando')
    document.body.classList.remove('en-probador')
    Object.assign(g, antes, { mode: 'walk' })
    g.camYaw = g.yaw
  }
}
