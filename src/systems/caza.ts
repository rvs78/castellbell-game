/** Jabalíes en los bosques del río. Solo salen si se lleva un arma de fuego. */
import * as THREE from 'three'
import type { Game } from '../game'
import type { Modulo } from './registro'
import { Geo, flat } from '../world/geo'
import { deFuego } from './armas'

export interface Presa {
  x: number
  y: number
  z: number
  yaw: number
  vida: number
  estado: 'pasta' | 'huye' | 'embiste' | 'cae'
  t: number
  fase: number
  m: THREE.Group
  patas: THREE.Mesh[]
  v: number
}
export const PRECIO = 45,
  RACIONES = 3
let L: Presa[] = [],
  pausa = 0,
  tick = 0,
  avisado = false,
  huellas: THREE.InstancedMesh | null = null,
  cuerpo: THREE.BufferGeometry | null = null,
  pata: THREE.BufferGeometry | null = null
export const presas = () => L.filter(q => q.estado !== 'cae')
const giro = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
function modelo() {
  if (!cuerpo) {
    const g = new Geo(),
      P = '#4a3a2e',
      O = '#382b22'
    g.ball(0.34, 0, 0.56, 0.12, P, 0.8, 0.95, 1.15, 0, 2)
    g.ball(0.3, 0, 0.52, -0.28, P, 0.78, 0.88, 1.1, 0, 2)
    g.ball(0.2, 0, 0.54, 0.52, O, 0.85, 0.9, 1.25, 0, 2)
    g.cyl(0.055, 0.1, 0.26, 0, 0.46, 0.78, O, 9, 0, Math.PI / 2 + 0.12)
    g.cyl(0.057, 0.05, 0.03, 0, 0.445, 0.91, '#7a5a50', 9, 0, Math.PI / 2)
    for (const s of [-1, 1]) {
      g.cyl(0.0, 0.055, 0.13, s * 0.1, 0.75, 0.46, O, 5, 0, -0.2, s * -0.3)
      g.cyl(0.003, 0.014, 0.09, s * 0.06, 0.475, 0.83, '#e9dfc6', 6, 0, -0.4, s * 0.5)
      g.ball(0.017, s * 0.115, 0.6, 0.62, '#0d0b0a')
    }
    for (let i = 0; i < 9; i++) g.box(0.03, 0.11, 0.09, 0, 0.9 - Math.abs(i - 3) * 0.017, 0.36 - i * 0.1, '#2a201a', 0, 0, -0.5)
    g.cyl(0.006, 0.012, 0.2, 0, 0.55, -0.62, O, 5, 0, 0.5)
    cuerpo = g.build()
    const q = new Geo()
    q.cyl(0.062, 0.035, 0.26, 0, -0.12, 0, P, 7)
    q.cyl(0.03, 0.027, 0.17, 0, -0.3, 0.01, O, 7)
    q.box(0.05, 0.035, 0.075, 0, -0.39, 0.02, '#17120f')
    pata = q.build()
  }
  const m = new THREE.Group(),
    b = new THREE.Mesh(cuerpo, flat)
  b.castShadow = true
  m.add(b)
  const patas = [
    [0.13, 0.27],
    [-0.13, 0.27],
    [0.13, -0.36],
    [-0.13, -0.36],
  ].map(([x, z]) => {
    const p = new THREE.Mesh(pata!, flat)
    p.position.set(x, 0.41, z)
    p.castShadow = true
    m.add(p)
    return p
  })
  return { m, patas }
}
/** Bosque a menos de 170 m del río. */
export function esBosque(g: Game, x: number, z: number) {
  if (g.map.classAt(x, z) !== 0) return false
  const w = g.map.raw.water.line
  for (let i = 0; i < w.length; i += 2) if (Math.abs(w[i] - x) < 170 && Math.abs(w[i + 1] - z) < 170) return true
  return false
}
const pisa = (g: Game, x: number, z: number) =>
  g.map.inside(x, z, 25) &&
  [0, 1].includes(g.map.classAt(x, z)) &&
  g.map.slope(x, z) < 0.9 &&
  !g.map.blocked(x, z, 0.5, g.map.terrain(x, z) + 0.4)
export function suelta(g: Game, x: number, z: number) {
  const q = modelo(),
    p: Presa = { ...q, x, z, y: g.map.terrain(x, z), yaw: Math.random() * 6.28, vida: 100, estado: 'pasta', t: 2, fase: 0, v: 0 }
  g.scene.add(p.m)
  L.push(p)
  return p
}
function rastro(g: Game, p: Presa) {
  if (!huellas) {
    const q = new Geo()
    for (const s of [-1, 1]) q.cyl(0.022, 0.022, 0.01, s * 0.024, 0, 0, '#2c2118', 7)
    huellas = new THREE.InstancedMesh(q.build(), flat, 26)
    huellas.frustumCulled = false
  }
  if (huellas.parent !== g.scene) g.scene.add(huellas)
  const M = new THREE.Matrix4(),
    dx = p.x - g.x,
    dz = p.z - g.z,
    a = Math.atan2(dx, dz)
  for (let i = 0; i < 26; i++) {
    const k = 0.06 + i / 30,
      w = Math.sin(i * 0.5) * 1.2,
      x = g.x + dx * k + Math.cos(a) * (w + (i % 2 ? 0.1 : -0.1)),
      z = g.z + dz * k - Math.sin(a) * (w + (i % 2 ? 0.1 : -0.1))
    huellas.setMatrixAt(
      i,
      M.makeRotationY(a)
        .scale(new THREE.Vector3(1.6, 1, 2))
        .setPosition(x, g.map.terrain(x, z) + 0.025, z),
    )
  }
  huellas.instanceMatrix.needsUpdate = true
  huellas.visible = true
}
export function hiere(g: Game, p: Presa, n: number) {
  p.vida -= n
  g.audio.play('jabali', 0.8)
  g.chispa.burst(p.x, p.y + 0.7, p.z, 6, 1.6, '#b9a27c')
  if (p.vida <= 0) {
    p.estado = 'cae'
    p.t = 90
    p.v = 0
    g.ui.toast('¡Jabalí abatido! Acércate a recogerlo', 'good')
  } else {
    p.estado = Math.random() < 0.65 ? 'embiste' : 'huye'
    p.t = 7
  }
  for (const q of L)
    if (q !== p && q.estado === 'pasta') {
      q.estado = 'huye'
      q.t = 8
    }
}
async function recoge(g: Game, p: Presa) {
  const i = await g.ui.card(
    'Jabalí',
    'La sociedad de cazadores lo recoge y te lo cambia.',
    [
      { t: 'Cambiarlo por dinero', sub: `${PRECIO} €`, main: true },
      { t: 'Cambiarlo por carne', sub: `${RACIONES} raciones de estofado para la mochila` },
    ],
    { close: 'Dejarlo' },
  )
  if (i < 0) return
  await g.agacha()
  quita(p)
  g.state.d.stats.caza = (g.state.d.stats.caza ?? 0) + 1
  if (i) g.state.add('senglar', RACIONES)
  else g.state.earn(PRECIO)
  g.audio.play(i ? 'win' : 'coin')
  g.ui.toast(i ? 'Estofado de jabalí, a la mochila' : `+${PRECIO} €`, 'good')
  g.save()
}
const quita = (p: Presa) => {
  p.m.removeFromParent()
  L = L.filter(q => q !== p)
  if (huellas) huellas.visible = false
}
export const caza: Modulo = {
  calle(g, pon) {
    for (const p of L)
      if (p.estado === 'cae') {
        const d = Math.hypot(p.x - g.x, p.z - g.z)
        if (d < 2.2) pon('Recoger el jabalí', 8 - d, () => recoge(g, p))
      }
  },
  update(g, dt) {
    const armado = Object.keys(g.state.d.armas ?? {}).some(deFuego)
    pausa -= dt
    tick -= dt
    if (tick <= 0 && !g.room) {
      tick = 0.8
      for (const p of [...L]) if (Math.hypot(p.x - g.x, p.z - g.z) > 95) quita(p)
      if (armado && g.mode === 'walk' && !L.length && pausa <= 0 && esBosque(g, g.x, g.z))
        for (let k = 0; k < 12; k++) {
          const a = Math.random() * 6.28,
            d = 24 + Math.random() * 14,
            x = g.x + Math.sin(a) * d,
            z = g.z + Math.cos(a) * d
          if (!pisa(g, x, z)) continue
          const n = 1 + Math.floor(Math.random() * 2.4)
          for (let i = 0; i < n; i++) if (pisa(g, x + i * 1.6, z + i)) suelta(g, x + i * 1.6, z + i)
          if (!L.length) continue
          rastro(g, L[0])
          pausa = 45
          g.ui.toast(avisado ? 'Huellas frescas de jabalí' : 'Huellas frescas de jabalí. Síguelas y no te acerques demasiado')
          avisado = true
          g.audio.play('jabali', 0.3)
          break
        }
    }
    for (const p of [...L]) {
      const dx = g.x - p.x,
        dz = g.z - p.z,
        d = Math.hypot(dx, dz)
      p.t -= dt
      let v = 0,
        a = p.yaw
      if (p.estado === 'cae') {
        p.m.rotation.z += (1.45 - p.m.rotation.z) * Math.min(1, dt * 6)
        if (p.t < 0) quita(p)
        continue
      }
      if (p.estado === 'pasta') {
        if (d < 9) {
          p.estado = Math.random() < 0.3 ? 'embiste' : 'huye'
          p.t = 6
          g.audio.play('jabali', 0.6)
        } else if (Math.sin(p.fase * 0.35 + p.x) > 0.2) {
          v = 0.7
          if (p.t < 0) {
            p.t = 2 + Math.random() * 3
            p.yaw += (Math.random() - 0.5) * 2.2
            a = p.yaw
          }
        }
      }
      if (p.estado === 'huye') {
        v = 6.2
        a = Math.atan2(-dx, -dz) + Math.sin(p.fase) * 0.4
        if (p.t < 0) p.estado = 'pasta'
      }
      if (p.estado === 'embiste') {
        v = 6.8
        a = Math.atan2(dx, dz)
        if (g.mode === 'drive' || p.t < 0) p.estado = 'huye'
        if (d < 1.1 && g.mode === 'walk') {
          p.estado = 'huye'
          p.t = 6
          g.derriba(Math.sin(a) * 5, Math.cos(a) * 5)
          g.state.d.energia = Math.max(1, g.state.d.energia - 14)
          g.ui.toast('El jabalí te ha embestido', 'bad')
        }
      }
      p.fase += dt * (p.estado === 'pasta' ? 1 : 5)
      p.yaw += giro(a - p.yaw) * Math.min(1, dt * 6)
      p.v += (v - p.v) * Math.min(1, dt * 5)
      const nx = p.x + Math.sin(p.yaw) * p.v * dt,
        nz = p.z + Math.cos(p.yaw) * p.v * dt
      if (pisa(g, nx, nz)) {
        p.x = nx
        p.z = nz
      } else p.yaw += dt * 4
      p.y = g.map.terrain(p.x, p.z)
      const s = Math.sin(p.yaw) * 0.5,
        c = Math.cos(p.yaw) * 0.5
      p.m.position.set(p.x, p.y, p.z)
      p.m.rotation.set(-Math.atan2(g.map.terrain(p.x + s, p.z + c) - g.map.terrain(p.x - s, p.z - c), 1), p.yaw, 0, 'YXZ')
      p.m.userData.w = (p.m.userData.w ?? 0) + p.v * dt * 4.2
      const w = p.m.userData.w
      p.patas.forEach((q, i) => {
        q.rotation.x = Math.sin(w + (i === 0 || i === 3 ? 0 : Math.PI)) * Math.min(0.75, p.v * 0.3)
      })
    }
  },
}
