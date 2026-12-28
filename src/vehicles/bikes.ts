/** Motos, bicicletas y patinetes: geometría por piezas (cuadro, dirección, ruedas y bielas) y puntos de apoyo de quien los conduce. */
import * as THREE from 'three'
import { Geo, mat } from '../world/geo'
import { CROMO, MATE, NEGRO, OPTICA, PINTURA, TELA, malla } from './cars'

type P3 = [number, number, number]
export type Estilo = 'sh' | 'vespa' | 'senda' | 'naked' | 'deportiva' | 'mtb' | 'carretera' | 'electrica' | 'patin'
/** `r` y `z`: radio y eje de cada rueda (delantera, trasera). `H` y `lanza`: punto y ángulo del eje de dirección. `mano`: puño izquierdo. `pie`: reposapiés izquierdo o centro de bielas. */
export interface Dos { estilo: Estilo; L: number; W: number; h: number; r: [number, number]; t: [number, number]; z: [number, number]; H: P3; lanza: number; cadera: [number, number]; torso: number; mano: P3; pie: P3; biela?: number }
export const DOS: Record<Estilo, Dos> = {
  sh: { estilo: 'sh', L: 2.03, W: .74, h: 1.15, r: [.32, .32], t: [.05, .06], z: [.68, -.67], H: [0, .92, .42], lanza: .45, cadera: [.94, -.3], torso: .1, mano: [.33, 1.05, .28], pie: [.12, .33, .22] },
  vespa: { estilo: 'vespa', L: 1.86, W: .73, h: 1.12, r: [.255, .255], t: [.055, .06], z: [.66, -.64], H: [0, .9, .4], lanza: .42, cadera: [.92, -.28], torso: .06, mano: [.33, 1.02, .26], pie: [.12, .3, .2] },
  senda: { estilo: 'senda', L: 2.05, W: .8, h: 1.2, r: [.35, .33], t: [.042, .055], z: [.74, -.66], H: [0, 1, .4], lanza: .46, cadera: [1.02, -.2], torso: .16, mano: [.37, 1.16, .24], pie: [.2, .4, -.12] },
  naked: { estilo: 'naked', L: 2.08, W: .75, h: 1.12, r: [.305, .315], t: [.06, .088], z: [.72, -.68], H: [0, .98, .42], lanza: .42, cadera: [.95, -.24], torso: .4, mano: [.34, 1.08, .27], pie: [.2, .42, -.24] },
  deportiva: { estilo: 'deportiva', L: 2.02, W: .66, h: 1.16, r: [.3, .305], t: [.05, .062], z: [.69, -.66], H: [0, .92, .4], lanza: .42, cadera: [.9, -.3], torso: .62, mano: [.28, .94, .3], pie: [.2, .43, -.32] },
  mtb: { estilo: 'mtb', L: 1.85, W: .7, h: 1.05, r: [.36, .36], t: [.028, .028], z: [.6, -.5], H: [0, .88, .36], lanza: .35, cadera: [1.03, -.27], torso: .58, mano: [.32, 1, .33], pie: [.12, .31, -.06], biela: .17 },
  carretera: { estilo: 'carretera', L: 1.7, W: .46, h: 1, r: [.34, .34], t: [.014, .014], z: [.55, -.46], H: [0, .86, .35], lanza: .3, cadera: [1.04, -.27], torso: .86, mano: [.21, .99, .51], pie: [.115, .28, -.05], biela: .17 },
  electrica: { estilo: 'electrica', L: 1.8, W: .64, h: 1.12, r: [.35, .35], t: [.024, .024], z: [.6, -.5], H: [0, .92, .37], lanza: .33, cadera: [1.02, -.3], torso: .24, mano: [.29, 1.1, .2], pie: [.12, .29, -.06], biela: .17 },
  patin: { estilo: 'patin', L: 1.14, W: .48, h: 1.14, r: [.115, .115], t: [.028, .028], z: [.5, -.44], H: [0, .2, .46], lanza: .1, cadera: [1.07, -.07], torso: .06, mano: [.215, 1.11, .355], pie: [.045, .15, .12] }
}
const eje = (f: Dos) => new THREE.Vector3(0, Math.cos(f.lanza), -Math.sin(f.lanza))
export const giroDireccion = (f: Dos, a: number, q = new THREE.Quaternion()) => q.setFromAxisAngle(eje(f), a)
/** Dónde van la cadera, las manos y los pies (izquierda y derecha) en coordenadas del vehículo. */
export interface Apoyo { cadera: THREE.Vector3; torso: number; manos: THREE.Vector3[]; pies: THREE.Vector3[]; parado: boolean }
export function apoyos(f: Dos, giro: number, biela: number, parado = false): Apoyo {
  const q = giroDireccion(f, giro), H = new THREE.Vector3(...f.H)
  const manos = [1, -1].map(s => new THREE.Vector3(s * f.mano[0], f.mano[1], f.mano[2]).sub(H).applyQuaternion(q).add(H))
  const pies = [1, -1].map((s, i) => { const [x, y, z] = f.pie; if (parado && i === 0) return new THREE.Vector3(f.W * .5 + .02, .02, f.estilo === 'patin' ? .02 : f.cadera[1] + .24); if (f.biela) { const a = biela + i * Math.PI; return new THREE.Vector3(s * x, y + Math.cos(a) * f.biela, z + Math.sin(a) * f.biela) } return f.estilo === 'patin' && i ? new THREE.Vector3(-x, y, -.2) : new THREE.Vector3(s * x, y, z) })
  return { cadera: new THREE.Vector3(0, f.cadera[0], f.cadera[1]), torso: f.torso, manos, pies, parado }
}
/** Altura de los ojos para la vista en primera persona. */
export const ojos = (f: Dos): P3 => [0, f.cadera[0] + .19 + .56 * Math.cos(f.torso), f.cadera[1] - .02 + .5 * Math.sin(f.torso)]

export interface PiezasDos { cuadro: THREE.BufferGeometry; dir: THREE.BufferGeometry; rd: THREE.BufferGeometry; rt: THREE.BufferGeometry; biela: THREE.BufferGeometry | null; faro: THREE.BufferGeometry; piloto: THREE.BufferGeometry; todo: THREE.BufferGeometry }
const AL = '#b4b8bc', NG = '#1a1c1e', GR = '#5b6065', GOMA = '#17181a'

export function montar(f: Dos, color: string, D: boolean): PiezasDos {
  const c = new Geo(), d = new Geo(), rd = new Geo(), rt = new Geo(), b = new Geo(), fa = new Geo(), pi = new Geo(), pt = new Geo(), H = f.H, e = f.estilo, [r0, r1] = f.r, [z0, z1] = f.z
  const add = (g: Geo, l: number, q: THREE.BufferGeometry, k: string, m?: THREE.Matrix4) => { g.layer = l; g.add(q, k, m) }
  const caja = (g: Geo, l: number, w: number, h: number, p: number, x: number, y: number, z: number, k: string, rx = 0, ry = 0, rz = 0) => add(g, l, new THREE.BoxGeometry(w, h, p), k, mat(x, y, z, rx, ry, rz))
  const tubo = (g: Geo, l: number, r: number, k: string, ...p: P3[]) => {
    if (p.length === 2) { const A = new THREE.Vector3(...p[0]), B = new THREE.Vector3(...p[1]), v = B.clone().sub(A); add(g, l, new THREE.CylinderGeometry(r, r, v.length(), D ? 9 : 5), k, new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())).setPosition(A.add(B).multiplyScalar(.5))) }
    else add(g, l, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q))), (p.length - 1) * (D ? 6 : 3), r, D ? 8 : 4), k)
  }
  const par = (g: Geo, l: number, r: number, k: string, ...p: P3[]) => { for (const s of [1, -1]) tubo(g, l, r, k, ...p.map(q => [q[0] * s, q[1], q[2]] as P3)) }
  /** Volumen redondeado a lo largo de z: secciones [z, altura, semiancho, semialto]. */
  const loft = (g: Geo, l: number, k: string, secs: number[][], x = 0, n = 2.6) => {
    const S = [[...secs[0].slice(0, 2), .001, .001], ...secs, [...secs.at(-1)!.slice(0, 2), .001, .001]], nu = D ? 20 : 8, sg = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 2 / n)
    add(g, l, malla(nu, S.length - 1, (u, v) => { const q = S[Math.round(v * (S.length - 1))], a = u * Math.PI * 2; return [x + sg(Math.cos(a)) * q[2], q[1] + sg(Math.sin(a)) * q[3], q[0]] }), k)
  }
  const bola = (g: Geo, l: number, r: number, x: number, y: number, z: number, k: string, sx = 1, sy = 1, sz = 1) => add(g, l, new THREE.SphereGeometry(r, D ? 14 : 7, D ? 10 : 5), k, mat(x, y, z).scale(new THREE.Vector3(sx, sy, sz)))
  const disco = (g: Geo, l: number, r: number, w: number, x: number, y: number, z: number, k: string, s = 18) => add(g, l, new THREE.CylinderGeometry(r, r, w, D ? s : 8), k, mat(x, y, z, 0, 0, Math.PI / 2))
  /** Guardabarros: arco de cinta sobre la rueda, de `a` a `b` radianes desde la horizontal delantera. */
  const aleta = (g: Geo, l: number, k: string, y: number, z: number, R: number, w: number, a: number, b2: number) => add(g, l, malla(D ? 6 : 2, D ? 12 : 5, (u, v) => { const t = a + (b2 - a) * v, q = u * 2 - 1, R2 = R - q * q * w * .45; return [q * w, y + Math.sin(t) * R2, z + Math.cos(t) * R2] }), k)
  const rueda = (g: Geo, r: number, t: number, tipo: 'palos' | 'radios' | 'maciza', plano = 1.15, n = 5) => {
    const ri = r - t * (tipo === 'radios' && t < .035 ? 2 : 1.75), giro = new THREE.Matrix4().makeRotationY(Math.PI / 2); add(g, MATE, new THREE.TorusGeometry(r - t, t, D ? 10 : 5, D ? 36 : 14), GOMA, giro.clone().premultiply(new THREE.Matrix4().makeScale(plano, 1, 1)))
    add(g, tipo === 'maciza' ? MATE : CROMO, new THREE.TorusGeometry(ri, t * .42, 6, D ? 32 : 14), tipo === 'radios' ? '#8f9498' : tipo === 'maciza' ? '#2a2d30' : '#2c2f32', giro)
    if (tipo === 'radios') { disco(g, CROMO, .022, .1, 0, 0, 0, AL, 10); for (let i = 0; i < (D ? 28 : 6); i++) { const a = i / (D ? 28 : 6) * Math.PI * 2, s = i % 2 ? 1 : -1; g.layer = CROMO; const A = new THREE.Vector3(s * .035, Math.cos(a + .35 * s) * .02, Math.sin(a + .35 * s) * .02), B = new THREE.Vector3(0, Math.cos(a) * ri, Math.sin(a) * ri), v = B.clone().sub(A); g.add(new THREE.CylinderGeometry(D ? .0016 : .004, D ? .0016 : .004, v.length(), 3, 1, true), '#c9cdd0', new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())).setPosition(A.add(B).multiplyScalar(.5))) } }
    else if (tipo === 'palos') { disco(g, CROMO, .045, .13, 0, 0, 0, GR, 14); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; add(g, PINTURA, new THREE.BoxGeometry(t * .55, ri - .02, t * .55), '#2c2f32', new THREE.Matrix4().makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(0, ri / 2, 0))) } }
    else disco(g, MATE, ri, t * 1.1, 0, 0, 0, '#34383c', 20)
  }
  const freno = (g: Geo, R: number, x: number) => { add(g, CROMO, new THREE.RingGeometry(R * .62, R, D ? 28 : 10), '#c3c7ca', new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(x, 0, 0)); disco(g, MATE, R * .4, .006, x, 0, 0, NG, 12) }
  const punos = (l: number, x: number, y: number, z: number, cz = 0) => { for (const s of [1, -1]) { tubo(d, MATE, .0165, GOMA, [s * (x - l / 2), y, z + cz * l / 2], [s * (x + l / 2), y, z - cz * l / 2]); if (D) tubo(d, CROMO, .005, AL, [s * (x - l * .6), y - .005, z + .035], [s * (x + l * .45), y - .015, z + .055]) } }
  const espejos = (x: number, y: number, z: number, k = NG) => { for (const s of [1, -1]) { tubo(d, CROMO, .005, k, [s * x, y, z], [s * (x + .03), y + .1, z], [s * (x + .06), y + .17, z - .02]); bola(d, MATE, .05, s * (x + .07), y + .19, z - .02, k, 1.15, .8, .35); bola(d, CROMO, .045, s * (x + .07), y + .19, z - .032, '#9fb0ba', 1.1, .75, .18) } }
  const matricula = (y: number, z: number, i = -.25) => { caja(c, MATE, .21, .16, .006, 0, y, z, '#f1f1ec', i); if (D) { caja(c, MATE, .025, .15, .008, .09, y, z - .001, '#1c4fa0', i); for (const [k, n] of [[.03, 4], [-.035, 3]]) for (let j = 0; j < n; j++) caja(c, MATE, .02, .045, .009, .045 - j * .035, y + k, z - k * .25 - .001, '#1b1b1b', i) } }
  const farol = (g: Geo, x: number, y: number, z: number, r: number, w = 1) => { bola(g, OPTICA, r, x, y, z, '#e9eef0', w, 1, .5); bola(fa, 0, r * .82, x, y, z + r * .16, '#fff6da', w, 1, .5) }
  const rojo = (y: number, z: number, w: number, h: number) => { caja(c, OPTICA, w, h, .03, 0, y, z, '#a3161a'); caja(pi, 0, w * .9, h * .8, .01, 0, y, z - .018, '#ff2a1a') }
  /** Pata de cabra: solo se ve con el vehículo aparcado. */
  const patas = (y: number, z: number) => tubo(pt, MATE, .009, NG, [.09, y, z], [.2, .02, z - .06])

  if (e === 'sh' || e === 'vespa') {
    const V = e === 'vespa', in_ = V ? '#ddd6c6' : '#2a2d30', y0 = f.pie[1]
    rueda(rd, r0, f.t[0], 'palos', 1.1, V ? 5 : 6); rueda(rt, r1, f.t[1], 'palos', 1.15, V ? 5 : 6); freno(rd, .11, .062)
    // dirección: horquilla, guardabarros, manillar carenado
    par(d, CROMO, .018, GR, [.075, V ? .5 : .62, V ? .585 : .56], [.075, r0, z0]); aleta(d, PINTURA, color, r0, z0, r0 + .045, .075, V ? -.25 : .1, 2.75)
    if (V) { bola(d, PINTURA, .13, 0, r0 + .2, z0 - .02, color, .62, .9, 1.35) }
    loft(d, PINTURA, color, [[.2, 1.02, .16, .035], [.27, 1.035, .235, .055], [.36, 1.03, .2, .07], [.43, 1.02, .1, .06]]); punos(.13, f.mano[0], f.mano[1] - .005, f.mano[2], .15); caja(d, MATE, .2, .012, .1, 0, 1.092, .27, NG, .35); if (D) { disco(d, CROMO, .001, .001, 0, 0, 0, AL); add(d, OPTICA, new THREE.CircleGeometry(.052, 24), '#e8ecef', mat(0, 1.1, .262, -Math.PI / 2 + .35)); caja(d, MATE, .004, .004, .04, .012, 1.104, .27, '#d02a20', .35, .5) }
    espejos(.2, 1.06, .28, V ? AL : NG); farol(d, 0, V ? 1.035 : .99, V ? .425 : .5, V ? .062 : .055, V ? 1 : 1.7)
    if (!V) loft(d, PINTURA, color, [[.38, .98, .11, .07], [.47, .98, .13, .06], [.51, .97, .09, .035]])
    // escudo por fuera y por dentro
    const esc = (o: number, k: string, l: number) => add(c, l, malla(D ? 14 : 6, D ? 10 : 4, (u, v) => { const q = u * 2 - 1, y = y0 - .02 + v * (.96 - y0), w = .17 + .07 * Math.sin(Math.min(1, v * 1.25) * Math.PI * .8) - (v > .85 ? (v - .85) * .5 : 0); return [q * w, y, .5 - v * .13 - .12 * q * q + o] }), k)
    esc(0, color, PINTURA); esc(-.055, in_, MATE); tubo(c, PINTURA, .014, V ? AL : color, ...[-1, -.6, 0, .6, 1].map(q => [q * .2, .955, .345 - .11 * q * q] as P3)); par(c, PINTURA, .016, V ? AL : in_, [.18, y0, .37], [.235, .55, .32], [.215, .85, .27], [.17, .94, .25])
    if (!V) loft(c, MATE, in_, [[.42, .62, .1, .12], [.3, .6, .11, .1], [.24, .58, .08, .07]])
    // plataforma y cuerpo trasero
    caja(c, V ? PINTURA : MATE, .32, .05, .56, 0, y0 - .03, .2, V ? color : in_); for (let i = 0; i < (D ? 5 : 1); i++) caja(c, MATE, .02, .006, .42, -.12 + i * .06, y0 - .001, .2, NG)
    loft(c, PINTURA, color, V ? [[-.06, .52, .12, .24], [-.18, .56, .15, .23], [-.5, .62, .15, .17], [-.85, .64, .12, .13], [-.95, .62, .07, .08]] : [[-.06, .52, .13, .22], [-.2, .56, .165, .21], [-.5, .65, .165, .14], [-.8, .74, .12, .08], [-.95, .79, .06, .045]])
    if (V) for (const s of [1, -1]) { bola(c, PINTURA, .2, s * .16, .5, -.56, color, .5, .95, 1.5); caja(c, CROMO, .006, .012, .2, s * .262, .52, -.56, AL) }
    loft(c, TELA, V ? '#5a3a26' : '#1d1e20', [[.04, .79, .08, .025], [-.05, .81, .13, .04], [-.3, .835, .155, .045], [-.52, .85, .15, .045], [-.75, .86, .13, .04], [-.88, .86, .08, .025]])
    // motor, escape, amortiguador y cola
    loft(c, MATE, GR, [[-.25, .34, .07, .08], [-.45, .33, .08, .09], [-.72, .33, .06, .085]], .13); par(c, CROMO, .012, AL, [.13, .36, z1 - .02], [.13, .66, -.72]); tubo(c, CROMO, .02, GR, [-.06, .3, -.2], [-.14, .26, -.35], [-.17, .3, -.5]); loft(c, V ? CROMO : MATE, V ? AL : '#34373a', [[-.48, .3, .045, .05], [-.6, .33, .055, .06], [-.95, .4, .05, .055]], -.18)
    aleta(c, MATE, in_, r1, z1, r1 + .05, .07, 1.8, 3.7); matricula(.5, z1 - r1 - .06); rojo(V ? .66 : .79, V ? -.965 : -.955, V ? .1 : .16, .05); for (const s of [1, -1]) bola(c, OPTICA, .02, s * .13, V ? .66 : .74, -.9, '#e08a2a', 1, 1, 1.4)
    tubo(c, CROMO, .01, V ? AL : NG, [.12, .84, -.7], [.13, .9, -.95], [0, .91, -1.03], [-.13, .9, -.95], [-.12, .84, -.7])
    if (!V) loft(c, MATE, '#202225', [[-.74, 1.05, .16, .12], [-.8, 1.06, .2, .145], [-1.08, 1.06, .2, .145], [-1.14, 1.05, .16, .11]], 0, 4)
    patas(.3, -.12)
  } else if (e === 'senda') {
    rueda(rd, r0, f.t[0], 'radios'); rueda(rt, r1, f.t[1], 'radios'); freno(rd, .12, .05); disco(rt, CROMO, .1, .006, .06, 0, 0, '#8f9498', 24)
    par(d, CROMO, .026, '#d9b45a', [.095, r0 + .3, z0 - .15], [.095, 1.02, .39]); par(d, MATE, .032, NG, [.095, r0 - .03, z0], [.095, r0 + .38, z0 - .185]); for (const y of [.86, 1]) caja(d, MATE, .25, .03, .07, 0, y, .4 + (1 - y) * .5, NG, -.46)
    loft(d, PINTURA, color, [[.32, .86, .05, .012], [.55, .88, .09, .016], [.8, .85, .085, .013], [1.04, .77, .045, .008]]); loft(d, PINTURA, color, [[.46, 1, .1, .13], [.53, .97, .12, .14], [.57, .95, .09, .1]]); farol(d, 0, .94, .565, .06, 1.25)
    tubo(d, CROMO, .012, AL, [-.4, 1.16, .23], [-.24, 1.17, .29], [-.09, 1.08, .37], [.09, 1.08, .37], [.24, 1.17, .29], [.4, 1.16, .23]); tubo(d, MATE, .018, color, [-.13, 1.145, .325], [.13, 1.145, .325]); punos(.12, f.mano[0], f.mano[1], f.mano[2], .3); espejos(.25, 1.16, .28)
    loft(c, PINTURA, color, [[.34, .86, .07, .1], [.2, .84, .14, .13], [.02, .82, .12, .1], [-.12, .82, .08, .05]]); for (const s of [1, -1]) { add(c, PINTURA, malla(5, 4, (u, v) => [s * (.13 + .03 * Math.sin(u * 3)), .92 - v * (.3 - u * .06) + u * .02, .38 - u * .42 - v * .08]), '#f1f1ec'); add(c, PINTURA, malla(4, 3, (u, v) => [s * (.12 - u * .02), .83 + u * .1 - v * (.2 - u * .08), -.36 - u * .4]), '#f1f1ec') }
    loft(c, TELA, '#1d1e20', [[.2, .94, .05, .02], [.1, .935, .075, .035], [-.2, .93, .1, .045], [-.55, .95, .1, .04], [-.76, .97, .07, .025]]); loft(c, PINTURA, color, [[-.5, .9, .09, .02], [-.8, .97, .095, .014], [-1.03, 1.04, .06, .008]])
    par(c, PINTURA, .017, '#2a2d30', [.05, .95, .36], [.1, .6, .16], [.09, .34, .1], [.09, .32, -.2], [.1, .5, -.24]); par(c, PINTURA, .014, '#2a2d30', [.06, .84, .1], [.09, .86, -.4], [.07, .9, -.72]); par(c, MATE, .02, AL, [.09, .42, -.22], [.085, r1, z1]); tubo(c, CROMO, .03, '#c93a2a', [0, .44, -.24], [0, .74, -.16])
    caja(c, MATE, .2, .22, .3, 0, .42, .02, GR); for (let i = 0; i < (D ? 6 : 2); i++) caja(c, MATE, .15 - i * .004, .012, .16, 0, .56 + i * .03, .06, '#7b8085', -.15); tubo(c, CROMO, .03, '#7d7468', [0, .62, .14], [-.1, .5, .26], [-.13, .32, .14], [-.14, .45, -.14], [-.13, .72, -.32]); loft(c, CROMO, AL, [[-.3, .74, .035, .035], [-.4, .77, .042, .042], [-.72, .86, .038, .038]], -.13)
    par(c, CROMO, .014, GR, [.09, .4, -.12], [.23, .4, -.12]); matricula(.72, -.93, -.35); tubo(c, MATE, .01, NG, [0, .96, -.8], [0, .74, -.92]); rojo(.985, -.95, .08, .035); tubo(c, MATE, .006, '#6d6250', [.055, r1 + .05, z1], [.055, .4, -.1]); patas(.36, -.1)
  } else if (e === 'naked') {
    rueda(rd, r0, f.t[0], 'palos', 1.05, 10); rueda(rt, r1, f.t[1], 'palos', 1.08, 10); freno(rd, .14, .075); freno(rd, .14, -.075); freno(rt, .11, -.085); disco(rt, CROMO, .1, .007, .1, 0, 0, '#8f9498', 28)
    par(d, CROMO, .025, '#c9a24a', [.105, r0 + .24, z0 - .12], [.105, 1.02, .4]); par(d, MATE, .032, NG, [.105, r0 - .03, z0], [.105, r0 + .3, z0 - .14]); for (const y of [.84, 1]) caja(d, MATE, .27, .035, .08, 0, y, .42 + (.98 - y) * .45, NG, -.42); aleta(d, PINTURA, color, r0, z0, r0 + .03, .068, .55, 2.5); for (const s of [1, -1]) caja(d, MATE, .035, .1, .05, s * .1, r0 + .05, z0 - .13, '#2a5fae', -.4)
    loft(d, MATE, NG, [[.42, .9, .08, .08], [.5, .9, .11, .1], [.56, .89, .1, .085]]); farol(d, 0, .89, .56, .072, 1.1); caja(d, MATE, .15, .07, .03, 0, 1.06, .47, NG, -.7); if (D) caja(d, OPTICA, .12, .05, .004, 0, 1.072, .458, '#9fc4cf', -.7)
    tubo(d, CROMO, .012, NG, [-.38, 1.075, .255], [-.24, 1.09, .32], [-.08, 1.045, .4], [.08, 1.045, .4], [.24, 1.09, .32], [.38, 1.075, .255]); punos(.12, f.mano[0], f.mano[1], f.mano[2], .35); espejos(.24, 1.09, .32); for (const s of [1, -1]) bola(d, OPTICA, .02, s * .17, .88, .5, '#e08a2a', 1.8, .8, 1)
    loft(c, PINTURA, color, [[.36, .87, .07, .05], [.29, .89, .14, .095], [.14, .91, .165, .115], [-.02, .88, .14, .1], [-.13, .83, .09, .06]]); for (const s of [1, -1]) add(c, PINTURA, malla(D ? 8 : 3, 4, (u, v) => [s * (.17 - .05 * u + .02 * Math.sin(v * 3)), .9 - v * (.26 - u * .14), .44 - u * .42 - v * .06]), '#2c2f32')
    loft(c, TELA, '#1b1c1e', [[-.06, .835, .07, .03], [-.16, .83, .13, .045], [-.34, .835, .15, .045], [-.44, .86, .12, .04]]); loft(c, TELA, '#1b1c1e', [[-.42, .9, .1, .035], [-.6, .935, .1, .035], [-.74, .955, .06, .022]]); loft(c, PINTURA, color, [[-.3, .78, .11, .045], [-.55, .85, .1, .05], [-.78, .92, .065, .035], [-.88, .95, .035, .018]])
    par(c, PINTURA, .02, '#26282b', [.06, .95, .38], [.15, .72, .2], [.15, .55, -.1], [.12, .4, -.24]); par(c, PINTURA, .016, '#26282b', [.13, .62, -.12], [.1, .8, -.5]); for (const s of [1, -1]) caja(c, PINTURA, .035, .07, .5, s * .115, .36, -.45, '#33363a', -.16); tubo(c, CROMO, .035, '#d5b13a', [0, .42, -.26], [0, .7, -.2])
    loft(c, MATE, '#3a3e42', [[.24, .42, .12, .1], [.1, .42, .17, .15], [-.12, .43, .17, .14], [-.24, .44, .12, .1]], 0, 3.5); caja(c, MATE, .34, .24, .2, 0, .64, .16, '#4a4e52', .3); for (let i = 0; i < (D ? 5 : 0); i++) caja(c, MATE, .35, .008, .21, 0, .56 + i * .035, .19 - i * .012, '#2f3235', .3); caja(c, MATE, .32, .24, .035, 0, .64, .35, '#1d1f21', -.15); for (const s of [1, -1]) disco(c, CROMO, .085, .03, s * .17, .42, -.02, '#6a6f74', 22)
    par(c, CROMO, .02, '#8a7a63', [.07, .62, .27], [.08, .46, .38], [.06, .26, .28], [0, .22, .05]); tubo(c, CROMO, .035, '#8a7a63', [0, .22, .08], [-.05, .22, -.08], [-.13, .3, -.24]); loft(c, MATE, '#2c2f32', [[-.2, .28, .045, .055], [-.3, .33, .055, .07], [-.52, .42, .045, .055]], -.17)
    par(c, CROMO, .013, AL, [.13, .42, -.24], [.24, .42, -.24]); tubo(c, MATE, .012, NG, [0, .86, -.78], [0, .62, -.98]); matricula(.6, -1, -.3); rojo(.92, -.86, .12, .035); for (const s of [1, -1]) bola(c, OPTICA, .018, s * .13, .76, -.86, '#e08a2a', 1.8, .8, 1); tubo(c, MATE, .008, '#6d6250', [.1, r1 + .08, z1], [.1, .46, -.16]); patas(.34, -.08)
  } else if (e === 'deportiva') { // dos tiempos de finales de los 80, con carenado completo
    const BL = '#f1efe8', RO = '#b3202a', lado = (y0: number, y1: number, za: number, zb: number, x: number, k: string, cae = .3) => { for (const s of [1, -1]) add(c, PINTURA, malla(D ? 10 : 4, D ? 6 : 3, (u, v) => { const t = Math.sin(Math.min(1, u * 1.5) * Math.PI / 2); return [s * (.07 + x * t - .07 * v * v), y0 + (y1 - y0) * v - u * .03 * (1 - v), za + (zb - za) * u - cae * v * (1 - u * .7)] }), k) }
    rueda(rd, r0, f.t[0], 'palos', 1.08, 3); rueda(rt, r1, f.t[1], 'palos', 1.08, 3); freno(rd, .14, .07); freno(rt, .1, -.075)
    par(d, CROMO, .02, '#c9ccd0', [.09, r0 + .22, z0 - .1], [.09, .9, .39]); par(d, MATE, .028, '#d5d7d8', [.09, r0 - .03, z0], [.09, r0 + .25, z0 - .12]); aleta(d, PINTURA, color, r0, z0, r0 + .02, .05, .9, 2.5); par(d, MATE, .013, NG, [.07, .92, .38], [.34, .92, .27]); punos(.12, f.mano[0], f.mano[1], f.mano[2], .3)
    // cúpula, faro rectangular y espejos sobre el carenado
    loft(c, PINTURA, BL, [[.74, .775, .125, .06], [.7, .785, .15, .085], [.56, .83, .18, .115], [.36, .85, .19, .1]], 0, 3.6); loft(c, OPTICA, '#2c3c46', [[.55, .94, .09, .03], [.44, 1.02, .135, .06], [.32, 1.08, .125, .045], [.27, 1.1, .1, .02]], 0, 2.2); caja(c, MATE, .235, .115, .02, 0, .778, .745, NG); farol(c, 0, .778, .752, .052, 1.95); for (const [y, k] of [[.862, RO], [.838, '#1c3769']] as const) caja(c, PINTURA, .27, .014, .02, 0, y, .7, k, -.5); caja(c, MATE, .24, .05, .02, 0, .92, .33, NG, -.6); for (const s of [1, -1]) { tubo(c, MATE, .008, NG, [s * .15, .95, .44], [s * .27, 1.06, .42]); bola(c, MATE, .05, s * .3, 1.07, .42, NG, 1.2, .75, .5); bola(c, OPTICA, .022, s * .19, .72, .6, '#e08a2a', 1.4, .8, 1) }
    lado(.86, .34, .62, -.14, .155, BL); lado(.75, .64, .6, -.16, .161, RO, .06); lado(.61, .57, .55, -.16, .163, '#1c3769', .03); loft(c, PINTURA, color, [[.36, .33, .06, .05], [.2, .29, .115, .07], [-.12, .29, .115, .07], [-.24, .33, .08, .05]])
    // depósito, asiento y colín
    loft(c, PINTURA, color, [[.32, .84, .09, .06], [.22, .88, .15, .1], [.05, .9, .16, .12], [-.1, .86, .13, .1], [-.18, .8, .08, .06]]); if (D) disco(c, CROMO, .035, .012, 0, 1.012, .1, '#b8bcc0', 18); loft(c, TELA, '#1b1c1e', [[-.12, .8, .08, .03], [-.24, .8, .13, .04], [-.42, .82, .13, .04], [-.5, .85, .1, .04]])
    loft(c, PINTURA, BL, [[-.28, .74, .12, .05], [-.5, .84, .125, .07], [-.72, .91, .095, .055], [-.88, .94, .05, .03]]); for (const s of [1, -1]) caja(c, PINTURA, .012, .035, .42, s * .118, .83, -.55, RO, .28); loft(c, TELA, '#1b1c1e', [[-.52, .92, .085, .022], [-.7, .965, .075, .02]])
    // chasis, motor y cámara de expansión
    par(c, CROMO, .024, '#c3c6c9', [.05, .86, .36], [.13, .68, .05], [.13, .5, -.22]); for (const s of [1, -1]) caja(c, CROMO, .035, .07, .46, s * .095, .36, -.44, '#c3c6c9', -.14); loft(c, MATE, '#4a4e52', [[.16, .44, .1, .09], [0, .45, .12, .12], [-.16, .45, .1, .1]]); tubo(c, CROMO, .025, '#a9adb0', [0, .55, .2], [-.05, .27, .15], [-.13, .24, -.1]); loft(c, CROMO, '#8f9498', [[-.08, .25, .03, .03], [-.2, .28, .055, .055], [-.42, .35, .055, .055], [-.56, .4, .025, .025]], -.17); tubo(c, MATE, .026, NG, [-.17, .4, -.56], [-.18, .5, -.86])
    par(c, CROMO, .012, AL, [.12, .43, -.32], [.23, .43, -.32]); matricula(.66, -.93, -.35); rojo(.9, -.86, .13, .035); for (const s of [1, -1]) bola(c, OPTICA, .018, s * .13, .8, -.84, '#e08a2a', 1.8, .8, 1); patas(.34, -.08)
  } else if (e === 'patin') {
    rueda(rd, r0, f.t[0], 'maciza', 1); rueda(rt, r1, f.t[1], 'maciza', 1); freno(rt, .06, .035)
    loft(c, MATE, '#26292c', [[.37, .15, .05, .02], [.33, .135, .072, .024], [-.32, .135, .078, .026], [-.37, .14, .06, .022]], 0, 5); caja(c, TELA, .135, .004, .62, 0, .162, .01, '#3a3e42'); caja(c, PINTURA, .162, .008, .6, 0, .137, 0, color); tubo(c, PINTURA, .024, '#26292c', [0, .14, .34], [0, .2, .42], [0, .24, .455]); par(c, MATE, .011, NG, [.045, .13, -.34], [.045, r1, z1])
    aleta(c, MATE, NG, r1, z1, r1 + .025, .035, 1.2, 3.1); rojo(.215, z1 - .1, .05, .022); par(d, PINTURA, .011, '#26292c', [.04, .25, .46], [.04, r0, z0]); aleta(d, MATE, NG, r0, z0, r0 + .022, .034, .3, 2.2); tubo(d, PINTURA, .023, '#26292c', [0, .22, .462], [0, 1.08, .375]); tubo(d, PINTURA, .0245, color, [0, .3, .455], [0, .36, .449]); loft(d, MATE, NG, [[.31, 1.115, .025, .014], [.36, 1.115, .045, .022], [.4, 1.1, .035, .025]]); if (D) caja(d, OPTICA, .055, .004, .04, 0, 1.139, .345, '#7fd0ff', .25)
    tubo(d, MATE, .012, NG, [-.24, 1.11, .355], [.24, 1.11, .355]); punos(.11, f.mano[0], f.mano[1], f.mano[2]); farol(d, 0, 1.05, .405, .022, 1.3); tubo(pt, MATE, .007, NG, [.07, .13, -.05], [.15, .01, -.1])
  } else {
    const M = e === 'mtb', R = e === 'carretera', E = e === 'electrica', [, by, bz] = f.pie, sy = f.cadera[0] - .1, sz = f.cadera[1] + .02, hb = R ? .15 : .11, ax = eje(f), hd: P3 = [0, H[1] - ax.y * hb, H[2] - ax.z * hb], gr = R ? .017 : .02
    rueda(rd, r0, f.t[0], 'radios'); rueda(rt, r1, f.t[1], 'radios'); if (!R) { freno(rd, .08, .04); freno(rt, .08, .04) } for (let i = 0; i < (D ? 6 : 1); i++) disco(rt, CROMO, .055 - i * .006, .004, -.025 - i * .005, 0, 0, '#a5a9ac', 20)
    tubo(c, PINTURA, gr + .006, color, [0, H[1] + .005, H[2]], hd); const u: P3 = [0, sy - .15, mixN(bz, sz, .86)]
    if (E) tubo(c, PINTURA, .024, color, hd, [0, by + .22, bz + .2], [0, by + .02, bz]); else { tubo(c, PINTURA, gr, color, [0, H[1] - .02, H[2] - .01], [0, u[1] - (M ? .1 : 0), u[2] + (M ? .02 : 0)]); tubo(c, PINTURA, gr + .005, color, hd, [0, by, bz]) }
    tubo(c, PINTURA, gr - .002, color, [0, by, bz], [0, u[1], u[2]]); tubo(c, CROMO, .014, NG, [0, u[1], u[2]], [0, sy - .02, sz]); par(c, PINTURA, .009, color, [.02, u[1] - .04, u[2]], [.055, r1, z1]); par(c, PINTURA, .01, color, [.025, by, bz], [.055, r1, z1]); disco(c, MATE, .024, .085, 0, by, bz, NG, 14)
    loft(c, TELA, E ? '#5a3a26' : '#1b1c1e', E ? [[.12, 0, .025, .015], [0, .005, .06, .025], [-.12, .01, .1, .035], [-.17, .01, .06, .02]].map(q => [q[0] + sz, q[1] + sy, q[2], q[3]]) : [[.14, 0, .017, .012], [.02, 0, .03, .016], [-.09, .01, .07, .02], [-.13, .012, .05, .012]].map(q => [q[0] + sz, q[1] + sy, q[2], q[3]]))
    par(d, M ? CROMO : PINTURA, M ? .016 : .011, M ? '#22252a' : color, [M ? .06 : .02, hd[1] - .02, hd[2] + .01], [M ? .06 : .045, r0 + (M ? .16 : 0), z0 - (M ? .07 : 0)]); if (M) { par(d, PINTURA, .023, '#2a2d30', [.06, r0 + .24, z0 - .1], [.06, r0 - .01, z0]); caja(d, MATE, .15, .035, .045, 0, hd[1] - .02, hd[2] + .01, NG, -.35) } tubo(d, CROMO, .013, NG, [0, H[1], H[2]], [0, f.mano[1] - .02, H[2] + (E ? -.05 : -.03)])
    if (R) { tubo(d, CROMO, .013, NG, [0, .97, H[2] - .03], [0, .975, .45]); for (const s of [1, -1]) tubo(d, MATE, .0145, '#202225', [0, .975, .45], [s * .16, .975, .45], [s * .21, .968, .5], [s * .212, .92, .545], [s * .214, .86, .5], [s * .214, .85, .42]); par(d, MATE, .017, NG, [.21, .975, .49], [.21, 1, .545]) }
    else if (E) { tubo(d, CROMO, .012, AL, [-.33, 1.09, .16], [-.25, 1.1, .24], [-.08, 1.09, .33], [.08, 1.09, .33], [.25, 1.1, .24], [.33, 1.09, .16]); punos(.11, f.mano[0], f.mano[1], f.mano[2], .9) } else { tubo(d, CROMO, .0125, NG, [-.35, 1, .325], [0, .985, .37], [.35, 1, .325]); punos(.12, f.mano[0], f.mano[1], f.mano[2] + .002) }
    farol(d, 0, E ? .93 : .96, E ? .46 : R ? .485 : .4, .022); rojo(sy - .09, sz - .012, .03, .04)
    if (E) { tubo(c, MATE, .042, '#1d1f21', [0, by + .32, bz + .31], [0, by + .1, bz + .1]); aleta(d, PINTURA, NG, r0, z0, r0 + .02, .03, .2, 2.7); aleta(c, PINTURA, NG, r1, z1, r1 + .02, .03, .6, 3.3); par(c, CROMO, .006, NG, [.05, r1, z1], [.06, .75, z1 - .05]); for (const x of [-.06, 0, .06]) tubo(c, CROMO, .006, NG, [x, .755, -.3], [x, .755, -.72]); tubo(d, CROMO, .006, NG, [-.15, .88, .5], [-.15, .7, .5], [0, .69, .5], [.15, .7, .5], [.15, .88, .5]); for (const y of [.74, .8, .87]) tubo(d, CROMO, .004, NG, [-.16, y, .42], [-.16, y, .68], [.16, y, .68], [.16, y, .42]) } else tubo(c, MATE, .034, R ? '#e8e8e4' : '#3b7fc0', [0, by + .16, bz + .14], [0, by + .32, bz + .26])
    // transmisión (lado derecho) y bielas
    const cr = R ? .1 : .085; tubo(c, MATE, .004, '#6b665d', [-.045, by + cr, bz], [-.045, r1 + .05, z1]); tubo(c, MATE, .004, '#6b665d', [-.045, by - cr, bz], [-.045, r1 - .055, z1]); if (D) { caja(c, MATE, .02, .09, .03, -.05, r1 - .08, z1, NG) }
    add(b, CROMO, new THREE.RingGeometry(cr * .72, cr, D ? 32 : 12), '#4a4e52', new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(-.045, 0, 0)); for (let i = 0; i < 4; i++) add(b, CROMO, new THREE.BoxGeometry(.005, cr * 1.5, .016), '#3a3e42', new THREE.Matrix4().makeRotationX(i * Math.PI / 4).setPosition(-.045, 0, 0))
    for (const s of [1, -1]) { caja(b, CROMO, .014, f.biela! + .02, .024, s * .062, s * f.biela! / 2, 0, '#7f8488'); caja(b, MATE, .09, .018, .075, s * f.pie[0], s * f.biela!, 0, NG) } if (!R) tubo(pt, MATE, .008, NG, [.05, by, bz - .12], [.14, .02, bz - .2])
  }
  const S = (g: Geo) => g.build(), todo = new Geo(), une = (g: Geo, x = 0, y = 0, z = 0) => { const o = todo.n; for (let i = 0; i < g.pos.length; i += 3) todo.pos.push(g.pos[i] + x, g.pos[i + 1] + y, g.pos[i + 2] + z); for (const k of ['nor', 'col', 'lay'] as const) for (const v of g[k]) todo[k].push(v); for (const v of g.idx) todo.idx.push(v + o) }
  une(c); une(pt); une(d); une(rd, 0, r0, z0); une(rt, 0, r1, z1); if (f.biela) une(b, 0, f.pie[1], f.pie[2])
  for (const g of [d, fa]) for (let i = 0; i < g.pos.length; i += 3) { g.pos[i + 1] -= H[1]; g.pos[i + 2] -= H[2] }
  return { cuadro: S(c), dir: S(d), rd: S(rd), rt: S(rt), biela: f.biela ? S(b) : null, faro: S(fa), piloto: S(pi), todo: S(todo) }
}
function mixN(a: number, b: number, t: number) { return a + (b - a) * t }
