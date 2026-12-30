/** Plaza de la iglesia de la Bauma: pavimento rojizo, jardín con reja, bancos, marquesina y muro sobre la ribera. Reparto según la ortofoto del ICGC; aspecto, según las fotos del autor. */
import * as THREE from 'three'
import { rnd } from '../../world/map'
import { mat } from '../../world/geo'
import { GLASS, L, METAL, SMOOTH } from '../../world/surface'
import { BAUMA } from '../ajustes'
import { mesa, silla } from '../fachada'
import { utiles } from '../suelo'
import type { Obra } from './comun'

const ROJO = ['#c79488', '#c18c80', '#cb9a8c'],
  CLARO = '#d8d0c0',
  VERDE = '#2f6b4a'

export function baumaPlaza(o: Obra) {
  const { map, g } = o,
    p = map.place('bauma'),
    { M, choque, papelera, farola, contenedor, arbusto } = utiles(map, () => o.g, o.t, o.paint),
    ry = Math.atan2(p.nx, p.nz),
    /** u crece hacia el río; v, desde la portada hacia la plaza. */
    P = (u: number, v: number): [number, number] => [p.x + p.nz * u + p.nx * v, p.z - p.nx * u + p.nz * v]
  const pieza = (u0: number, u1: number, v0: number, v1: number, y: number, c: string, capa: number) => {
    const [x, z] = P((u0 + u1) / 2, (v0 + v1) / 2)
    g.layer = capa
    g.add(new THREE.PlaneGeometry(u1 - u0, v1 - v0).rotateX(-Math.PI / 2), c, mat(x, y, z, 0, ry))
    g.layer = 0
  }
  /** Marco girado `a` respecto a la portada. */
  const en = (u: number, v: number, a = 0) => {
    const [x, z] = P(u, v)
    return M(x, z, Math.sin(ry + a), Math.cos(ry + a))
  }

  // ---- pavimento: cuadros rojizos y cintas claras, sin piezas superpuestas ----
  const Q = 0.05,
    CINTA = 0.34
  const suelo = (us: number[], vs: number[]) => {
    const y = BAUMA.y + Q
    for (let i = 0; i + 1 < us.length; i++)
      for (let j = 0; j + 1 < vs.length; j++) {
        pieza(us[i] + CINTA, us[i + 1], vs[j] + CINTA, vs[j + 1], y, ROJO[(i * 2 + j) % 3], L.paver + 1)
        pieza(us[i], us[i] + CINTA, vs[j], vs[j + 1], y, CLARO, L.granite + 1)
        pieza(us[i] + CINTA, us[i + 1], vs[j], vs[j] + CINTA, y, CLARO, L.granite + 1)
      }
  }
  suelo([-12.3, -9.6, -5.1, -0.6, 3.9, 6.4], [0, 4.3, 8.6, 12.9])
  suelo([-12.3, -9.9, -7.2], [-17.2, -12.9, -8.6, -4.3, 0])

  // ---- muro de contención y baranda sobre la ribera ----
  const baranda = (a: [number, number], b: [number, number], muro: number, h = 1) => {
    const [ax, az] = P(...a),
      [bx, bz] = P(...b),
      l = Math.hypot(bx - ax, bz - az),
      f = M((ax + bx) / 2, (az + bz) / 2, bz - az, -(bx - ax)),
      n = Math.max(1, Math.round(l / 1.6)),
      y = BAUMA.y - f.y
    if (muro) {
      f.box(l + 0.3, muro, 0.4, 0, y - muro, 0, '#a89476', L.rubble + 1)
      f.box(l + 0.4, 0.14, 0.55, 0, y, 0, '#c2b9a6', L.granite + 1)
    } else f.box(l + 0.12, 0.2, 0.14, 0, y - 0.06, 0, '#b9b2a2', L.granite + 1)
    for (const q of [0.3, 0.62, h]) f.box(l, 0.035, 0.035, 0, y + q, 0, VERDE, METAL)
    for (let i = 0; i <= n; i++) f.box(0.045, h, 0.045, -l / 2 + (l * i) / n, y + 0.03, 0, VERDE, METAL)
    choque(f.x, f.z, l / 2, 0.12, f.ry, h + 0.2)
  }
  const R = BAUMA.rio
  baranda([R, 0.8], [R, 13], 6)
  baranda([R, 13], [6.9, 13.3], 5)

  // ---- jardines con reja baja ----
  const hierba = (u0: number, u1: number, v0: number, v1: number, i: number) => {
    pieza(u0, u1, v0, v1, BAUMA.y + 0.09, '#6f7d45', L.grass + 1)
    for (let k = 0; k < (u1 - u0) * (v1 - v0) * 1.6; k++) {
      const [x, z] = P(u0 + 0.2 + rnd(i + k * 3.1) * (u1 - u0 - 0.4), v0 + 0.2 + rnd(i + k * 5.7) * (v1 - v0 - 0.4)),
        f = M(x, z, 0, 1)
      f.add(new THREE.ConeGeometry(0.06, 0.2 + rnd(k) * 0.18, 4), 0, 0.16, 0, ['#7f8f4e', '#93a05c', '#5f7a3c'][k % 3])
    }
  }
  const [A0, A1, B0, B1] = [-9.3, -5.4, 5.6, 12.6]
  hierba(A0, A1, B0, B1, 3)
  baranda([A0, B0], [A1, B0], 0, 0.75)
  baranda([A1, B0], [A1, B1], 0, 0.75)
  baranda([A1, B1], [A0, B1], 0, 0.75)
  baranda([A0, B1], [A0, B0], 0, 0.75)
  {
    const [x, z] = P((A0 + A1) / 2, (B0 + B1) / 2)
    choque(x, z, (A1 - A0) / 2, (B1 - B0) / 2, ry, 0.9)
  }
  hierba(6.4, R - 0.2, 1.8, 12.9, 40)
  // adelfas y seto
  for (const [i, [u, v, r]] of (
    [
      [-6.3, 9.4, 0.75],
      [-6.5, 11, 0.85],
      [-7.9, 11.6, 0.95],
      [-8.6, 10.2, 0.8],
      [-6.2, 7.6, 0.5],
      [7.6, 3.6, 0.6],
      [8, 6, 0.75],
      [7.5, 8.8, 0.7],
      [8.2, 11.2, 0.9],
    ] as const
  ).entries()) {
    const [x, z] = P(u, v)
    arbusto(x, z, r, i, ['#4f6b36', '#5f7d40', '#45602f'])
    if (u < 0)
      for (let k = 0; k < 7; k++)
        M(x, z, 0, 1).add(
          new THREE.IcosahedronGeometry(0.055, 0),
          (rnd(i * 7 + k) - 0.5) * r * 1.9,
          r * (0.7 + rnd(k * 3 + i) * 0.65),
          (rnd(i * 3 + k * 5) - 0.5) * r * 1.9,
          k % 2 ? '#e7b7c0' : '#f2e6e4',
        )
  }
  // plátano viejo, podado a tocones, con los brotes del verano
  {
    const f = en(-7.5, 7.4),
      C = '#9a8468'
    f.cyl(0.3, 0.46, 2.6, 0, 0, 0, C, L.wood + 1, 10)
    f.add(new THREE.IcosahedronGeometry(0.5, 1), 0, 2.7, 0, C, L.wood + 1)
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        l = 1.5 + rnd(i * 3) * 0.7,
        q = 0.5 + rnd(i * 5) * 0.55,
        [dx, dy, dz] = [Math.cos(a) * Math.sin(q), Math.cos(q), Math.sin(a) * Math.sin(q)],
        m = new THREE.CylinderGeometry(0.08, 0.17, l, 6)
          .translate(0, l / 2, 0)
          .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz)))
      f.add(m, 0, 2.7, 0, C, L.wood + 1)
      f.add(new THREE.IcosahedronGeometry(0.19, 0), dx * l, 2.7 + dy * l, dz * l, '#8a7458', L.wood + 1)
      for (let k = 0; k < 2; k++)
        f.add(
          new THREE.IcosahedronGeometry(0.42 + rnd(i + k * 9) * 0.22, 1),
          dx * (l + 0.2) + (rnd(i + k) - 0.5) * 0.5,
          2.9 + dy * (l + 0.15) + k * 0.25,
          dz * (l + 0.2) + (rnd(i * 2 + k) - 0.5) * 0.5,
          ['#5d7a3a', '#6d8a45', '#4f6b33'][(i + k) % 3],
          L.forest + 1,
        )
    }
  }

  // ---- bancos: al pie de los contrafuertes y junto al jardín ----
  const banco = (u: number, v: number, a: number) => {
    const f = en(u, v, a),
      w = '#5d4030'
    for (let i = 0; i < 4; i++) f.box(1.75, 0.04, 0.09, 0, 0.45, -0.18 + i * 0.115, w, L.wood + 1)
    for (let i = 0; i < 3; i++) f.box(1.75, 0.09, 0.035, 0, 0.58 + i * 0.13, -0.24 - i * 0.025, w, L.wood + 1)
    for (const s of [-1, 1]) {
      f.box(0.05, 0.45, 0.42, s * 0.72, 0.03, 0, '#23272e', METAL)
      f.box(0.05, 0.5, 0.05, s * 0.72, 0.44, -0.27, '#23272e', METAL)
    }
    choque(f.x, f.z, 0.9, 0.25, f.ry, 0.8)
    for (const s of [-0.42, 0.42]) {
      const [x, z] = f.at(s, 0.05)
      o.seats.push({ place: 'bauma', x, y: f.y + 0.02, z, yaw: f.ry })
    }
  }
  for (const v of [-3.8, -9.9]) banco(-8.75, v, -Math.PI / 2)
  banco(-4.5, 8.4, Math.PI / 2)
  banco(-4.5, 11.2, Math.PI / 2)
  papelera(...P(-8.9, 1))
  papelera(...P(-4.4, 6))
  farola(...P(-11.7, -7), ry + Math.PI / 2)
  farola(...P(6, 12.2), ry + Math.PI)
  contenedor(...P(-11.4, -9.6), ...hacia(-1, 0), '#3f7d4d')
  contenedor(...P(-11.4, -11.4), ...hacia(-1, 0), '#d9b62f')
  function hacia(u: number, v: number): [number, number] {
    return [p.nz * u + p.nx * v, -p.nx * u + p.nz * v]
  }
  // dos árboles redondos de hoja perenne en sus alcorques
  const fijos = (map.orto.fijos ??= new Set<number>())
  for (const [u, v, k] of [
    [-10.9, -4.6, 25],
    [-10.9, -13, 23],
  ]) {
    const [x, z] = P(u, v)
    fijos.add(x)
    map.orto.trees.push(x, z, k)
    M(x, z, 0, 1).add(new THREE.TorusGeometry(0.62, 0.05, 5, 18).rotateX(Math.PI / 2), 0, 0.07, 0, '#8d8778', L.concrete + 1)
    choque(x, z, 0.2, 0.2, 0, 3)
  }

  // ---- marquesina interurbana, sin rótulo: el autobús del juego para en la acera de enfrente ----
  {
    const f = en(-10.9, -16.2, -Math.PI / 2),
      c = '#4a5157'
    for (const s of [-1, 1]) for (const q of [-0.6, 0.5]) f.box(0.07, 2.35, 0.07, s * 1.55, 0.03, q, c, METAL)
    f.box(3.4, 0.09, 1.5, 0, 2.38, 0, '#5d666c', METAL)
    f.box(3.1, 1.7, 0.03, 0, 0.4, -0.6, '#9fb8bf', GLASS)
    f.box(0.03, 1.7, 1, -1.55, 0.4, -0.05, '#9fb8bf', GLASS)
    f.box(0.12, 1.85, 1.02, 1.55, 0.3, -0.05, '#dfe2e0', SMOOTH)
    f.box(2.3, 0.05, 0.36, -0.2, 0.46, -0.36, '#8b6a49', L.wood + 1)
    for (const s of [-1.1, 0.7]) f.box(0.05, 0.46, 0.3, s, 0.03, -0.36, c, METAL)
    const [x, z] = f.at(0, -0.6)
    choque(x, z, 1.6, 0.06, f.ry, 2.3)
    for (const s of [-1.55, 1.55]) choque(...f.at(s, -0.05), s > 0 ? 0.08 : 0.05, 0.5, f.ry, 2.3)
    for (const s of [-0.9, 0.3]) {
      const [a, b] = f.at(s, -0.3)
      o.seats.push({ place: 'bauma', x: a, y: f.y + 0.02, z: b, yaw: f.ry })
    }
  }

  // ---- mesas con sombrilla, entre el jardín y la casa vecina ----
  for (const [i, u] of [-10.4, -7.6].entries()) {
    const f = en(u, 14.6)
    mesa(f, 0, 0, 0, '#4a4f55')
    f.cyl(0.03, 0.03, 2.5, 0, 0, 0, '#d9d9d5', METAL, 8)
    f.add(new THREE.ConeGeometry(1.45, 0.5, 8, 1, true), 0, 2.55, 0, '#f3f0e8', L.canvas + 1)
    for (const s of [-1, 1]) {
      silla(f, s * 0.75, 0, 0, (-s * Math.PI) / 2, i ? 'negra' : 'blanca')
      const [x, z] = f.at(s * 0.75, 0)
      o.seats.push({ place: 'bauma', x, y: f.y + 0.02, z, yaw: f.ry - (s * Math.PI) / 2 })
    }
    choque(f.x, f.z, 0.4, 0.4, f.ry, 0.8)
  }
}
