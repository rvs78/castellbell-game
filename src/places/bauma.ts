/** Sagrada Família de la Bauma: nave de mampostería con gabletes, contrafuertes rústicos y torre redonda. Medidas de la huella y del LiDAR; formas, según las fotos del autor. */
import * as THREE from 'three'
import { boxRing, rnd, type WorldMap } from '../world/map'
import type { Geo } from '../world/geo'
import { GLASS, L, METAL } from '../world/surface'

interface Marco {
  at(u: number, v: number): readonly [number, number]
  box(g: Geo, w: number, h: number, d: number, u: number, y: number, v: number, c: string, rx?: number, rz?: number): void
  geo(g: Geo, q: THREE.BufferGeometry, u: number, y: number, v: number, c: string, r?: number): void
}
const MURO = '#c6a679',
  ROCA = '#a58d68',
  LADRILLO = '#b8744f',
  PIEDRA = '#cbb999',
  TEJA = '#98503a',
  VIDRIO = '#26323c',
  NAVE = 4.7,
  LADO = 7.15,
  FONDO = 26.6,
  VANO = 6.1

/** Arco apuntado: `h` hasta el arranque y `f` de flecha. */
function ojiva(w: number, h: number, f: number, d: number) {
  const s = new THREE.Shape()
  s.moveTo(-w / 2, 0)
  s.lineTo(w / 2, 0)
  s.lineTo(w / 2, h)
  s.quadraticCurveTo(w * 0.42, h + f * 0.66, 0, h + f)
  s.quadraticCurveTo(-w * 0.42, h + f * 0.66, -w / 2, h)
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 })
}
function medioPunto(w: number, h: number, d: number) {
  const s = new THREE.Shape()
  s.moveTo(-w / 2, 0)
  s.lineTo(w / 2, 0)
  s.lineTo(w / 2, h)
  s.absarc(0, h, w / 2, 0, Math.PI, false)
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 })
}
const cil = (a: number, b: number, h: number, n = 20) => new THREE.CylinderGeometry(a, b, h, n)

export function iglesiaBauma(g: Geo, f: Marco, map: WorldMap) {
  /** Pilar de bloques sin labrar, cada hilada de un tamaño. */
  const rustico = (u: number, v: number, w: number, d: number, y0: number, y1: number) => {
    g.layer = L.rock + 1
    const n = Math.max(1, Math.round((y1 - y0) / 0.55)),
      h = (y1 - y0) / n
    for (let i = 0; i < n; i++) {
      const k = 1 + (rnd(i * 7.3 + u * 3 + v) - 0.5) * 0.24
      f.box(g, w * k, h * 0.98, d * k, u, y0 + (i + 0.5) * h, v, i % 3 ? ROCA : '#927b5a')
    }
  }
  /** Remate labrado de los contrafuertes. */
  const pinaculo = (u: number, y: number, v: number) => {
    g.layer = L.concrete + 1
    f.box(g, 0.95, 0.22, 0.95, u, y + 0.1, v, PIEDRA)
    f.box(g, 0.62, 0.9, 0.62, u, y + 0.65, v, PIEDRA)
    for (const r of [0, Math.PI / 2])
      for (const s of [-1, 1]) {
        const a = r ? 0 : s * 0.22,
          b = r ? s * 0.22 : 0
        f.geo(
          g,
          cil(0.24, 0.24, 0.78, 8)
            .rotateX(Math.PI / 2)
            .rotateY(r),
          u + a,
          y + 1.15,
          v + b,
          PIEDRA,
        )
      }
  }
  /** Ventana apuntada con recerco de ladrillo; `r` la orienta. */
  const lanceta = (u: number, y: number, v: number, w: number, h: number, r: number) => {
    const nu = Math.sin(r),
      nv = Math.cos(r)
    g.layer = L.brick + 1
    f.geo(g, ojiva(w + 0.42, h, w * 0.95 + 0.2, 0.1), u, y - 0.15, v, LADRILLO, r)
    g.layer = GLASS
    f.geo(g, ojiva(w, h, w * 0.95, 0.06), u + nu * 0.08, y, v + nv * 0.08, VIDRIO, r)
  }

  // ---- nave, naves laterales y cabecera ----
  g.layer = L.rubble + 1
  f.box(g, NAVE * 2, 14.6, FONDO, 0, 3.3, -FONDO / 2, MURO)
  f.box(g, LADO * 2, 9, 18.8, 0, 0.5, -9.4, MURO)
  f.box(g, 18.7, 9.6, 8.2, -1.3, 0.8, -22.9, MURO)
  {
    const s = new THREE.Shape([new THREE.Vector2(-NAVE, 0), new THREE.Vector2(NAVE, 0), new THREE.Vector2(0, 5.2)])
    f.geo(g, new THREE.ExtrudeGeometry(s, { depth: FONDO, bevelEnabled: false }).translate(0, 0, -FONDO), 0, 10.6, 0, MURO)
  }
  g.layer = L.roof + 1
  const a = Math.atan2(5.2, NAVE),
    l = Math.hypot(5.2, NAVE) + 0.25
  for (const s of [-1, 1]) {
    f.box(g, l, 0.2, FONDO - 0.6, (s * NAVE) / 2, 13.32, -FONDO / 2 - 0.2, TEJA, 0, -s * a)
    f.box(g, 2.9, 0.18, 18.4, s * (NAVE + 1.25), 5.85, -9.7, TEJA, 0, -s * 0.52)
  }
  f.box(g, 19.2, 0.25, 8.6, -1.3, 5.7, -22.9, TEJA)
  g.layer = L.rubble + 1
  f.box(g, NAVE * 2 - 0.1, 5.6, 7.6, 0, 7.8, -22.7, MURO)

  // ---- costados: tres vanos con gablete, triple ventana y contrafuertes ----
  for (const s of [-1, 1]) {
    const r = (s * Math.PI) / 2
    for (let i = 0; i < 3; i++) {
      const v = -0.75 - (i + 0.5) * VANO
      g.layer = L.rubble + 1
      f.geo(g, ojiva(VANO - 0.7, 3.6, 4.9, NAVE + 0.35), 0, 6.4, v, MURO, r)
      g.layer = L.brick + 1
      f.geo(g, ojiva(VANO - 1.7, 3.3, 4, 0.06), s * (NAVE + 0.33), 6.5, v, LADRILLO, r)
      g.layer = L.rubble + 1
      f.geo(g, ojiva(VANO - 2.3, 3.2, 3.5, 0.05), s * (NAVE + 0.37), 6.5, v, '#cfa880', r)
      for (const j of [-1, 0, 1]) lanceta(s * (NAVE + 0.4), 7.1, v + j * 1.12, 0.52, j ? 2.7 : 3.9, r)
      // florón
      g.layer = L.brick + 1
      f.box(g, 0.34, 0.9, 0.34, s * (NAVE - 0.1), 15.2, v, LADRILLO)
      g.layer = L.concrete + 1
      f.geo(g, new THREE.IcosahedronGeometry(0.42, 0), s * (NAVE - 0.1), 15.95, v, PIEDRA)
      // ventanas de la nave lateral
      for (const j of [-1, 1]) lanceta(s * (LADO + 0.02), 1.9, v + j * 1.05, 0.36, 1.5, r)
    }
    for (let i = 0; i < 4; i++) {
      const v = -0.75 - i * VANO
      if (s > 0 && i === 0) continue // aquí está la torre
      rustico(s * (LADO + 0.25), v, 1.25, 1, -3, 4.6)
      rustico(s * (LADO - 0.55), v, 1.3, 0.95, 4.6, 6)
      rustico(s * (NAVE + 0.75), v, 1.35, 0.95, 5.5, 11.6)
      g.layer = L.concrete + 1
      f.box(g, 1.7, 0.3, 1.15, s * (NAVE + 0.85), 11.75, v, PIEDRA)
      rustico(s * (NAVE + 0.4), v, 0.85, 0.85, 11.9, 12.9)
      pinaculo(s * (NAVE + 0.4), 12.9, v)
    }
  }

  // ---- fachada: hastial con espadaña escalonada, rosetón y portada ----
  g.layer = L.concrete + 1
  for (const s of [-1, 1]) f.box(g, l + 0.1, 0.24, 0.7, (s * NAVE) / 2, 13.42, -0.2, PIEDRA, 0, -s * a)
  rustico(-NAVE - 0.05, 0.2, 0.95, 0.8, -1, 12)
  g.layer = L.rubble + 1
  f.box(g, 3.1, 4.4, 0.9, 0, 15, -0.35, MURO)
  f.box(g, 1.35, 1.2, 0.9, 0, 17.8, -0.35, MURO)
  g.layer = L.brick + 1
  for (const s of [-1, 1]) f.box(g, 1.05, 0.16, 1.15, s * 1.13, 17.26, -0.35, LADRILLO)
  f.box(g, 1.6, 0.18, 1.2, 0, 18.45, -0.35, LADRILLO)
  f.box(g, 2.6, 0.16, 0.2, 0, 13.5, 0.14, LADRILLO)
  for (const [u, h] of [
    [-0.82, 1.3],
    [0, 2.2],
    [0.82, 1.3],
  ])
    lanceta(u, 13.75, 0.1, 0.42, h, 0)
  const y = 9.1
  g.layer = L.concrete + 1
  f.geo(g, new THREE.TorusGeometry(1.95, 0.2, 6, 32), 0, y, 0.08, PIEDRA)
  g.layer = GLASS
  f.geo(g, cil(1.9, 1.9, 0.08, 28).rotateX(Math.PI / 2), 0, y, 0.04, '#3f6080')
  g.layer = L.concrete + 1
  f.geo(g, new THREE.TorusGeometry(0.55, 0.075, 5, 16), 0, y, 0.12, PIEDRA)
  for (let i = 0; i < 8; i++) {
    const t = (i * Math.PI) / 4,
      e = t + Math.PI / 8
    f.geo(g, new THREE.BoxGeometry(1.25, 0.09, 0.1).translate(1.2, 0, 0).rotateZ(t), 0, y, 0.12, PIEDRA)
    f.geo(
      g,
      new THREE.TorusGeometry(0.4, 0.06, 4, 10, Math.PI).rotateZ(e - Math.PI / 2),
      Math.cos(e) * 1.38,
      y + Math.sin(e) * 1.38,
      0.12,
      PIEDRA,
    )
    if (i % 2) continue
    f.geo(g, new THREE.TorusGeometry(0.2, 0.05, 4, 8), Math.cos(t) * 0.26, y + Math.sin(t) * 0.26, 0.12, PIEDRA)
  }
  f.geo(g, medioPunto(3.3, 2.75, 0.16), 0, -0.4, 0, PIEDRA)
  g.layer = L.wood + 1
  f.geo(g, medioPunto(2.2, 2.75, 0.08), 0, 0, 0.13, '#a5622c')
  f.box(g, 0.05, 3.7, 0.04, 0, 1.85, 0.22, '#5a3418')
  f.box(g, 0.95, 2.1, 0.05, 0.52, 1.1, 0.22, '#7c4620')
  g.layer = L.concrete + 1
  f.box(g, 3.6, 0.3, 0.9, 0, -0.08, 0.45, PIEDRA)
  // marca de la riada de 1971, en una placa pequeña
  g.layer = 0
  f.box(g, 0.5, 0.12, 0.03, -2.4, 2.35, 0.03, '#35608a')

  // ---- torre redonda, con anillo sobre ménsulas y aguja de piedra ----
  const U = 6.1,
    V = -1.1
  g.layer = L.rubble + 1
  f.geo(g, cil(2.35, 2.5, 4.6, 24), U, -1.6, V, ROCA)
  f.geo(g, cil(1.85, 2.2, 13.6, 24), U, 7, V, MURO)
  f.geo(g, cil(2.35, 2.35, 1.9, 24), U, 15.35, V, MURO)
  f.geo(g, new THREE.ConeGeometry(0.95, 6.2, 14), U, 19.4, V, ROCA)
  g.layer = L.brick + 1
  f.geo(g, cil(1.98, 1.98, 0.22, 24), U, 12.6, V, LADRILLO)
  f.geo(g, cil(2.45, 2.45, 0.16, 24), U, 16.35, V, LADRILLO)
  for (let i = 0; i < 16; i++) {
    const t = (i * Math.PI) / 8,
      p = (q: number) => [U + Math.sin(t) * q, V + Math.cos(t) * q] as const,
      [u0, v0] = p(2.02),
      [u1, v1] = p(2.16)
    f.geo(g, new THREE.BoxGeometry(0.3, 0.55, 0.36), u0, 13.75, v0, LADRILLO, t)
    f.geo(g, new THREE.BoxGeometry(0.36, 0.45, 0.42), u1, 14.2, v1, LADRILLO, t)
  }
  // las tres ventanas suben con la escalera
  for (const [i, t] of [-0.42, 0.02, 0.46].entries()) lanceta(U + Math.sin(t) * 2.06, 4.1 + i * 0.4, V + Math.cos(t) * 2.06, 0.46, 1.2, t)
  g.layer = METAL
  f.box(g, 0.07, 1.6, 0.07, U, 23.1, V, '#23272e')
  for (const r of [0, 1, 2]) f.box(g, 0.06, 1, 0.06, U, 23.4, V, '#23272e', 0, (r * Math.PI) / 3 + Math.PI / 6)
  for (const s of [-1, 1]) f.box(g, 0.05, 1.5, 0.05, U - 1.55 + s * 0.42, 17.1, V + 0.4, '#23272e')
  f.box(g, 0.9, 0.05, 0.05, U - 1.55, 17.85, V + 0.4, '#23272e')
  f.geo(g, cil(0.12, 0.3, 0.5, 10), U - 1.55, 17.4, V + 0.4, '#3a3a34')

  const [x, z] = f.at(U, V),
    b = map.terrain(x, z)
  map.addSolid({ r: boxRing(x, z, 1.9, 1.9), bottom: b - 4, top: b + 22 })
}
