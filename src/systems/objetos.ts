/** Objetos sueltos con física propia: cajas que se rompen, conos, neumáticos que ruedan, y bidones y bombonas que estallan. Se empujan andando, con el coche o a golpes. */
import * as THREE from 'three'
import type { Game } from '../game'
import type { Modulo } from './registro'
import datos from '../places/datos/objetos.json'
import { Geo, flat } from '../world/geo'
import { salta } from './golpes'
import { luego } from './explosion'

export type Tipo = 'caixa' | 'bido' | 'bombona' | 'con' | 'roda'
interface Clase {
  /** Radio y altura en metros. */ r: number
  h: number
  masa: number
  rebote: number
  /** Fuerza con la que estalla; 0 no estalla. */ f: number
  /** Golpe, en puntos de daño, que lo rompe. */ rompe: number
  color: string
}
export const CLASE: Record<Tipo, Clase> = {
  caixa: { r: 0.33, h: 0.6, masa: 9, rebote: 0.2, f: 0, rompe: 14, color: '#a87b4c' },
  bido: { r: 0.29, h: 0.88, masa: 24, rebote: 0.25, f: 1.35, rompe: 30, color: '#b3392b' },
  bombona: { r: 0.16, h: 0.56, masa: 14, rebote: 0.3, f: 1.1, rompe: 30, color: '#e2701f' },
  con: { r: 0.2, h: 0.52, masa: 1.5, rebote: 0.35, f: 0, rompe: 999, color: '#e2641e' },
  roda: { r: 0.31, h: 0.2, masa: 7, rebote: 0.55, f: 0, rompe: 999, color: '#1d1e20' },
}
export interface Objeto {
  id: number
  tipo: Tipo
  x: number
  /** Centro. */ y: number
  z: number
  vx: number
  vy: number
  vz: number
  q: THREE.Quaternion
  w: THREE.Vector3
  quieto: boolean
  fuera: boolean
  /** Sitio de partida, para volver al día siguiente. */ casa: [number, number]
}
/** Avanza un objeto. `suelo` da la cota bajo un punto y `choca` lo saca de las paredes. Regla pura, para poder probarla. */
const EJE = new THREE.Vector3(),
  T = new THREE.Vector3(),
  DQ = new THREE.Quaternion()
export function avanza(
  o: Objeto,
  dt: number,
  suelo: (x: number, z: number, y: number) => number,
  choca: (x: number, z: number, r: number, y: number) => { x: number; z: number; hit: boolean },
) {
  const c = CLASE[o.tipo]
  o.vy -= 9.8 * dt
  let x = o.x + o.vx * dt,
    z = o.z + o.vz * dt
  const p = choca(x, z, c.r, o.y)
  if (p.hit) {
    const nx = p.x - x,
      nz = p.z - z,
      l = Math.hypot(nx, nz)
    if (l > 1e-5) {
      const n = (o.vx * nx + o.vz * nz) / l
      if (n < 0) {
        o.vx -= ((1 + c.rebote) * n * nx) / l
        o.vz -= ((1 + c.rebote) * n * nz) / l
        o.w.multiplyScalar(0.7)
      }
    }
    x = p.x
    z = p.z
  }
  o.x = x
  o.z = z
  o.y += o.vy * dt
  EJE.set(0, 1, 0).applyQuaternion(o.q)
  // altura del centro según lo tumbado que esté
  const a = Math.abs(EJE.y),
    s = Math.sqrt(Math.max(0, 1 - a * a)),
    alto = (a * c.h) / 2 + s * c.r,
    g = suelo(o.x, o.z, o.y),
    toca = o.y - alto <= g + 0.01
  if (toca) {
    o.y = g + alto
    if (o.vy < -1.2) {
      o.vy *= -c.rebote
      o.w.x += o.vz * 0.6
      o.w.z -= o.vx * 0.6
    } else o.vy = 0
    // cuesta abajo, lo que está tumbado rueda; lo que está de pie roza y se para
    const e = 0.4,
      gx = (suelo(o.x + e, o.z, o.y) - suelo(o.x - e, o.z, o.y)) / (2 * e),
      gz = (suelo(o.x, o.z + e, o.y) - suelo(o.x, o.z - e, o.y)) / (2 * e),
      tumbado = a < 0.5 && o.tipo !== 'caixa' && o.tipo !== 'con'
    if (tumbado) {
      const l = Math.hypot(EJE.x, EJE.z) || 1,
        // sentido en el que puede rodar: perpendicular a su eje
        rx = EJE.z / l,
        rz = -EJE.x / l,
        cae = -(gx * rx + gz * rz) * 9.8 * 0.65
      let v = o.vx * rx + o.vz * rz
      const u = (o.vx * EJE.x + o.vz * EJE.z) / l
      v = (v + (Math.abs(cae) > 0.35 ? cae * dt : 0)) * Math.exp(-dt * 0.45)
      const w = u * Math.exp(-dt * 6)
      o.vx = rx * v + (EJE.x / l) * w
      o.vz = rz * v + (EJE.z / l) * w
      T.set(o.vz / c.r, 0, -o.vx / c.r)
      o.w.lerp(T, Math.min(1, dt * 12))
      // el eje acaba horizontal
      DQ.setFromUnitVectors(EJE, T.set(EJE.x / l, 0, EJE.z / l))
      o.q.slerp(DQ.multiply(o.q), Math.min(1, dt * 8))
    } else {
      const k = Math.exp(-dt * (o.tipo === 'con' ? 3 : 4.5))
      o.vx *= k
      o.vz *= k
      o.w.multiplyScalar(Math.exp(-dt * 5))
      // se asienta sobre la base, o sobre un lado si es una caja
      if (o.tipo === 'caixa') {
        const m = new THREE.Vector3(1, 0, 0).applyQuaternion(o.q),
          n = new THREE.Vector3(0, 0, 1).applyQuaternion(o.q),
          b = [EJE.clone(), m, n].sort((p, q) => Math.abs(q.y) - Math.abs(p.y))[0]
        DQ.setFromUnitVectors(b, T.set(0, Math.sign(b.y) || 1, 0))
      } else if (a > 0.75) DQ.setFromUnitVectors(EJE, T.set(0, Math.sign(EJE.y) || 1, 0))
      else DQ.setFromUnitVectors(EJE, T.set(EJE.x, 0, EJE.z).normalize())
      o.q.slerp(DQ.multiply(o.q), Math.min(1, dt * 7))
    }
  }
  const l = o.w.length()
  if (l > 1e-3) o.q.premultiply(DQ.setFromAxisAngle(T.copy(o.w).divideScalar(l), l * dt)).normalize()
  if (toca && Math.hypot(o.vx, o.vz) < 0.06 && Math.abs(o.vy) < 0.1 && l < 0.15) {
    o.quieto = true
    o.vx = o.vy = o.vz = 0
    o.w.set(0, 0, 0)
  }
}
/** Da un empujón: `ix`, `iy`, `iz` es velocidad para un objeto de 10 kg. */
export function empuja(o: Objeto, ix: number, iy: number, iz: number) {
  const k = Math.min(1.6, 10 / CLASE[o.tipo].masa)
  o.vx += ix * k
  o.vy += iy * k
  o.vz += iz * k
  o.w.x += iz * k * 1.1
  o.w.z -= ix * k * 1.1
  o.quieto = false
}

let lista: Objeto[] = [],
  malla: THREE.BatchedMesh | null = null,
  dia = -1
const M = new THREE.Matrix4(),
  P = new THREE.Vector3(),
  UNO = new THREE.Vector3(1, 1, 1),
  VISTA = 70
/** Los que hay a la vista: la puntería también los alcanza. */
export const objetos = () => lista
function modelo(t: Tipo) {
  const g = new Geo(),
    { r, h, color } = CLASE[t],
    b = -h / 2
  if (t === 'caixa') {
    const L = r * 2 * 0.92
    g.box(L - 0.04, h - 0.04, L - 0.04, 0, 0, 0, '#8a6238')
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const y = b + 0.075 + i * 0.15
        g.box(L, 0.13, 0.02, 0, y, (s * L) / 2, i % 2 ? color : '#b98d5b')
        g.box(0.02, 0.13, L, (s * L) / 2, y, 0, i % 2 ? '#9c7043' : color)
      }
    for (const s of [-1, 1]) {
      for (const q of [-1, 1]) g.box(0.06, h, 0.06, (s * L) / 2, 0, (q * L) / 2, '#6f4c2a')
      g.box(0.05, h * 1.05, 0.025, 0, 0, s * (L / 2 + 0.015), '#6f4c2a', 0, 0, 0, 0.8)
    }
    for (let i = 0; i < 4; i++) g.box(L, 0.02, 0.13, 0, h / 2, -L / 2 + 0.08 + i * 0.15, i % 2 ? '#b98d5b' : color)
  }
  if (t === 'bido') {
    g.cyl(r - 0.012, r - 0.012, h, 0, 0, 0, color, 18)
    for (const y of [b + 0.02, -0.14, 0.15, h / 2 - 0.02]) g.cyl(r, r, 0.035, 0, y, 0, '#8f2c21', 18)
    g.cyl(r - 0.04, r - 0.04, 0.01, 0, h / 2 + 0.002, 0, '#7e2a20', 18)
    g.cyl(0.035, 0.035, 0.03, 0.15, h / 2 + 0.01, 0, '#c9ccce', 8)
    // rombo de aviso, sin marca
    g.box(0.2, 0.2, 0.012, 0, 0.005, r - 0.006, '#f0b429', 0, 0, 0, 0.785)
    g.box(0.03, 0.09, 0.014, 0, 0.02, r - 0.003, '#17181a')
    g.box(0.03, 0.025, 0.014, 0, -0.05, r - 0.003, '#17181a')
  }
  if (t === 'bombona') {
    g.cyl(r, r, 0.34, 0, -0.03, 0, color, 16)
    g.ball(r, 0, 0.14, 0, color, 1, 0.55, 1, 0, 2)
    g.ball(r, 0, -0.2, 0, color, 1, 0.45, 1, 0, 2)
    g.cyl(r * 0.8, r * 0.8, 0.05, 0, b + 0.03, 0, '#c25c16', 14)
    g.cyl(0.03, 0.035, 0.07, 0, 0.24, 0, '#b9a25a', 8)
    for (const s of [-1, 1]) g.cyl(0.012, 0.012, 0.13, s * 0.09, 0.22, 0, '#c25c16', 6)
    g.box(0.2, 0.02, 0.05, 0, 0.275, 0, '#c25c16')
  }
  if (t === 'con') {
    g.box(0.38, 0.03, 0.38, 0, b + 0.015, 0, '#26282b')
    g.cyl(0.03, 0.14, h - 0.03, 0, 0.015, 0, color, 14)
    g.cyl(0.073, 0.1, 0.12, 0, 0.0, 0, '#f2f1ec', 14)
  }
  if (t === 'roda') {
    g.add(new THREE.TorusGeometry(r - 0.09, 0.09, 8, 18).rotateX(Math.PI / 2).scale(1, 1.1, 1), color)
    g.cyl(r - 0.012, r - 0.012, 0.13, 0, 0, 0, '#26282b', 18)
    g.cyl(r - 0.12, r - 0.12, 0.135, 0, 0, 0, '#85898c', 14)
  }
  return g.build()
}
/** Coloca los de cada grupo. Cada día vuelven a su sitio. */
function coloca(g: Game) {
  if (malla) {
    malla.removeFromParent()
    malla.dispose()
  }
  const grupos = datos.grupos as { x: number; z: number; o: Tipo[] }[],
    total = grupos.reduce((n, q) => n + q.o.length, 0),
    G = Object.fromEntries((Object.keys(CLASE) as Tipo[]).map(t => [t, modelo(t)])),
    v = Object.values(G).reduce((n, q) => n + q.attributes.position.count, 0),
    i = Object.values(G).reduce((n, q) => n + (q.index?.count ?? 0), 0)
  malla = new THREE.BatchedMesh(total, v, i, flat)
  malla.castShadow = malla.receiveShadow = true
  malla.frustumCulled = false
  malla.sortObjects = false
  const id = Object.fromEntries(Object.entries(G).map(([t, q]) => [t, malla!.addGeometry(q)]))
  lista = []
  for (const q of grupos)
    q.o.forEach((t, k) => {
      const c = CLASE[t],
        a = k * 2.4 + q.x,
        d = k ? 0.75 * Math.sqrt(k) : 0,
        x = q.x + Math.sin(a) * d,
        z = q.z + Math.cos(a) * d,
        n = malla!.addInstance(id[t])
      lista.push({
        id: n,
        tipo: t,
        x,
        y: g.map.ground(x, z, 1e4) + c.h / 2,
        z,
        vx: 0,
        vy: 0,
        vz: 0,
        q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a),
        w: new THREE.Vector3(),
        quieto: true,
        fuera: false,
        casa: [x, z],
      })
    })
  for (const o of lista) pinta(o)
  g.scene.add(malla)
  g.expuesto.objetos = lista
  g.expuesto.golpeaObjeto = golpeaObjeto
}
const pinta = (o: Objeto) => malla!.setMatrixAt(o.id, M.compose(P.set(o.x, o.y, o.z), o.q, UNO))
function quita(o: Objeto) {
  o.fuera = true
  malla?.setVisibleAt(o.id, false)
}
function revienta(g: Game, o: Objeto, espera = 0) {
  const c = CLASE[o.tipo]
  quita(o)
  if (c.f) return luego(espera, o.x, o.y, o.z, c.f)
  salta(g, o.x, o.y, o.z, 12, c.color, 3.4)
  g.audio.play('crash', 0.4)
  for (let i = 0; i < 5; i++)
    g.particulas.pon('humo', {
      x: o.x,
      y: o.y,
      z: o.z,
      vx: (Math.random() - 0.5) * 2,
      vy: 0.6,
      vz: (Math.random() - 0.5) * 2,
      vida: 0.9,
      r: [0.2, 0.7],
      color: '#b49a78',
      alfa: 0.35,
      freno: 2,
    })
}
/** Golpe de `n` puntos en la dirección (dx, dz). Con un arma de fuego, bidones y bombonas estallan al primer impacto. */
export function golpeaObjeto(g: Game, o: Objeto, n: number, dx: number, dz: number, bala = false) {
  if (o.fuera) return
  const c = CLASE[o.tipo],
    l = Math.hypot(dx, dz) || 1
  if (n >= c.rompe || (bala && c.f)) return revienta(g, o)
  empuja(o, (dx / l) * Math.min(7, n * 0.2), Math.min(3, n * 0.08), (dz / l) * Math.min(7, n * 0.2))
}
/** Una explosión cercana los lanza, los rompe o los hace estallar en cadena. */
export function alcanzaObjetos(g: Game, x: number, y: number, z: number, f: number) {
  for (const o of lista) {
    if (o.fuera) continue
    const dx = o.x - x,
      dz = o.z - z,
      d = Math.hypot(dx, dz) || 0.1
    if (d > 9 * f || Math.abs(o.y - y) > 4) continue
    const k = 1 - d / (9 * f),
      c = CLASE[o.tipo]
    if (c.f && d < 4.4 * f) revienta(g, o, 0.12 + d * 0.06)
    else if (!c.f && c.rompe < 100 && d < 2.6 * f) revienta(g, o)
    else empuja(o, (dx / d) * 11 * k, 6 * k, (dz / d) * 11 * k)
  }
}
export const cosas: Modulo = {
  update(g, dt) {
    if (g.room || g.mode === 'home') return
    if (dia !== g.state.d.day || malla?.parent !== g.scene) {
      dia = g.state.d.day
      coloca(g)
    }
    const v = g.car,
      s = g.mode === 'walk' && !g.air ? g.speed : 0
    let hay = false
    for (const o of lista) {
      if (o.fuera) continue
      const dx = o.x - g.x,
        dz = o.z - g.z,
        d = Math.hypot(dx, dz),
        cerca = d < VISTA
      if (cerca) hay = true
      malla!.setVisibleAt(o.id, cerca)
      if (!cerca) continue
      const c = CLASE[o.tipo]
      if (v && Math.abs(o.y - v.y) < 1.6) {
        const [S, C] = v.dir,
          a = dx * S + dz * C,
          b = dx * C - dz * S,
          w = Math.abs(v.v)
        if (Math.abs(a) < v.m.len / 2 + c.r && Math.abs(b) < v.m.wid / 2 + c.r && w > 0.8) {
          if (w * 3.4 > c.rompe) revienta(g, o)
          else {
            // sale por delante y algo hacia el lado por el que ha tocado
            const m = Math.sign(v.v),
              e = Math.max(0, w * 1.15 - (o.vx * S + o.vz * C) * m)
            o.x += S * m * 0.12
            o.z += C * m * 0.12
            empuja(o, (S * m + C * Math.sign(b) * 0.35) * e * 0.8, w * 0.16, (C * m - S * Math.sign(b) * 0.35) * e * 0.8)
            v.v *= 1 - Math.min(0.12, c.masa / 300)
            if (e > 2) g.audio.play('golpe', Math.min(0.8, w / 14))
          }
        }
      } else if (s > 0.3 && d < c.r + 0.34 && Math.abs(o.y - g.y) < 1.2 && o.vx * dx + o.vz * dz < d * s) {
        empuja(o, (dx / (d || 1)) * s * 0.9, 0, (dz / (d || 1)) * s * 0.9)
        // no se atraviesan
        o.x = g.x + (dx / (d || 1)) * (c.r + 0.35)
        o.z = g.z + (dz / (d || 1)) * (c.r + 0.35)
      }
      if (o.quieto) continue
      avanza(
        o,
        Math.min(dt, 0.05),
        (x, z, y) => g.map.ground(x, z, y),
        (x, z, r, y) => g.map.collide(x, z, r, y),
      )
      const agua = g.map.water(o.x, o.z)
      if (agua !== null && o.y < agua - 0.2) {
        g.audio.play('splash', 0.4)
        quita(o)
        continue
      }
      pinta(o)
    }
    malla!.visible = hay
  },
}
