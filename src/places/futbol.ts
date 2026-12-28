/** Camp de futbol del Castellbell: 105 × 62 m según la ortofoto; gradas sobre el edificio alargado de la banda sur (posición provisional). */
import * as THREE from 'three'
import type { Game } from '../game'
import { boxRing, rnd } from '../world/map'
import { Geo } from '../world/geo'
import { L, METAL, SMOOTH, solid } from '../world/surface'
import { ANCHO, LARGO, META, Partido } from '../juegos/partido'
import { CAMPO } from './ajustes'

const S = Math.sin(CAMPO.a),
  C = Math.cos(CAMPO.a)
/** De coordenadas del campo (largo, ancho) a las del mapa. */
export const enCampo = (u: number, v: number): [number, number] => [CAMPO.x + u * C + v * S, CAMPO.z - u * S + v * C]
export const GRADA = { u: -1.4, v: 32.2, filas: 5, hondo: 1.05, alto: 0.46 }
const PIEL = ['#e3ab86', '#cf8f66', '#ad6f47', '#84502f', '#f4cdb0'],
  PELO = ['#15110f', '#33201a', '#5a3522', '#b98a4f'],
  M = new THREE.Matrix4(),
  B = new THREE.Matrix4(),
  T = new THREE.Matrix4(),
  E = new THREE.Euler()
export const EQUIPOS = [
  { nombre: 'Castellbell', corto: 'CAS', camisa: '#c22f2b', pantalon: '#1c2f6b', media: '#1c2f6b' },
  { nombre: 'Atlètic Riusec', corto: 'RIU', camisa: '#e9d24a', pantalon: '#1f2226', media: '#e9d24a' },
]
export class Estadio {
  grupo = new THREE.Group()
  private piezas: Record<string, THREE.InstancedMesh> = {}
  private balon: THREE.Mesh
  private tela: CanvasRenderingContext2D
  private tex: THREE.CanvasTexture
  private pinta_ = 0
  constructor(g: Game) {
    const G = new Geo(),
      Y = CAMPO.y,
      gr = this.grupo
    gr.position.set(CAMPO.x, Y, CAMPO.z)
    gr.rotation.y = CAMPO.a
    const caja = (l: number, w: number, h: number, d: number, u: number, y: number, v: number, c: string, rx = 0) => {
        G.layer = l
        G.box(w, h, d, u, y + h / 2, v, c, 0, 0, rx)
        G.layer = 0
      },
      choque = (u: number, v: number, hx: number, hz: number, alto: number) => {
        const [x, z] = enCampo(u, v)
        g.map.addSolid({ r: boxRing(x, z, hx, hz, CAMPO.a), bottom: Y - 3, top: Y + alto })
      }
    // césped artificial en franjas y líneas reglamentarias
    for (let i = 0; i < 14; i++)
      caja(L.grass + 1, 111 / 14 + 0.01, 0.1, 67, -55.5 + ((i + 0.5) * 111) / 14, -0.05, 0, i % 2 ? '#4f8f3f' : '#5a9c48')
    const linea = (w: number, d: number, u: number, v: number) => G.box(w, 0.012, d, u, 0.062, v, '#f2f5f2'),
      arco = (r: number, a: number, b: number, u: number, v: number) => {
        for (let k = 0, n = Math.ceil(((b - a) * r) / 0.7); k < n; k++) {
          const q = a + ((b - a) * (k + 0.5)) / n
          G.box(0.12, 0.012, ((b - a) * r) / n + 0.04, u + Math.cos(q) * r, 0.062, v + Math.sin(q) * r, '#f2f5f2', -q)
        }
      }
    for (const s of [-1, 1]) {
      linea(LARGO * 2, 0.12, 0, s * ANCHO)
      linea(0.12, ANCHO * 2, s * LARGO, 0)
      linea(0.12, 40.3, s * (LARGO - 16.5), 0)
      linea(0.12, 18.3, s * (LARGO - 5.5), 0)
      for (const t of [-1, 1]) {
        linea(16.5, 0.12, s * (LARGO - 8.25), t * 20.15)
        linea(5.5, 0.12, s * (LARGO - 2.75), t * 9.15)
      }
      linea(0.25, 0.25, s * (LARGO - 11), 0)
      const q = Math.acos(5.5 / 9.15)
      arco(9.15, s > 0 ? Math.PI - q : -q, s > 0 ? Math.PI + q : q, s * (LARGO - 11), 0)
    }
    linea(0.12, ANCHO * 2, 0, 0)
    arco(9.15, 0, Math.PI * 2, 0, 0)
    linea(0.3, 0.3, 0, 0)
    // porterías con red
    for (const s of [-1, 1]) {
      const u = s * LARGO
      for (const t of [-1, 1]) {
        G.cyl(0.06, 0.06, 2.5, u, 1.25, t * META, '#f6f7f7', 10)
        G.box(1.7, 0.04, 0.04, u + s * 0.85, 0.05, t * META, '#dfe3e4')
        G.cyl(0.02, 0.02, 2.95, u + s * 0.82, 1.23, t * META, '#dfe3e4', 6, 0, 0, s * 0.6)
        choque(u + s * 0.85, t * META, 0.9, 0.06, 2.4)
      }
      G.cyl(0.06, 0.06, META * 2 + 0.12, u, 2.48, 0, '#f6f7f7', 10, 0, Math.PI / 2, 0)
      choque(u + s * 1.7, 0, 0.06, META, 2)
      for (let v = -META; v <= META; v += 0.3) G.box(0.012, 2.95, 0.012, u + s * 0.84, 1.24, v, '#dfe6e6', 0, 0, 0, s * 0.6)
      for (let k = 1; k < 10; k++) G.box(0.012, 0.012, META * 2, u + s * 1.68 * (1 - k / 10), k * 0.245, 0, '#dfe6e6')
    }
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        G.cyl(0.02, 0.02, 1.5, s * LARGO, 0.75, t * ANCHO, '#f4c430', 6)
        G.box(0.32, 0.22, 0.01, s * LARGO + 0.16, 1.38, t * ANCHO, '#c22f2b')
      }
    // gradas: peldaños de hormigón, asientos, cubierta central y vestuarios debajo
    const { u: gu, v: gv, filas, hondo, alto } = GRADA
    for (let f = 0; f < filas; f++) {
      caja(L.concrete + 1, 54, alto * (f + 1) + 0.5, hondo, gu, -0.1 - 0.4, gv + 1.2 + hondo * (f + 0.5), f % 2 ? '#b9b4a8' : '#c2bdb1')
      for (let i = 0; i < 88; i++) {
        const u = gu - 26.4 + i * 0.6
        if (i % 22 === 21) continue
        caja(SMOOTH, 0.44, 0.1, 0.4, u, alto * (f + 1), gv + 1.35 + hondo * (f + 0.5), (Math.floor(i / 7) + f) % 4 ? '#b32a2c' : '#1c2f6b')
        caja(
          SMOOTH,
          0.44,
          0.34,
          0.05,
          u,
          alto * (f + 1) + 0.08,
          gv + 1.57 + hondo * (f + 0.5),
          (Math.floor(i / 7) + f) % 4 ? '#a02427' : '#182a60',
        )
      }
    }
    const fin = gv + 1.2 + filas * hondo
    caja(L.plaster + 1, 54, 5.3, 0.2, gu, -2, fin + 0.1, '#e6e0d2')
    caja(L.concrete + 1, 30, 0.18, 6.4, gu, 5.4, fin - 2.6, '#d9d6cc', -0.07)
    for (let i = 0; i <= 5; i++) caja(METAL, 0.16, 7.4, 0.16, gu - 14 + i * 5.6, -2, fin - 0.15, '#5b6268')
    for (let i = 0; i <= 27; i++) caja(METAL, 0.045, 1, 0.045, gu - 27 + i * 2, 0, gv + 0.9, '#dfe3e4')
    for (const y of [0.5, 0.98]) caja(METAL, 54, 0.045, 0.045, gu, y, gv + 0.9, '#dfe3e4')
    choque(gu, gv + 0.9, 27, 0.06, 1)
    choque(gu, fin + 0.1, 27, 0.15, 4)
    // banquillos, focos y valla
    for (const s of [-1, 1]) {
      caja(SMOOTH, 6, 0.1, 1.1, s * 9, 2, -33.2, '#dfe8ea')
      caja(SMOOTH, 6, 2, 0.08, s * 9, 0, -33.7, '#cfdadd')
      caja(L.wood + 1, 5.6, 0.1, 0.4, s * 9, 0.42, -33.3, '#8a5a2f')
      choque(s * 9, -33.4, 3, 0.5, 2)
    }
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        G.layer = METAL
        G.cyl(0.16, 0.1, 15, s * 44, 7.4, t * 33.2, '#aeb4b8', 10)
        G.layer = 0
        G.box(2.2, 1.1, 0.2, s * 44, 14.8, t * 33, '#f3f5ee', 0, 0, t * 0.5)
        choque(s * 44, t * 33.2, 0.2, 0.2, 15)
      }
    for (const s of [-1, 1]) for (let i = 0; i <= 33; i++) G.box(0.05, 1.1, 0.05, s * 55.3, 0.5, -33 + i * 2, '#e8ebea')
    for (const s of [-1, 1]) for (const y of [0.5, 1]) G.box(0.04, 0.04, 66, s * 55.3, y, 0, '#e8ebea')
    for (const s of [-1, 1]) choque(s * 55.3, 0, 0.06, 33, 1)
    // pantalla gigante frente a la grada
    G.layer = METAL
    for (const s of [-1, 1]) G.box(0.35, 8.6, 0.35, s * 5.4, 4.2, -35.4, '#33383d')
    G.box(13.2, 7.7, 0.35, 0, 7.6, -35.4, '#1b1e22')
    G.layer = 0
    choque(0, -35.4, 6, 0.3, 9)
    const m = new THREE.Mesh(G.build(), solid)
    m.castShadow = m.receiveShadow = true
    gr.add(m)
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 288
    this.tela = c.getContext('2d')!
    this.tex = new THREE.CanvasTexture(c)
    this.tex.colorSpace = THREE.SRGBColorSpace
    const pan = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 7.1), new THREE.MeshBasicMaterial({ map: this.tex }))
    pan.position.set(0, 7.6, -35.2)
    gr.add(pan)
    // jugadores: una malla por parte del cuerpo, las 22 copias a la vez
    const P: [string, THREE.BufferGeometry][] = [
      ['torso', new THREE.CapsuleGeometry(0.19, 0.34, 4, 10).scale(1.12, 1, 0.72)],
      ['pelvis', new THREE.CylinderGeometry(0.2, 0.23, 0.3, 10).scale(1, 1, 0.8)],
      ['cabeza', new THREE.SphereGeometry(0.115, 12, 9).scale(0.9, 1.15, 1)],
      ['pelo', new THREE.SphereGeometry(0.124, 12, 6, 0, Math.PI * 2, 0, 1.5).scale(0.93, 1.15, 1.04)],
      ['muslo', new THREE.CapsuleGeometry(0.075, 0.32, 3, 8).translate(0, -0.2, 0)],
      ['pierna', new THREE.CapsuleGeometry(0.055, 0.32, 3, 8).translate(0, -0.2, 0)],
      ['bota', new THREE.BoxGeometry(0.1, 0.08, 0.26).translate(0, -0.42, 0.06)],
      ['manga', new THREE.CapsuleGeometry(0.055, 0.2, 3, 7).translate(0, -0.13, 0)],
      ['brazo', new THREE.CapsuleGeometry(0.04, 0.24, 3, 7).translate(0, -0.14, 0)],
    ]
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.8 }),
      col = new THREE.Color(),
      doble = new Set(['muslo', 'pierna', 'bota', 'manga', 'brazo'])
    for (const [k, q] of P) {
      const n = doble.has(k) ? 44 : 22,
        i = (this.piezas[k] = new THREE.InstancedMesh(q, mat, n))
      i.castShadow = true
      i.frustumCulled = false
      for (let j = 0; j < n; j++) {
        const a = doble.has(k) ? j >> 1 : j,
          eq = EQUIPOS[a < 11 ? 0 : 1],
          por = a % 11 === 0
        i.setColorAt(
          j,
          col.set(
            k === 'torso' || k === 'manga'
              ? por
                ? a
                  ? '#3c9a57'
                  : '#e07a2a'
                : eq.camisa
              : k === 'pelvis'
                ? eq.pantalon
                : k === 'pierna'
                  ? eq.media
                  : k === 'bota'
                    ? '#1b1c1e'
                    : k === 'pelo'
                      ? PELO[Math.floor(rnd(a * 3.7) * 4)]
                      : PIEL[Math.floor(rnd(a * 5.1 + 2) * 5)],
          ),
        )
      }
      gr.add(i)
    }
    this.balon = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.13, 2),
      new THREE.MeshStandardMaterial({ color: '#fbfbf6', roughness: 0.5 }),
    )
    this.balon.castShadow = true
    gr.add(this.balon)
    g.scene.add(gr)
  }
  private pon(k: string, i: number, m: THREE.Matrix4) {
    this.piezas[k].setMatrixAt(i, m)
  }
  /** Coloca a los jugadores y repinta la pantalla gigante. */
  dibuja(p: Partido, dt: number, t: number) {
    p.jug.forEach((j, i) => {
      const v = Math.hypot(j.vu, j.vv),
        corre = Math.min(1, v / 5),
        s = Math.sin(j.fase),
        a = s * corre,
        yaw = v > 0.4 ? Math.atan2(j.vu, j.vv) : Math.atan2(p.b.u - j.u, p.b.v - j.v),
        alza = Math.abs(Math.cos(j.fase)) * corre * 0.05,
        R = (x: number, y: number, z: number, rx: number, rz = 0) => T.makeRotationFromEuler(E.set(rx, 0, rz)).setPosition(x, y, z)
      B.makeRotationY(yaw).setPosition(j.u, 0.06 + alza, j.v)
      B.multiply(M.makeRotationX(corre * 0.14))
      const f = 1 + Math.sin(t * 2 + i) * 0.004
      this.pon('torso', i, M.multiplyMatrices(B, R(0, 1.24 * f, 0, 0)))
      this.pon('pelvis', i, M.multiplyMatrices(B, R(0, 0.9, 0, 0)))
      this.pon('cabeza', i, M.multiplyMatrices(B, R(0, 1.68, 0.02, 0)))
      this.pon('pelo', i, M.multiplyMatrices(B, R(0, 1.695, 0.008, -0.15)))
      for (const [q, l] of [
        [0, 1],
        [1, -1],
      ] as const) {
        const mu = -a * l * 0.85 - corre * 0.12,
          ro = Math.max(0, Math.cos(j.fase) * l) * corre * 1.25 + 0.06,
          k = i * 2 + q,
          muslo = new THREE.Matrix4().multiplyMatrices(B, R(l * 0.1, 0.86, 0, mu))
        this.pon('muslo', k, muslo)
        const pi = muslo.multiply(R(0, -0.42, 0, ro))
        this.pon('pierna', k, pi)
        this.pon('bota', k, pi)
        const ho = new THREE.Matrix4().multiplyMatrices(B, R(l * 0.235, 1.43, 0, a * l * 0.8, l * 0.16))
        this.pon('manga', k, ho)
        this.pon('brazo', k, ho.multiply(R(0, -0.27, 0, -0.35 - corre * 0.9)))
      }
    })
    for (const m of Object.values(this.piezas)) m.instanceMatrix.needsUpdate = true
    this.balon.position.set(p.b.u, p.b.h + 0.07, p.b.v)
    this.balon.rotation.x += p.b.vv * dt * 6
    this.balon.rotation.z -= p.b.vu * dt * 6
    if ((this.pinta_ -= dt) > 0) return
    this.pinta_ = 0.1
    retransmite(this.tela, p)
    this.tex.needsUpdate = true
  }
}
/** Retransmisión esquemática: la misma en la pantalla gigante y en el panel de la grada. */
export function retransmite(c: CanvasRenderingContext2D, p: Partido) {
  const W = 512,
    H = 288,
    x = (u: number) => W / 2 + u * 4.55,
    y = (v: number) => 164 + v * 3.75
  c.fillStyle = '#10204a'
  c.fillRect(0, 0, W, H)
  for (let i = 0; i < 12; i++) {
    c.fillStyle = i % 2 ? '#3f8f47' : '#48994f'
    c.fillRect(x(-LARGO) + i * 39.8, y(-ANCHO), 40, ANCHO * 7.5)
  }
  c.strokeStyle = '#f4f8f4'
  c.lineWidth = 2
  c.strokeRect(x(-LARGO), y(-ANCHO), LARGO * 9.1, ANCHO * 7.5)
  c.beginPath()
  c.moveTo(x(0), y(-ANCHO))
  c.lineTo(x(0), y(ANCHO))
  c.moveTo(x(0) + 40, y(0))
  c.arc(x(0), y(0), 40, 0, 7)
  c.stroke()
  for (const s of [-1, 1]) c.strokeRect(s < 0 ? x(-LARGO) : x(LARGO - 16.5), y(-20), 75, 150)
  for (const j of p.jug) {
    c.fillStyle = j.portero ? (j.e ? '#3c9a57' : '#e07a2a') : EQUIPOS[j.e].camisa
    c.strokeStyle = '#10204a'
    c.lineWidth = 1.5
    c.beginPath()
    c.arc(x(j.u), y(j.v), 6, 0, 7)
    c.fill()
    c.stroke()
  }
  c.fillStyle = '#fff'
  c.beginPath()
  c.arc(x(p.b.u), y(p.b.v), 4, 0, 7)
  c.fill()
  c.fillStyle = '#fff'
  c.font = '700 27px "Barlow Semi Condensed",sans-serif'
  c.textAlign = 'right'
  c.fillText(EQUIPOS[0].nombre, 206, 33)
  c.textAlign = 'left'
  c.fillText(EQUIPOS[1].nombre, 316, 33)
  c.textAlign = 'center'
  c.fillStyle = '#f4b730'
  c.font = '700 31px "Barlow Semi Condensed",sans-serif'
  c.fillText(`${p.goles[0]}  ${p.goles[1]}`, 256, 34)
  c.fillStyle = '#c6d4ee'
  c.font = '600 20px "Barlow Semi Condensed",sans-serif'
  c.fillText(p.fin ? 'Final' : `${p.minuto}'`, 22, 32)
}
