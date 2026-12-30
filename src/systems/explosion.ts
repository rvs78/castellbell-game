/** Explosiones: fuego, humo, onda, piezas que saltan y daños en vehículos, mobiliario, objetos y fachadas. Sin sangre ni muertes: quien está cerca cae, y los niños se apartan. */
import * as THREE from 'three'
import type { Game } from '../game'
import type { Modulo } from './registro'
import type { Vehicle } from '../vehicles/vehicle'
import { espanta } from './arsenal'
import { motorista, personas, salta, tumba } from './golpes'
import { alcanzaObjetos } from './objetos'
import { onda } from './heridas'

/** Alcance en metros de una carga de fuerza 1: destroza, y daña. */
export const RADIO = 4.6,
  DANO = 9
let restos: { v: Vehicle; t: number }[] = [],
  marcas: { m: THREE.InstancedMesh; i: number; t: number[] } | null = null,
  pendientes: { t: number; x: number; y: number; z: number; f: number }[] = []
const quemado = new THREE.MeshStandardMaterial({ color: '#23211f', roughness: 0.95 }),
  M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  Z = new THREE.Vector3(0, 0, 1)
export const roto = (v: Vehicle) => restos.some(r => r.v === v)

/** Deja un vehículo inservible: chapa quemada, piezas por el suelo y nadie herido dentro. */
export function destroza(g: Game, v: Vehicle, dx: number, dz: number, f = 1, busca = true) {
  const l = g.life
  if (l.linea.includes(v) || roto(v)) return
  if (v.jinete || l.cars.find(c => c.v === v)?.rider) motorista(g, v, { dir: [dx, dz], v: 6 })
  l.release(v)
  l.cops = l.cops.filter(c => c.v !== v)
  if (!l.parked.includes(v)) {
    g.extras = g.extras.filter(q => q !== v)
    l.parked.push(v)
  }
  v.conduce(-1)
  v.activate(false)
  v.v = 0
  v.health = 0
  for (const [x, z] of [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ])
    v.hunde(v.x + x, v.z + z * 2, 9)
  v.ex = dx * 6 * f
  v.ez = dz * 6 * f
  v.giro = (Math.random() - 0.5) * 5
  v.root.traverse(o => {
    if (o instanceof THREE.Mesh) o.material = quemado
  })
  salta(g, v.x, v.y + 0.8, v.z, 14, v.color, 6)
  restos.push({ v, t: 60 })
  g.olvida(v)
  if (busca) g.state.addWanted(1)
}
/** Mancha de hollín en el suelo o en una pared. */
function marca(g: Game, p: THREE.Vector3, n: THREE.Vector3, r: number) {
  if (!marcas) {
    const S = 128,
      d = new Uint8Array(S * S * 4)
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const u = x / S - 0.5,
          v = y / S - 0.5,
          a = Math.atan2(v, u),
          b = 0.3 + 0.06 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 11) + 0.035 * Math.sin(a * 23 + 2)
        d.set([13, 11, 10, 255 * 0.86 * Math.max(0, Math.min(1, (b + 0.13 - Math.hypot(u, v)) * 5))], (y * S + x) * 4)
      }
    const t = new THREE.DataTexture(d, S, S)
    t.colorSpace = THREE.SRGBColorSpace
    t.magFilter = THREE.LinearFilter
    t.minFilter = THREE.LinearMipmapLinearFilter
    t.generateMipmaps = true
    t.needsUpdate = true
    const m = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.MeshStandardMaterial({
        map: t,
        transparent: true,
        depthWrite: false,
        roughness: 1,
        polygonOffset: true,
        polygonOffsetFactor: -8,
        polygonOffsetUnits: -16,
      }),
      16,
    )
    m.frustumCulled = false
    m.receiveShadow = true
    m.count = 0
    marcas = { m, i: 0, t: [] }
  }
  if (marcas.m.parent !== g.scene) g.scene.add(marcas.m)
  const i = marcas.i++ % 16
  Q.setFromUnitVectors(Z, n)
  marcas.m.setMatrixAt(i, M.compose(p, Q, new THREE.Vector3(r, r, r)))
  marcas.m.instanceMatrix.needsUpdate = true
  marcas.m.count = Math.max(marcas.m.count, i + 1)
  marcas.t[i] = g.time
}
/** Solo lo que se ve y se oye. `f` es la fuerza: 0,3 un petardo, 1 un cartucho. */
function fuego(g: Game, x: number, y: number, z: number, f: number) {
  const P = g.particulas,
    R = Math.random,
    k = [0.5, 0.8, 1][g.quality],
    n = (v: number) => Math.max(1, Math.round(v * k * (0.35 + 0.65 * Math.min(1.4, f)))),
    e = Math.cbrt(f),
    lanza = (v: number, alto = 0) => {
      const a = R() * 6.283,
        u = alto + (1 - alto) * R(),
        h = Math.sqrt(1 - u * u)
      return { vx: Math.cos(a) * h * v, vy: u * v, vz: Math.sin(a) * h * v }
    }
  P.pon('destello', { x, y: y + 0.5, z, vida: 0.16, r: [4.5 * e, 7 * e], color: '#ffd9a0' })
  // anillo de polvo a ras de suelo, columna de humo, bola de fuego y chispas
  for (let i = 0, m = n(16); i < m; i++) {
    const a = (i / m) * 6.283 + R() * 0.3,
      v = (7 + R() * 4) * e
    P.pon('humo', {
      x,
      y: y + 0.2,
      z,
      vx: Math.cos(a) * v,
      vy: 0.5 + R(),
      vz: Math.sin(a) * v,
      vida: 1.1 + R() * 0.9,
      r: [0.3 * e, 1.5 * e],
      color: '#a4937b',
      alfa: 0.4,
      freno: 3.4,
    })
  }
  for (let i = 0, m = n(15); i < m; i++)
    P.pon('humo', {
      x: x + (R() - 0.5) * e,
      y: y + 0.6 * e,
      z: z + (R() - 0.5) * e,
      ...lanza(2.6 * e, 0.4),
      vida: 2.2 + R() * 2.4,
      r: [0.6 * e, 2.5 * e],
      color: i % 3 ? '#2e2b29' : '#55504b',
      alfa: 0.62,
      freno: 1.5,
      g: 1.5,
      espera: 0.05 + R() * 0.3,
    })
  for (let i = 0, m = n(22); i < m; i++)
    P.pon('fuego', {
      x,
      y: y + 0.5 * e,
      z,
      ...lanza((3 + R() * 5) * e, 0.1),
      vida: 0.45 + R() * 0.55,
      r: [0.45 * e, 1.7 * e],
      color: '#2a2523',
      freno: 4.5,
      g: 5,
    })
  for (let i = 0, m = n(46); i < m; i++)
    P.pon('chispa', {
      x,
      y: y + 0.4,
      z,
      ...lanza((9 + R() * 15) * e),
      vida: 0.4 + R() * 0.9,
      r: [0.035, 0.012],
      color: i % 4 ? '#ffb14a' : '#fff0c8',
      freno: 1.4,
      g: -9.8,
    })
  // terrones: trozos oscuros que caen con peso
  for (let i = 0, m = n(14); i < m; i++)
    P.pon('gota', {
      x,
      y: y + 0.3,
      z,
      ...lanza((5 + R() * 7) * e, 0.3),
      vida: 1.1,
      r: [0.06 * e, 0.05 * e],
      color: '#4b4034',
      freno: 0.3,
      g: -9.8,
    })
  g.audio.play('explosion', Math.min(1, 0.35 + f * 0.6) * Math.max(0.12, 1 - Math.hypot(x - g.x, z - g.z) / 160))
  const d = Math.hypot(x - g.x, z - g.z)
  g.sacude(Math.min(1, f) * Math.max(0, 1 - d / 45))
  g.fogonazo(x, y + 1.4, z, f)
  if (d < 40) navigator.vibrate?.(Math.round(40 + 90 * f))
}
/** Todo lo que hace una carga al estallar. La armadura no daña lo propio; un explosivo sí. */
export function estalla(g: Game, x: number, y: number, z: number, f = 1, propio = true) {
  fuego(g, x, y, z, f)
  const suelo = g.map.ground(x, z, y + 1),
    mata = RADIO * f,
    toca = DANO * f
  if (y - suelo < 1.6 && g.map.water(x, z) === null) {
    const s = 0.8,
      n = new THREE.Vector3(
        g.map.ground(x - s, z, y + 1) - g.map.ground(x + s, z, y + 1),
        2 * s,
        g.map.ground(x, z - s, y + 1) - g.map.ground(x, z + s, y + 1),
      )
    if (Math.hypot(n.x, n.z) < 2) marca(g, new THREE.Vector3(x, suelo + 0.03, z), n.normalize(), 0.7 + 1.5 * f)
  }
  // la fachada más próxima queda tiznada y suelta revoco
  if (f > 0.25) {
    const q = g.map.collide(x, z, 0.5 + 1.4 * f, y + 0.8),
      nx = q.x - x,
      nz = q.z - z,
      l = Math.hypot(nx, nz)
    if (q.hit && l > 0.05) {
      const n = new THREE.Vector3(nx / l, 0, nz / l),
        h = 0.5 + 1.4 * f - l
      marca(g, new THREE.Vector3(x - n.x * (h - 0.05), y + 0.9 + 0.3 * f, z - n.z * (h - 0.05)), n, 0.6 + 1.2 * f)
      salta(g, x, y + 1.2, z, Math.round(8 * f), '#cdbfa6', 4)
    }
  }
  for (const v of [...g.life.all(), ...g.extras]) {
    const dx = v.x - x,
      dz = v.z - z,
      d = Math.hypot(dx, dz) || 1,
      mio = v === g.car || v === g.mine || v === g.dos
    if (Math.abs(v.y - y) > 4 || d > toca + v.m.len * 0.25 || (mio && !propio)) continue
    if (!mio && d < mata + v.m.len * 0.25 && f > 0.6) destroza(g, v, dx / d, dz / d, f)
    else if (!roto(v) && !g.life.linea.includes(v)) {
      const k = f * (1 - Math.max(0, d - v.m.len * 0.5) / (toca + 0.01))
      if (k <= 0) continue
      v.health = Math.max(0, v.health - 75 * k)
      v.hunde(v.x - (dx / d) * v.m.wid * 0.5, v.z - (dz / d) * v.m.wid * 0.5, 9 * k)
      if (v !== g.car) {
        v.ex += (dx / d) * 5 * k
        v.ez += (dz / d) * 5 * k
        v.giro += (Math.random() - 0.5) * 3 * k
      }
      if (k > 0.3) salta(g, v.x, v.y + 0.8, v.z, 4, v.color, 3)
      if (mio && k > 0.12)
        g.ui.toast(v.health > 0 ? 'La explosión ha dañado tu vehículo' : 'Tu vehículo no arranca. Llévalo al taller', 'bad')
    }
  }
  for (const p of personas(g)) {
    const dx = p.x - x,
      dz = p.z - z,
      d = Math.hypot(dx, dz) || 1
    if (d < mata && Math.abs(p.y - y) < 4 && tumba(g, p, (dx / d) * 6 * f, (dz / d) * 6 * f, d < 2 * f && f > 0.6)) g.state.addWanted(1)
  }
  if (f > 0.25)
    for (const r of g.map.sueltos(x, z, 2.6 * Math.sqrt(f), y)) {
      g.ext.arrasa(r, y)
      salta(g, x, y + 0.5, z, 6, '#8d9396', 5)
    }
  alcanzaObjetos(g, x, y, z, f)
  if (propio) onda(g, x, y, z, f)
  espanta(g, 25 + 25 * f)
}
/** Estallido dentro de un instante: así una bombona hace saltar a la de al lado una tras otra. */
export const luego = (t: number, x: number, y: number, z: number, f: number) => pendientes.push({ t, x, y, z, f })
export const explosion: Modulo = {
  update(g, dt) {
    g.expuesto.estalla = estalla
    for (const p of pendientes) p.t -= dt
    const ya = pendientes.filter(p => p.t <= 0)
    pendientes = pendientes.filter(p => p.t > 0)
    for (const p of ya) if (!g.room) estalla(g, p.x, p.y, p.z, p.f)
    for (const r of restos) {
      r.t -= dt
      if (r.t > 12 && Math.random() < dt * (r.t > 45 ? 9 : 4) && Math.hypot(r.v.x - g.x, r.v.z - g.z) < 60) {
        const x = r.v.x + (Math.random() - 0.5) * 1.2,
          z = r.v.z + (Math.random() - 0.5) * 1.2
        g.particulas.pon('humo', {
          x,
          y: r.v.y + 1.1,
          z,
          vy: 0.9,
          vida: 3,
          r: [0.35, 1.5],
          color: '#24211f',
          alfa: 0.5,
          freno: 0.5,
          g: 0.6,
        })
        if (r.t > 40) g.particulas.pon('fuego', { x, y: r.v.y + 0.8, z, vy: 0.8, vida: 0.6, r: [0.35, 0.6], color: '#1d1a18', g: 1.5 })
      }
      if (r.t <= 0) {
        g.life.parked = g.life.parked.filter(v => v !== r.v)
        r.v.root.removeFromParent()
      }
    }
    restos = restos.filter(r => r.t > 0)
  },
}
