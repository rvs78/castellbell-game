/** Pintadas con espray en diez tapias señaladas. La primera llama a la policía; cinco sin detención tienen premio. */
import * as THREE from 'three'
import type { Game } from '../game'
import type { Modulo } from './registro'
import datos from '../places/datos/paredes.json'
import { mandos, reloj } from '../juegos/marco'
import { human, type Figure } from '../player/people'
import { dibujo } from '../ui/dibujos'
import { el, eur, $ } from '../ui/ui'
import { boxRing } from '../world/map'
import { Geo } from '../world/geo'
import { L, METAL, SMOOTH, solid } from '../world/surface'

export const RETO = 5,
  PREMIO = 500,
  REPETIR = 60,
  PRECIO = 8,
  MINIMO = 0.1
export interface Racha {
  racha?: string[]
  muralista?: boolean
}
/** Suma una pared a la racha. Repetir la misma no cuenta. Devuelve el premio, si lo hay. */
export function suma(d: Racha, id: string) {
  const r = (d.racha ??= [])
  if (r.includes(id)) return { n: r.length, nueva: false, premio: 0 }
  r.push(id)
  const n = r.length
  if (n < RETO) return { n, nueva: true, premio: 0 }
  const premio = d.muralista ? REPETIR : PREMIO
  d.muralista = true
  d.racha = []
  return { n, nueva: true, premio }
}
const COLORES = [
    ['Rojo', '#d8352a'],
    ['Amarillo', '#f4c22b'],
    ['Verde', '#2f9d57'],
    ['Azul', '#2467c9'],
    ['Morado', '#8a3fb0'],
    ['Blanco', '#f7f7f2'],
    ['Negro', '#17181a'],
  ],
  AN = 512,
  AL = 288,
  ANCHO = 4.2,
  ALTO = 2.36
interface Tapia {
  id: string
  x: number
  z: number
  y: number
  nx: number
  nz: number
  c: HTMLCanvasElement
  tex: THREE.CanvasTexture
  m: THREE.Mesh
}
let tapias: Tapia[] | null = null,
  grupo: THREE.Group,
  nil: { a: Figure; x: number; y: number; z: number } | null = null
function monta(g: Game) {
  g.expuesto.paredes = datos
  const G = new Geo()
  grupo = new THREE.Group()
  tapias = (datos as number[][]).map(([x, z, nx, nz], i) => {
    const y = Math.max(...[-2, 0, 2].map(u => g.map.terrain(x + nx * 0.5 + nz * u, z + nz * 0.5 - nx * u))),
      a = Math.atan2(nx, nz),
      X = x + nx * 0.22,
      Z = z + nz * 0.22
    G.layer = L.plaster + 1
    G.box(4.7, 3.6, 0.22, X, y + 0.85, Z, ['#d9d2c1', '#cfcabd', '#d8c7a8'][i % 3], a)
    G.layer = L.concrete + 1
    G.box(4.9, 0.12, 0.34, X, y + 2.7, Z, '#a8a297', a)
    G.layer = 0
    // cuatro esquinas de tiza: así se reconoce una pared pintable
    for (const s of [-1, 1])
      for (const t of [0, 1])
        for (const v of [0, 1]) {
          const u = s * (ANCHO / 2 - (v ? 0 : 0.12)),
            h = 0.22 + t * ALTO + (v ? (t ? -0.12 : 0.12) : 0)
          G.box(v ? 0.03 : 0.27, v ? 0.27 : 0.03, 0.006, X + nx * 0.113 + nz * u, y + h, Z + nz * 0.113 - nx * u, '#fffdf4', a)
        }
    g.map.addSolid({ r: boxRing(X, Z, 2.35, 0.12, a), bottom: y - 2, top: y + 2.7 })
    const c = document.createElement('canvas')
    c.width = AN
    c.height = AL
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(ANCHO, ALTO),
      new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2 }),
    )
    m.position.set(X + nx * 0.122, y + 0.22 + ALTO / 2, Z + nz * 0.122)
    m.rotation.y = a
    m.receiveShadow = true
    grupo.add(m)
    const id = 'p' + i,
      d = g.state.d.pintadas?.[id]
    if (d) {
      const q = new Image()
      q.onload = () => {
        c.getContext('2d')!.drawImage(q, 0, 0, AN, AL)
        tex.needsUpdate = true
      }
      q.src = d
    }
    return { id, x: X, z: Z, y, nx, nz, c, tex, m }
  })
  const q = new THREE.Mesh(G.build(), solid)
  q.castShadow = q.receiveShadow = true
  grupo.add(q)
  g.scene.add(grupo)
  for (const t of tapias) g.life.despeja(t.x + t.nx * 3, t.z + t.nz * 3, 7)
}
/** Vendedor ficticio con su carrito, junto a la primera tapia. */
function vendedor(g: Game) {
  const t = tapias![0],
    x = t.x + t.nx * 0.9 + t.nz * 4.2,
    z = t.z + t.nz * 0.9 - t.nx * 4.2,
    y = g.map.ground(x, z, 1e4),
    a = human('courier', () => 0.37)
  a.root.position.set(x, y, z)
  a.root.rotation.y = Math.atan2(t.nx, t.nz)
  a.pose = 'idle'
  grupo.add(a.root)
  nil = { a, x, y, z }
  const G = new Geo(),
    cx = t.nz * 1.1,
    cz = -t.nx * 1.1
  G.layer = METAL
  G.box(0.5, 0.75, 0.4, cx, 0.47, cz, '#3a4248', a.root.rotation.y)
  G.layer = SMOOTH
  COLORES.forEach(([, c], i) => {
    const u = (i - 3) * 0.066
    G.cyl(0.028, 0.028, 0.17, cx + t.nz * u, 0.93, cz - t.nx * u, c, 8)
    G.cyl(0.013, 0.013, 0.03, cx + t.nz * u, 1.03, cz - t.nx * u, '#f4f4ef', 6)
  })
  G.layer = 0
  const m = new THREE.Mesh(G.build(), solid)
  m.castShadow = true
  m.position.set(x, y, z)
  grupo.add(m)
}
async function compra(g: Game) {
  const d = g.state.d,
    L = [1, 3],
    i = await g.ui.card(
      'Dani, material de mural',
      d.muralista
        ? 'El mural del año pasado lo hice yo. Tú ya vas camino de quitarme el puesto.'
        : 'Vendo espráis para murales. Lo que hagas luego con ellos es cosa tuya: pintar sin permiso es vandalismo y la Guàrdia lo sabe.',
      L.map(n => ({
        t: n > 1 ? `${n} juegos de espráis` : 'Juego de espráis',
        sub: n > 1 ? 'Para tres paredes' : 'Siete colores. Da para una pared',
        price: eur(n * PRECIO - (n > 1 ? 4 : 0)),
        off: d.money < n * PRECIO - (n > 1 ? 4 : 0),
        icono: dibujo('esprai'),
      })),
      { close: 'Ahora no' },
    )
  if (i < 0) return
  const n = L[i]
  g.state.pay(n * PRECIO - (n > 1 ? 4 : 0))
  g.state.add('esprai', n)
  g.audio.play('coin')
  g.state.emit({ type: 'buy', id: 'esprai' })
  g.ui.toast('Espráis, a la mochila. Busca paredes con esquinas de tiza')
}
async function pinta(g: Game, t: Tapia) {
  const d = g.state.d,
    primera = !d.racha?.length,
    i = await g.ui.card(
      'Pintar esta pared',
      primera
        ? 'Alguien avisará a la Guàrdia en cuanto empieces. Pinta cinco paredes distintas sin que te detengan y ganas 500 €.'
        : `Llevas ${d.racha!.length} de ${RETO}. Si te detienen, se vuelve a empezar.`,
      [{ t: 'Empezar a pintar', main: true }],
      { close: 'Mejor no' },
    )
  if (i < 0) return
  d.bag.esprai--
  if (!d.bag.esprai) delete d.bag.esprai
  g.mode = 'busy'
  g.speed = 0
  if (primera) {
    g.state.addWanted(1)
    g.ui.toast('Vandalismo: un vecino ha llamado a la Guàrdia', 'bad', 4200)
  }
  const M = mandos(),
    cuadro = reloj(),
    hud = $('#hud'),
    caja = el('div', 'padel pintar'),
    lienzo = el('div', 'lienzo'),
    paleta = el('div', 'paleta'),
    info = el('div', 'tanteo'),
    fin = el('button', 'sec'),
    x = t.c.getContext('2d')!
  info.setAttribute('role', 'status')
  fin.textContent = 'Terminar'
  let color = COLORES[0][1],
    gordo = 15,
    lleno = 0,
    listo = false,
    sonido = 0,
    dedo = null as { x: number; y: number } | null,
    antes = null as [number, number] | null
  fin.onclick = () => {
    listo = true
  }
  const botones = COLORES.map(([n, c]) => {
      const b = el('button')
      b.style.background = c
      b.setAttribute('aria-label', n)
      b.onclick = () => {
        color = c
        botones.forEach(q => q.setAttribute('aria-pressed', String(q === b)))
      }
      b.setAttribute('aria-pressed', String(c === color))
      return b
    }),
    grosor = el('button', 'grosor')
  grosor.textContent = 'Fino'
  grosor.onclick = () => {
    gordo = gordo === 15 ? 7 : gordo === 7 ? 28 : 15
    grosor.textContent = gordo === 15 ? 'Fino' : gordo === 7 ? 'Grueso' : 'Normal'
  }
  paleta.append(...botones, grosor)
  lienzo.onpointerdown = e => {
    dedo = { x: e.clientX, y: e.clientY }
    antes = null
    lienzo.setPointerCapture(e.pointerId)
  }
  lienzo.onpointermove = e => {
    if (dedo) dedo = { x: e.clientX, y: e.clientY }
  }
  lienzo.onpointerup = lienzo.onpointercancel = () => {
    dedo = null
    antes = null
  }
  caja.append(lienzo, info, paleta, fin)
  document.body.append(caja)
  hud.classList.add('pescando', 'jugando')
  const alto = (g.cam.fov * Math.PI) / 360,
    lejos = Math.min(7.5, Math.max((ALTO / 2 / Math.tan(alto)) * 1.35, (ANCHO / 2 / Math.tan(alto) / g.cam.aspect) * 1.12)),
    cy = t.y + 0.22 + ALTO / 2,
    ojo = new THREE.Vector3(t.x + t.nx * lejos, cy + 0.1, t.z + t.nz * lejos),
    a = new THREE.Vector3(t.x, cy, t.z),
    ray = new THREE.Raycaster(),
    P = new THREE.Vector2()
  g.fija = [ojo, a]
  g.x = t.x + t.nx * 0.75 + t.nz * 2.55
  g.z = t.z + t.nz * 0.75 - t.nx * 2.55
  g.y = g.map.ground(g.x, g.z, t.y + 1)
  g.yaw = Math.atan2(-t.nx, -t.nz)
  g.me.pose = 'apunta'
  const rejilla = new Uint8Array(32 * 18),
    mancha = (u: number, v: number) => {
      const r = gordo,
        q = x.createRadialGradient(u, v, 0, u, v, r)
      q.addColorStop(0, color)
      q.addColorStop(0.55, color + 'cc')
      q.addColorStop(1, color + '00')
      x.fillStyle = q
      x.beginPath()
      x.arc(u, v, r, 0, 7)
      x.fill()
      x.fillStyle = color
      for (let k = 0; k < 2; k++) {
        const w = Math.random() * 7,
          l = r * (1 + Math.random() * 0.5)
        x.fillRect(u + Math.cos(w) * l, v + Math.sin(w) * l, 1, 1)
      }
      for (let i = Math.floor((u - r * 0.7) / 16); i <= (u + r * 0.7) / 16; i++)
        for (let j = Math.floor((v - r * 0.7) / 16); j <= (v + r * 0.7) / 16; j++)
          if (i >= 0 && j >= 0 && i < 32 && j < 18 && !rejilla[j * 32 + i]) {
            rejilla[j * 32 + i] = 1
            lleno++
          }
    }
  const copia = x.getImageData(0, 0, AN, AL)
  let pillado = false
  try {
    while (!listo && !M.fuera) {
      const dt = await cuadro()
      M.lee()
      const f = lleno / 576,
        falta = f < MINIMO,
        tx = falta ? `Pinta un poco más: ${Math.round((f / MINIMO) * 100)} %` : 'Ya cuenta. Termina cuando quieras'
      if (info.textContent !== tx) info.textContent = tx
      fin.textContent = falta ? 'Dejarlo' : 'Terminar'
      if (dedo) {
        P.set((dedo.x / innerWidth) * 2 - 1, 1 - (dedo.y / innerHeight) * 2)
        g.cam.updateMatrixWorld()
        ray.setFromCamera(P, g.cam)
        const h = ray.intersectObject(t.m)[0]
        if (h?.uv) {
          const u = h.uv.x * AN,
            v = (1 - h.uv.y) * AL,
            [pu, pv] = antes ?? [u, v],
            l = Math.hypot(u - pu, v - pv),
            n = Math.max(1, Math.ceil(l / (gordo * 0.35)))
          for (let k = 1; k <= n; k++) mancha(pu + ((u - pu) * k) / n, pv + ((v - pv) * k) / n)
          antes = [u, v]
          t.tex.needsUpdate = true
          if ((sonido -= dt) <= 0) {
            g.audio.play('rueda', 0.18)
            sonido = 0.16
          }
        } else antes = null
      }
      if (d.wanted && g.life.officers.some(o => Math.hypot(o.x - g.x, o.z - g.z) < 1.9)) {
        pillado = true
        break
      }
    }
  } finally {
    M.suelta()
    caja.remove()
    g.fija = null
    hud.classList.remove('pescando', 'jugando')
    g.mode = 'walk'
    g.me.pose = 'idle'
    g.input.take('action')
  }
  if (lleno / 576 < MINIMO) {
    x.putImageData(copia, 0, 0)
    t.tex.needsUpdate = true
    if (!pillado) g.ui.toast('No has pintado lo suficiente: esta pared no cuenta')
    return
  }
  const p = document.createElement('canvas')
  p.width = 256
  p.height = 144
  p.getContext('2d')!.drawImage(t.c, 0, 0, 256, 144)
  ;(d.pintadas ??= {})[t.id] = p.toDataURL('image/webp', 0.6)
  if (pillado) return
  const r = suma(d, t.id)
  g.state.emit({ type: 'pintada', id: t.id, n: r.n })
  if (r.premio) {
    g.state.earn(r.premio)
    g.audio.play('win')
    g.ui.toast(`Cinco paredes sin que te pillen: +${eur(r.premio)}`, 'good', 5000)
  } else g.ui.toast(r.nueva ? `Pared ${r.n} de ${RETO}` : 'Esta ya contaba: busca otra', r.nueva ? 'good' : '')
  g.save()
}
export const pintadas: Modulo = {
  calle(g, pon) {
    if (!tapias) return
    if (nil && Math.hypot(nil.x - g.x, nil.z - g.z) < 2.4) pon('Hablar con Dani', 5, () => compra(g))
    for (const t of tapias) {
      const dx = g.x - t.x,
        dz = g.z - t.z,
        u = dx * t.nz - dz * t.nx,
        v = dx * t.nx + dz * t.nz
      if (Math.abs(u) < 2.4 && v > 0 && v < 2.2)
        pon('Pintar la pared', 4.4, () =>
          g.state.d.bag.esprai ? pinta(g, t) : void g.ui.toast('Te faltan espráis: los vende Dani, junto a La Cova'),
        )
    }
  },
  update(g, dt) {
    if (g.room) return
    if (!tapias) {
      if (g.time > 1) monta(g)
      return
    }
    const t = tapias[0],
      l = Math.hypot(t.x - g.x, t.z - g.z)
    for (const q of tapias) q.m.visible = Math.hypot(q.x - g.x, q.z - g.z) < 70
    if (l < 60) {
      if (!nil) vendedor(g)
      nil!.a.root.visible = true
      if (l < 40) nil!.a.update(dt)
    } else if (nil) nil.a.root.visible = false
  },
}
