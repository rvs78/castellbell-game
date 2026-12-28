/** Gente en la piscina municipal: toma el sol, charla y se baña. En horario de apertura y con bañador corriente. */
import * as THREE from 'three'
import type { Game } from '../game'
import type { Modulo } from '../systems/registro'
import { poolOpen } from '../systems/state'
import { rnd } from '../world/map'
import { flat } from '../world/geo'

type V3 = [number, number, number]
type Quien = 'mujer' | 'hombre' | 'nina' | 'nino'
interface Aspecto { q: Quien; piel: string; pelo: string; ropa: string; largo: boolean }
const PIEL = ['#e6b08c', '#d49a72', '#b87b52', '#8b5936', '#f0c6a8'], PELO = ['#1b1411', '#3a241b', '#6b4329', '#b88a4c', '#8d8880'], ROPA = ['#1f5f8b', '#c23a45', '#234f3c', '#e3a12f', '#5a3b7d', '#1d2230', '#2f8f8a']
export const reparto = (i: number): Aspecto => { const q = (['mujer', 'hombre', 'nina', 'mujer', 'hombre', 'nino'] as Quien[])[i % 6]; return { q, piel: PIEL[Math.floor(rnd(i * 3.1 + 1) * 5)], pelo: PELO[Math.floor(rnd(i * 5.7 + 2) * (q[0] === 'n' ? 4 : 5))], ropa: ROPA[Math.floor(rnd(i * 7.3 + 3) * 7)], largo: q === 'mujer' ? rnd(i + 9) > .35 : q === 'nina' } }
/** Une piezas de color en una sola malla con normales suaves. */
class Cuerpo {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private i: number[] = []; private m = new THREE.Matrix4()
  constructor(public M = new THREE.Matrix4()) {}
  pon(g: THREE.BufferGeometry, col: string | ((y: number) => string), m = new THREE.Matrix4()) { this.m.multiplyMatrices(this.M, m); const o = this.p.length / 3, K = new THREE.Color(), P = g.attributes.position; const y0 = Array.from({ length: P.count }, (_, k) => P.getY(k)); g.applyMatrix4(this.m); for (let k = 0; k < P.count; k++) { this.p.push(P.getX(k), P.getY(k), P.getZ(k)); const N = g.attributes.normal; this.n.push(N.getX(k), N.getY(k), N.getZ(k)); K.set(typeof col === 'string' ? col : col(y0[k])); this.c.push(K.r, K.g, K.b) } for (const k of g.index!.array) this.i.push(o + k); g.dispose() }
  /** Miembro que se afina de `a` a `b`. */
  hueso(a: V3, b: V3, r0: number, r1: number, col: string | ((y: number) => string)) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B), q: THREE.Vector2[] = []; for (let k = 0; k <= 4; k++) { const t = k / 4 * Math.PI / 2; q.push(new THREE.Vector2(Math.sin(t) * r0, -Math.cos(t) * r0)) } q.push(new THREE.Vector2((r0 * 1.06 + r1) / 2 + .003, l * .4)); for (let k = 0; k <= 4; k++) { const t = k / 4 * Math.PI / 2; q.push(new THREE.Vector2(Math.max(.0001, Math.cos(t) * r1), l + Math.sin(t) * r1)) } this.pon(new THREE.LatheGeometry(q, 9), typeof col === 'string' ? col : y => col(y / l), new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()), new THREE.Vector3(1, 1, 1))) }
  bola(r: V3, p: V3, col: string, seg = 12) { this.pon(new THREE.SphereGeometry(1, seg, Math.round(seg * .75)), col, new THREE.Matrix4().makeScale(...r).setPosition(...p)) }
  malla() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g }
}
type Postura = 'tumbado' | 'bocabajo' | 'sentado' | 'pie' | 'nada' | 'juega'
/** Persona en coordenadas propias: pies en el origen (o espalda, si está tumbada), mirando a +z. */
export function persona(C: Cuerpo, w: Aspecto, pose: Postura, s: number) {
  const nino = w.q[0] === 'n', H = nino ? .72 : w.q === 'mujer' ? .96 : 1.02, f = w.q === 'mujer', M0 = C.M.clone(), M = M0.clone().multiply(new THREE.Matrix4().makeScale(H, H, H)), an = nino ? .84 : 1; C.M = M
  // torso vertical en +y; después se gira entero según la postura
  const giro = new THREE.Matrix4(), cad = pose === 'sentado' ? .13 : pose === 'tumbado' || pose === 'bocabajo' || pose === 'nada' ? 0 : .92
  if (pose === 'tumbado') giro.makeRotationX(-Math.PI / 2).setPosition(0, .12, 0); else if (pose === 'bocabajo' || pose === 'nada') giro.makeRotationX(Math.PI / 2).setPosition(0, .12, 0); else giro.makeRotationX(pose === 'sentado' ? -.22 : 0).setPosition(0, cad, 0)
  C.M = M.clone().multiply(giro); const traje = w.ropa, entero = w.q === 'mujer' || w.q === 'nina', T = (y: number) => entero ? y < .5 - (pose === 'bocabajo' ? .12 : 0) && y > -.06 ? traje : w.piel : y < .1 ? traje : w.piel, perfil: [number, number][] = [[-.1, .02], [-.09, .11], [0, .168], [.06, .165], [.17, f ? .122 : .142], [.24, f ? .122 : .148], [.36, f ? .148 : .172], [.44, .165], [.5, .135], [.535, .06], [.6, .048]]
  C.pon(new THREE.LatheGeometry(perfil.map(([y, r]) => new THREE.Vector2(r * an, y)), 16), T, new THREE.Matrix4().makeScale(1.06, 1, .66)); if (entero && pose !== 'bocabajo') for (const e of [-1, 1]) C.hueso([e * .085 * an, .47, .085], [e * .1 * an, .535, 0], .017, .017, traje)
  const cab = pose === 'nada' ? .1 : 0; C.bola([.082, .112, .1], [0, .71, .02 + cab * .5], w.piel, 14); C.bola([.018, .022, .02], [0, .7, .122 + cab * .5], w.piel, 6); C.bola([.09, .112, .105], [0, .735, -.006 + cab * .5], w.pelo, 14); if (w.largo) { C.bola([.078, .14, .055], [0, .62, -.075], w.pelo); if (nino) C.bola([.04, .13, .04], [0, .58, -.12], w.pelo, 8) }
  const brazo = (e: number, codo: V3, mano: V3) => { C.hueso([e * .19 * an, .48, 0], codo, .048, .036, w.piel); C.hueso(codo, mano, .036, .024, w.piel); C.bola([.03, .045, .018], mano, w.piel, 8) }
  if (pose === 'tumbado') { if (s > .5) for (const e of [-1, 1]) brazo(e, [e * .42, .66, -.02], [e * .1, .78, -.07]); else for (const e of [-1, 1]) brazo(e, [e * .27, .22, -.02], [e * .3, -.04, -.03]) } else if (pose === 'bocabajo') for (const e of [-1, 1]) brazo(e, [e * .4, .62, .05], [e * .12, .8, .06]); else if (pose === 'sentado') for (const e of [-1, 1]) brazo(e, s > .5 ? [e * .28, .25, -.16] : [e * .25, .24, .14], s > .5 ? [e * .3, .0, -.27] : [e * .14, .16, .36]); else if (pose === 'pie') { brazo(-1, [-.26, .22, -.02], [-.27, -.03, .06]); brazo(1, s > .5 ? [.36, .28, -.05] : [.26, .22, .04], s > .5 ? [.2, .08, .06] : [.1, .36, .2]) } else if (pose === 'juega') for (const e of [-1, 1]) brazo(e, [e * .4, .6, .06], [e * .44, .86, .1])
  const pierna = (e: number, rod: V3, tob: V3, pie: V3) => { const M2 = C.M, corto = (t: number) => entero || t > .62 ? w.piel : traje; C.hueso([e * .085 * an, -.03, 0], rod, entero ? .083 : .09, .055, corto); C.hueso(rod, tob, .056, .034, w.piel); C.hueso(tob, pie, .033, .024, w.piel); C.M = M2 }
  if (pose === 'tumbado' || pose === 'bocabajo') { const d = pose === 'tumbado' ? 1 : -1; for (const e of [-1, 1]) if (pose === 'tumbado' && s > .3 && e > 0) pierna(e, [.1, -.36, .3], [.11, -.62, -.04], [.11, -.76, -.04]); else pierna(e, [e * .1, -.46, .01], [e * .13, -.88, -.03], [e * .16, -.93, .12 * d]) } else if (pose === 'pie' || pose === 'juega') for (const e of [-1, 1]) pierna(e, [e * .1, -.45, e > 0 ? .05 : 0], [e * .11, -.87, e > 0 ? .02 : -.02], [e * .13, -.89, .13]); else if (pose === 'sentado') { C.M = M.clone().multiply(new THREE.Matrix4().makeTranslation(0, cad, 0)); for (const e of [-1, 1]) if (s > .5) pierna(e, [e * .13, -.02, .44], [e * .14, -.08, .86], [e * .17, .04, .92]); else pierna(e, [e * .24, .12, .36], [e * -.02, -.07, .42], [e * -.12, -.08, .44]) } else for (const e of [-1, 1]) pierna(e, [e * .09, -.46, e * .05], [e * .1, -.88, e * -.04], [e * .1, -1, -.02])
  C.M = M0; return H
}
interface Nadador { g: THREE.Group; b: THREE.Object3D[]; tipo: 'largo' | 'juego'; u: number; v: number; a: number; s: number; v0: number; v1: number }
let grupo: THREE.Group | null = null, agua: Nadador[] = []
const CHARLA = ['El agua está buenísima una vez dentro.', 'He dejado la toalla a las once para tener sombra.', 'Hoy no me muevo hasta que cierren.', '¿Te has puesto crema? Aquí el sol pica.', 'Los niños no salen del agua ni para merendar.']
let sitios: { x: number; z: number }[] = []
function monta(g: Game) {
  const R = g.ext.poolBox, [G, K] = g.ext.vasos, co = Math.cos(R.a), si = Math.sin(R.a), at = (u: number, v: number): [number, number] => [R.x + u * co + v * si, R.z - u * si + v * co], base = (u: number, y: number, v: number, a: number) => { const [x, z] = at(u, v); return new THREE.Matrix4().makeRotationY(R.a + a).setPosition(x, R.y + y, z) }, C = new Cuerpo(); grupo = new THREE.Group(); grupo.userData.banistas = true; let n = 0
  const pon = (p: Postura, u: number, y: number, v: number, a: number, toalla = '') => { const i = n++; if (toalla) { C.M = base(u, 0, v, a); C.pon(new THREE.BoxGeometry(.8, .02, 1.75), toalla, new THREE.Matrix4().makeTranslation(0, y - .005, p === 'sentado' ? .35 : .1)) } C.M = base(u, y, v, a); persona(C, reparto(i), p, rnd(i * 2.3 + 4)); const [x, z] = at(u, v); sitios.push({ x, z }) }
  // tumbonas que hay junto a las sombrillas: cabecera hacia -v
  for (const [u, v] of [[-19.55, 1 - 3.9 - 1.6], [-18.55, 1], [-17.55, 8], [-19.05, 15]]) pon('tumbado', u, .37, v + .15, Math.PI)
  const T = ['#d5562f', '#2f7f9f', '#e6bf4a', '#f0ede4', '#5f8f57', '#a83e62']; for (const [k, [p, u, v, a]] of ([['bocabajo', -16.2, -8, .6], ['sentado', -14.8, -7.4, 1.4], ['tumbado', -15.6, 4.6, -1.2], ['sentado', -14.6, 3.4, 1.9], ['bocabajo', -9.5, 22.8, 2.2], ['tumbado', -7.6, 23, 2.4], ['sentado', -5.8, 23.6, 2.9], ['tumbado', 13.2, 17.6, 1], ['sentado', 14.9, 17.2, -1.4], ['bocabajo', 11, 20.6, -.4]] as [Postura, number, number, number][]).entries()) pon(p, u, .05, v, a, T[k % 6])
  for (const [u, v, a] of [[G.u0 - 1.7, 6, 1.7], [G.u0 - 1.2, 7, 2.9], [G.u1 + 1.5, G.v1 + 1.8, -2.2], [G.u1 + .6, G.v1 + 2.6, 1]]) pon('pie', u, .04, v, a); for (const [v, a] of [[-3, Math.PI / 2], [4.6, Math.PI / 2]]) pon('sentado', G.u0 - .55, .08, v, a)
  const m = new THREE.Mesh(C.malla(), flat); m.castShadow = m.receiveShadow = true; grupo.add(m)
  // en el agua: dos personas nadan largos y el resto juega de pie
  const w = (G.u1 - G.u0), nada = (tipo: Nadador['tipo'], u: number, v: number, v0: number, v1: number) => { const i = n++, asp = reparto(i + 1), q = new THREE.Group(), D = new Cuerpo(); persona(D, asp, tipo === 'largo' ? 'nada' : 'juega', .4); const z = new THREE.Mesh(D.malla(), flat); q.add(z); const b: THREE.Object3D[] = []; if (tipo === 'largo') for (const e of [-1, 1]) { const E = new Cuerpo(); E.hueso([0, 0, 0], [0, 0, .28], .046, .036, asp.piel); E.hueso([0, 0, .28], [0, 0, .54], .036, .024, asp.piel); E.bola([.03, .018, .05], [0, 0, .57], asp.piel, 8); const o = new THREE.Mesh(E.malla(), flat); o.position.set(e * .19, .12, .47); q.add(o); b.push(o) } grupo!.add(q); agua.push({ g: q, b, tipo, u, v, a: i, s: 1, v0, v1 }) }
  nada('largo', G.u0 + w * .22, G.v0 + 3, G.v0 + 1.6, G.v1 - 1.6); nada('largo', G.u0 + w * .4, G.v1 - 5, G.v0 + 1.6, G.v1 - 1.6); for (const [a, b] of [[.62, .3], [.74, .37], [.66, .46], [.82, .72], [.7, .8]]) nada('juego', G.u0 + w * a, G.v0 + (G.v1 - G.v0) * b, 0, 0); if (K) for (const [a, b] of [[.35, .4], [.65, .6]]) nada('juego', K.u0 + (K.u1 - K.u0) * a, K.v0 + (K.v1 - K.v0) * b, 1, 0)
  g.scene.add(grupo)
}
export const banistas: Modulo = {
  calle(g, pon) { if (!grupo?.visible) return; for (const s of sitios) { const d = Math.hypot(s.x - g.x, s.z - g.z); if (d < 1.7) { pon('Hablar', 4 - d, () => g.ui.toast(CHARLA[Math.floor(Math.random() * CHARLA.length)], '', 3600)); return } } },
  update(g, dt) {
    if (g.room || !g.ext.vasos.length) return; const R = g.ext.poolBox, l = Math.hypot(R.x - g.x, R.z - g.z), ve = l < 170 && poolOpen(g.state.d.hour); if (!grupo) { if (!ve) return; monta(g) } grupo!.visible = ve; if (!ve || l > 110) return
    const co = Math.cos(R.a), si = Math.sin(R.a); for (const n of agua) { if (n.tipo === 'largo') { n.v += n.s * .95 * dt; if (n.v > n.v1) n.s = -1; if (n.v < n.v0) n.s = 1; n.b.forEach((b, i) => { b.rotation.x = -(g.time * 3.1 + i * Math.PI) }) } const x = R.x + n.u * co + n.v * si, z = R.z - n.u * si + n.v * co, t = g.time * 1.7 + n.a * 2.1; if (n.tipo === 'largo') { n.g.position.set(x, R.y - .36 + Math.sin(t) * .02, z); n.g.rotation.set(0, R.a + (n.s > 0 ? 0 : Math.PI), Math.sin(g.time * 3.1) * .22) } else { n.g.position.set(x + Math.sin(t * .4) * .5, R.y - (n.v0 ? .75 : 1.25) + Math.abs(Math.sin(t)) * .16, z + Math.cos(t * .33) * .4); n.g.rotation.y = R.a + n.a + Math.sin(t * .3) * .9 } }
  }
}
