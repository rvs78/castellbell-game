/** Carrocerías e interiores: cada modelo se describe con medidas y de ahí salen chapa, cristales, habitáculo y luces. Sin logotipos. */
import * as THREE from 'three'
import { Geo } from '../world/geo'
import { surfaceMaterial } from '../world/surface'

type P3 = [number, number, number]
export type Salpicadero = 'antiguo' | 'sencillo' | 'moderno' | 'lujo' | 'ferrari'
/** Distancias en metros. Las longitudinales se miden desde el morro. */
export interface Ficha {
  L: number; W: number; H: number; wb: number; fo: number; r: number; gc: number
  /** Alturas: borde del capó, base del parabrisas, cintura trasera y borde trasero. */
  hn: number; hc: number; hb: number; ht: number
  /** Base y alto del parabrisas, final del techo y base de la luneta. */
  a0: number; a1: number; c1: number; c0: number
  /** Redondeo del morro y de la zaga, y anchura del techo. */
  kf?: number; kr?: number; wr?: number
  pil: number[]; ciego?: number
  faro: 'cuadrado' | 'gota' | 'fino' | 'oculto'; piloto: 'franja' | 'vertical' | 'gota' | 'rejilla'; parachoques?: boolean; moldura?: boolean; llanta: number; tapacubos?: boolean
  dash: Salpicadero; int: string; seat: string; acc: string; radio: string; volante: number; asiento: number; alto: number; plazas?: 2 | 3; bar?: boolean; aleron?: boolean
}
/** Capas del material propio de los coches. */
export const PINTURA = 1, MATE = 2, CROMO = 3, NEGRO = 4, TELA = 5, OPTICA = 6
export const chapa = surfaceMaterial({
  attrs: 'attribute float lay; flat varying int vLay;', vars: 'vLay=int(lay+.5);', head: 'flat varying int vLay;', params: { side: THREE.DoubleSide },
  body: 'gRough=vLay==1?.27:vLay==2?.8:vLay==3?.22:vLay==4?.09:vLay==5?.95:.14; gMetal=vLay==1?.22:vLay==3?.85:0.;'
})
export const cristal = new THREE.MeshStandardMaterial({ color: '#1b2a2e', roughness: .05, metalness: .1, transparent: true, opacity: .34, side: THREE.DoubleSide, depthWrite: false })
export const luz = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })

const mix = (a: number, b: number, t: number) => a + (b - a) * t, clamp = THREE.MathUtils.clamp, sm = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
/** Malla curva con normales suaves. */
export function malla(nu: number, nv: number, f: (u: number, v: number) => P3, us?: number[], vs?: number[]) {
  const g = new THREE.BufferGeometry(), p: number[] = [], ix: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...f(us ? us[i] : i / nu, vs ? vs[j] : j / nv))
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; ix.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1) }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g
}
const dark = (c: string, k: number) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString()
export interface Piezas { body: THREE.BufferGeometry; glass: THREE.BufferGeometry | null; luces: THREE.BufferGeometry; freno: THREE.BufferGeometry; atras: THREE.BufferGeometry }

/** Funciones de superficie compartidas por chapa, molduras, puertas y luces. */
function forma(f: Ficha) {
  const zf = f.L / 2, W = f.W / 2, kf = f.kf ?? .22, kr = f.kr ?? .16, z = (d: number) => zf - d, A0 = z(f.a0), A1 = z(f.a1), C1 = z(f.c1), C0 = z(f.c0), ZF = zf - kf, ZR = -zf + kr, wr = f.wr ?? W * .74
  const ax = [zf - f.fo, zf - f.fo - f.wb], R = f.r * 1.15
  const hombro = (s: number) => s >= A0 ? mix(f.hn, f.hc, Math.pow(clamp((ZF - s) / (ZF - A0), 0, 1), f.dash === 'ferrari' ? .8 : .52)) : s >= C0 ? mix(f.hb, f.hc, (s - C0) / (A0 - C0)) : mix(f.ht, f.hb, clamp((s - ZR) / Math.max(.01, C0 - ZR), 0, 1))
  const bajo = (s: number) => { for (const a of ax) { const d = Math.abs(s - a); if (d < R) return Math.max(f.gc, f.r + Math.sqrt(R * R - d * d)) } return f.gc + .05 * (sm(ZF - .35, ZF, s) + sm(ZR + .35, ZR, s)) }
  const media = (s: number) => W * (1 - .075 * sm(ZF - .9, ZF, s) - .05 * sm(ZR + .8, ZR, s))
  const lado = (s: number, y: number) => { const q = (y - f.gc) / (hombro(s) - f.gc), e = q < .55 ? (.55 - q) / .55 : (q - .55) / .45, a = ax.reduce((m, c) => Math.max(m, 1 - Math.min(1, Math.abs(s - c) / (R * 1.35))), 0); return media(s) * (1 - (q < .55 ? .05 : .075) * e * e) + .018 * sm(0, 1, a) }
  // el frontal se inclina hacia atrás según sube, y arrastra el final de los costados
  const caeF = (y: number) => .1 * Math.pow(clamp((y - f.gc) / (f.hn - f.gc), 0, 1), 2.2) + .05 * Math.pow(1 - clamp((y - f.gc) / .3, 0, 1), 2), caeR = (y: number) => .06 * Math.pow(clamp((y - f.gc) / (f.ht - f.gc), 0, 1), 2) + .06 * Math.pow(1 - clamp((y - f.gc) / .3, 0, 1), 2)
  const Z = (s: number, y: number) => s - caeF(y) * sm(ZF - .3, ZF, s) + caeR(y) * sm(ZR + .3, ZR, s)
  const S = (s: number, y: number, k: number, o = 0): P3 => [k * (lado(s, y) + o), y, Z(s, y)]
  const F = (u: number, y: number, o = 0): P3 => [u * lado(ZF, y), y, ZF + kf * (1 - Math.abs(u) ** 2.6) - caeF(y) + o], B = (u: number, y: number, o = 0): P3 => [u * lado(ZR, y), y, ZR - kr * (1 - Math.abs(u) ** 2.6) + caeR(y) - o]
  const cor = (s: number) => .035 * (1 - .4 * sm(ZF - .4, ZF, s)), yr = (s: number) => { const m = (A1 + C1) / 2, h = Math.max(.2, (A1 - C1) / 2), q = (s - m) / h; return f.H - (q > 0 ? .055 : .07) * Math.abs(q) ** 2.4 }
  const bw = .13, T = (u: number, v: number): P3 => { const s = mix(C1, A1, v); return [u * wr, yr(s) - .055 * Math.abs(u) ** 3.5, s + (v > .5 ? .09 : -.05) * (1 - u * u) * Math.abs(v * 2 - 1) ** 3] }
  // ventanilla: de la cintura al borde del techo, con un poco de curva
  const G = (s: number, t: number, k: number, o = 0): P3 => { const r = clamp(s, C1, A1), y0 = hombro(s), y1 = yr(r) - .055, x0 = lado(s, y0); return [k * (mix(x0, wr, t) + .035 * Math.sin(Math.PI * t) + o), mix(y0, y1, t), mix(Z(s, y0), r, t)] }
  const PB = (u: number, v: number, o = 0): P3 => { const b: P3 = [u * lado(A0, hombro(A0)), hombro(A0) + cor(A0) * (1 - u * u), A0 + bw * (1 - u * u)], t = T(u, 1); return [mix(b[0], t[0], v) + u * .035 * Math.sin(Math.PI * v), mix(b[1], t[1], v) + o, mix(b[2], t[2], v) + o + .03 * (1 - u * u) * Math.sin(Math.PI * v)] }
  const LU = (u: number, v: number, o = 0): P3 => { const y = hombro(C0), b: P3 = [u * lado(C0, y), y + .02 * (1 - u * u), Z(C0, y) - .06 * (1 - u * u)], t = T(u, 0); return [mix(b[0], t[0], v) + u * .035 * Math.sin(Math.PI * v), mix(b[1], t[1], v) + o, mix(b[2], t[2], v) - o - .03 * (1 - u * u) * Math.sin(Math.PI * v)] }
  return { zf, W, kf, kr, z, A0, A1, C1, C0, ZF, ZR, wr, ax, R, hombro, bajo, lado, Z, S, F, B, cor, yr, T, G, PB, LU, bw }
}
const FM = new Map<Ficha, ReturnType<typeof forma>>()
export const formaDe = (f: Ficha) => { let q = FM.get(f); if (!q) FM.set(f, q = forma(f)); return q }

/** Puesto de conducción: referencia para la cámara interior, el volante y las pantallas. */
export function puesto(f: Ficha) {
  const q = formaDe(f), suelo = f.gc + .06, y = suelo + f.alto, z = q.z(f.asiento), x = f.W * (f.plazas === 3 ? .235 : .215), zd = z + .66, yd = Math.min(q.hombro(q.A0) + .015, y + .5)
  return { x, y, z, suelo, zd, yd, ojo: [x, Math.min(y + .66, f.H - .17), z - .02] as P3, volante: [x, yd - .165, zd - .17] as P3, incl: f.plazas === 3 ? .75 : .42, cuadro: [x, yd - .062, zd + .012] as P3, radio: [0, yd - (f.dash === 'moderno' ? .03 : .15), zd - .004] as P3, wi: q.lado(q.A0, q.hombro(q.A0)) - .06 }
}
const TALLA: Record<Salpicadero, [number, number, number, number]> = { antiguo: [.3, .105, .19, .052], sencillo: [.31, .115, .19, .1], moderno: [.32, .115, .27, .15], lujo: [.33, .12, .22, .11], ferrari: [.33, .115, .19, .055] }
/** Pantallas del cuadro y de la radio: una sola textura, mitad izquierda y mitad derecha. */
export function pantallas(f: Ficha) {
  const p = puesto(f), [cw, ch, rw, rh] = TALLA[f.dash], g = new THREE.BufferGeometry(), pos: number[] = [], uv: number[] = [], ix: number[] = []
  for (const [c, w, h, u0, tl] of [[p.cuadro, cw, ch, 0, .3], [p.radio, rw, rh, .5, .18]] as [P3, number, number, number, number][]) { const o = pos.length / 3; for (const [a, b] of [[1, 0], [-1, 0], [-1, 1], [1, 1]]) { pos.push(c[0] + a * w / 2, c[1] + (b - .5) * h * Math.cos(tl), c[2] - .006 + (b - .5) * h * Math.sin(tl)); uv.push(u0 + (a > 0 ? .002 : .498), b) } ix.push(o, o + 1, o + 2, o, o + 2, o + 3) }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g
}
export function volante(f: Ficha) {
  const g = new Geo(), R = f.plazas === 3 ? .2 : f.dash === 'antiguo' ? .195 : .18; g.layer = MATE; g.add(new THREE.TorusGeometry(R, .0135, 8, 36), f.dash === 'ferrari' ? '#17130f' : '#17181a'); const n = f.volante, M = new THREE.Matrix4()
  for (let i = 0; i < n; i++) { const a = n === 2 ? (i ? Math.PI + .2 : -.2) : n === 3 ? [0, Math.PI, -Math.PI / 2][i] : [.25, Math.PI - .25, -.7, Math.PI + .7][i]; g.layer = f.dash === 'ferrari' ? CROMO : MATE; g.add(new THREE.BoxGeometry(R - .02, .026, .008), f.dash === 'ferrari' ? '#8f9396' : f.dash === 'lujo' ? '#6b6e72' : '#232528', M.makeRotationZ(a).multiply(new THREE.Matrix4().makeTranslation(R / 2 + .01, 0, .008)).clone()) }
  g.layer = MATE; g.add(new THREE.CylinderGeometry(f.dash === 'ferrari' ? .035 : .062, f.dash === 'ferrari' ? .035 : .068, .03, 20), '#1e2022', new THREE.Matrix4().makeRotationX(Math.PI / 2)); if (f.dash === 'moderno' || f.dash === 'lujo') for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.box(.012, .008, .004, s * .095, (i - 1) * .012, -.006, '#c8ccd0')
  return g.build()
}

/** Rueda con neumático redondeado y llanta de radios, centrada en el origen. */
export function rueda(g: Geo, f: Ficha, m: THREE.Matrix4, s: number, det: boolean) {
  const r = f.r, w = f.plazas === 3 ? .2 : f.dash === 'ferrari' ? .25 : .19, ri = r * (f.tapacubos ? .64 : .7), ry = new THREE.Matrix4().makeRotationZ(-Math.PI / 2 * s), k = det ? 26 : 12, add = (q: THREE.BufferGeometry, c: string) => g.add(q, c, m.clone().multiply(ry))
  g.layer = MATE; add(new THREE.LatheGeometry((det ? [[ri, -w / 2 + .012], [r * .93, -w / 2], [r, -w * .32], [r, w * .32], [r * .93, w / 2], [ri, w / 2 - .012]] : [[ri, -w / 2], [r, -w * .4], [r, w * .4], [ri, w / 2]]).map(q => new THREE.Vector2(q[0], q[1])), k), '#17181a')
  if (!det) { g.layer = CROMO; add(new THREE.CylinderGeometry(ri, ri, .01, 12).translate(0, w / 2 - .025, 0), f.tapacubos ? '#9a9fa3' : '#b4b8bc'); return }
  g.layer = MATE; add(new THREE.CylinderGeometry(ri, ri, .01, k).translate(0, w / 2 - .085, 0), '#0f1012'); g.layer = CROMO; add(new THREE.CylinderGeometry(ri, ri * .97, .07, k, 1, true).translate(0, w / 2 - .045, 0), '#8c9195')
  if (f.tapacubos) { add(new THREE.LatheGeometry([[0, .012], [ri * .3, .012], [ri * .75, 0], [ri, -.012]].map(q => new THREE.Vector2(q[0], q[1] + w / 2 - .02)), k), '#9ba0a4'); g.layer = MATE; for (let i = 0; i < f.llanta; i++) { const a = i / f.llanta * Math.PI * 2; add(new THREE.BoxGeometry(.035, .012, .02).translate(ri * .72, w / 2 - .018, 0).applyMatrix4(new THREE.Matrix4().makeRotationY(a)), '#24272a') } }
  else { for (let i = 0; i < f.llanta; i++) { const a = i / f.llanta * Math.PI * 2, q = new THREE.CylinderGeometry(ri * (f.llanta > 6 ? .07 : .12), ri * (f.llanta > 6 ? .1 : .2), ri * .86, 4).rotateY(Math.PI / 4).rotateZ(-Math.PI / 2).scale(1, .35, 1).translate(ri * .52, w / 2 - .03, 0).applyMatrix4(new THREE.Matrix4().makeRotationY(a)); add(q, f.dash === 'moderno' && f.llanta === 5 ? '#5b5f63' : '#c3c7ca') } add(new THREE.CylinderGeometry(ri * .17, ri * .2, .03, 14).translate(0, w / 2 - .028, 0), '#8f9498') }
}
/** Tira con volumen entre dos puntos: montantes, asideros y barras. */
function tira(g: Geo, a: P3, b: P3, w: number, t: number, c: string) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(), Y = d.normalize(), X = new THREE.Vector3(1, 0, 0).addScaledVector(Y, -Y.x).normalize(), Zz = new THREE.Vector3().crossVectors(X, Y); g.add(new THREE.BoxGeometry(t, l, w), c, new THREE.Matrix4().makeBasis(X, Y, Zz).setPosition(A.add(B).multiplyScalar(.5))) }

export function construir(f: Ficha, color: string, o: { det: boolean; wheels: boolean; livery: string }): Piezas {
  const q = formaDe(f), g = new Geo(), v = new Geo(), l = new Geo(), fr = new Geo(), at = new Geo(), D = o.det, { ZF, ZR, A0, A1, C0, C1, S, F, B, G, T, PB, LU, hombro, bajo, lado, Z, cor } = q, negro = '#1a1c1e', plast = f.parachoques ? '#3a3d40' : negro
  const chrom = f.dash === 'lujo' ? CROMO : MATE, nx = D ? 12 : 5
  // costados, con el corte de los pasos de rueda
  const zs: number[] = []; { const base = D ? 30 : 11; for (let i = 0; i <= base; i++) zs.push(mix(ZR, ZF, i / base)); for (const a of q.ax) { const n = D ? 14 : 5; for (let i = 0; i <= n; i++) zs.push(a + q.R * -Math.cos(Math.PI * i / n) * .9999); zs.push(a - q.R - .001, a + q.R + .001) } zs.push(A0, C0) }
  const Zs = [ZR, ...zs.filter(s => s > ZR + .0008 && s < ZF - .0008), ZF].sort((a, b) => a - b).filter((s, i, l) => !i || s === ZF || s - l[i - 1] > .0008).filter((s, i, l) => i === l.length - 1 || l[i + 1] - s > .0008), ny = D ? 9 : 4
  g.layer = PINTURA; for (const k of [1, -1]) g.add(malla(Zs.length - 1, ny, (s, t) => S(s, mix(bajo(s), hombro(s), t), k), Zs), color)
  // capó, maletero, frontal, zaga y techo
  const us = Array.from({ length: nx + 1 }, (_, i) => { const u = i / nx * 2 - 1; return Math.sign(u) * Math.abs(u) ** .8 })
  g.add(malla(nx, D ? 10 : 3, (u, t) => { const s = mix(A0, ZF, t), y = hombro(s), e = 1 - Math.abs(u) ** 2.6; return [u * lado(s, y), y + cor(s) * (1 - u * u) - (D ? .012 * Math.exp(-(((Math.abs(u) - .62) / .07) ** 2)) * (1 - t) * t * 3 : 0), Z(s, y) + q.bw * (1 - u * u) * (1 - t) + q.kf * e * t] }, us), color)
  g.add(malla(nx, D ? 5 : 2, (u, t) => { const s = mix(C0, ZR, t), y = hombro(s), e = 1 - Math.abs(u) ** 2.6; return [u * lado(s, y), y + .02 * (1 - u * u), Z(s, y) - .06 * (1 - u * u) * (1 - t) - q.kr * e * t] }, us), color)
  const cara = (P: typeof F, top: number, k: number) => g.add(malla(nx, D ? 9 : 4, (u, t) => { const y = mix(f.gc + .05, top, t), p = P(u, y); p[1] += k * (1 - u * u) * t; return p }, us), color); cara(F, f.hn, cor(ZF)); cara(B, f.ht, .02)
  g.add(malla(nx, D ? 8 : 3, (u, t) => T(u, t), us), color)
  // parches que siguen la chapa
  type M = Geo; const pF = (m: M, c: string, la: number, u0: number, u1: number, y0: number, y1: number, e = .006, P = F, sk = 0) => { m.layer = la; m.add(malla(Math.max(D ? 4 : 2, Math.ceil(Math.abs(u1 - u0) * (D ? 9 : 4))), 1, (u, t) => P(mix(u0, u1, u), mix(y0, y1, t) + sk * u, e + (Math.abs(u1 - u0) > .7 ? .006 : 0))), c) }, both = (fn: (k: number) => void) => { fn(1); fn(-1) }
  const banda = (y0: number, y1: number, c: string, la: number, e = .006, s0 = ZR, s1 = ZF) => { g.layer = la; both(k => { const L = Zs.filter(s => s > s0 && s < s1); L.unshift(s0); L.push(s1); let run: number[] = []; const out = () => { if (run.length > 1) g.add(malla(run.length - 1, 1, (s, t) => S(s, mix(Math.max(y0, bajo(s)), y1, t), k, e), run), c); run = [] }; for (const s of L) if (bajo(s) < y1 - .01) run.push(s); else out(); out() }) }
  if (f.parachoques) { for (const P of [F, B]) pF(g, plast, MATE, -1, 1, f.gc + .06, f.gc + .29, .035, P); banda(f.gc + .06, f.gc + .29, plast, MATE, .012, q.ax[0] + q.R, ZF); banda(f.gc + .06, f.gc + .29, plast, MATE, .012, ZR, q.ax[1] - q.R) } else pF(g, negro, MATE, -.8, .8, f.gc + .05, f.gc + .12, .006, B)
  if (f.moldura) banda(mix(f.gc, f.hc, .5), mix(f.gc, f.hc, .5) + .055, f.dash === 'antiguo' || f.plazas === 3 ? '#2c2f31' : dark(color, .8), MATE, .014, q.ax[1] + q.R, q.ax[0] - q.R); banda(f.gc, f.gc + .07, negro, MATE, .004, q.ax[1] + q.R, q.ax[0] - q.R)
  if (f.dash === 'ferrari') for (let i = 0; i < 5; i++) banda(.36 + i * .075, .378 + i * .075, dark(color, .55), PINTURA, .02, q.ax[1] + q.R * .9, q.ax[0] - q.R - .35)
  if (o.livery === 'ambulancia') { banda(mix(f.gc, f.hc, .3), mix(f.gc, f.hc, .55), '#f07a1f', PINTURA, .008); banda(mix(f.gc, f.hc, .6), mix(f.gc, f.hc, .68), '#1d3f8f', PINTURA, .008); pF(g, '#f07a1f', PINTURA, -.75, .75, f.hn - .02, f.hn, .008) }
  if (o.livery === 'police') { banda(mix(f.gc, f.hc, .42), mix(f.gc, f.hc, .68), '#1d3f8f', PINTURA, .008); pF(g, '#1d3f8f', PINTURA, -.75, .75, f.hn - .02, f.hn, .008); pF(g, '#1d3f8f', PINTURA, -.95, .95, f.ht - .16, f.ht - .06, .008, B) }
  // luces
  const hn = f.hn, lamp = (P: typeof F, m: Geo | null, c: string, u0: number, u1: number, y0: number, y1: number, k = 0) => both(s => { pF(g, c, OPTICA, s * u0, s * u1, y0, y1, .007, P, k * 1); if (m) pF(m, c, 0, s * mix(u0, u1, .1), s * mix(u0, u1, .9), mix(y0, y1, .15), mix(y0, y1, .85), .013, P, k) })
  if (f.faro === 'cuadrado') { lamp(F, l, '#eef0ea', .58, .9, hn - .17, hn - .03); both(s => pF(g, '#e08a2a', OPTICA, s * .905, s * .995, hn - .17, hn - .03, .007)); pF(g, '#26292b', MATE, -.55, .55, hn - .16, hn - .04) }
  if (f.faro === 'gota') { both(s => pF(g, '#30363a', NEGRO, s * .52, s * .985, hn - .16, hn - .005, .005, F, .02)); lamp(F, l, '#f3f5f2', .6, .92, hn - .13, hn - .03, .02); pF(g, '#202325', MATE, -.42, .42, hn - .13, hn - .045); g.layer = chrom; pF(g, f.dash === 'lujo' ? '#c9cdd0' : '#2c3033', chrom, -.42, .42, hn - .095, hn - .08, .012); pF(g, negro, MATE, -.6, .6, f.gc + .1, f.gc + .24) }
  if (f.faro === 'fino') { both(s => pF(g, '#23282b', NEGRO, s * .5, s * .99, hn - .13, hn - .01, .005, F, .02)); lamp(F, l, '#f5f8ff', .56, .95, hn - .115, hn - .085, .02); lamp(F, null, '#dfe6ea', .66, .82, hn - .075, hn - .03, .02); pF(g, '#17191b', MATE, -.5, .5, hn - .16, hn - .02); if (f.dash === 'lujo') for (let i = 0; i < 3; i++) pF(g, '#c4c8cb', CROMO, -.49, .49, hn - .14 + i * .045, hn - .13 + i * .045, .013); else { pF(g, '#8c2f22', CROMO, -.5, .5, hn - .165, hn - .158, .012) } pF(g, negro, MATE, -.75, .75, f.gc + .09, f.gc + .25); both(s => pF(g, '#2b2f32', MATE, s * .78, s * .95, f.gc + .1, f.gc + .24)) }
  if (f.faro === 'oculto') { both(s => { pF(g, dark(color, .8), PINTURA, s * .5, s * .505, hn - .1, hn, .008); pF(g, '#e9ebe4', OPTICA, s * .62, s * .8, hn - .2, hn - .14); pF(g, '#e08a2a', OPTICA, s * .82, s * .97, hn - .2, hn - .14); pF(l, '#fff4d8', 0, s * .62, s * .8, hn - .2, hn - .14, .013) }); pF(g, '#111214', MATE, -.55, .55, hn - .24, hn - .12); for (let i = 0; i < 3; i++) pF(g, '#2a2c2e', MATE, -.54, .54, hn - .22 + i * .035, hn - .213 + i * .035, .012) }
  const ht = f.ht, rojo = '#8e1016'
  if (f.piloto === 'franja') { lamp(B, fr, rojo, .62, .97, ht - .27, ht - .12); lamp(B, null, '#e08a2a', .5, .61, ht - .27, ht - .12); lamp(B, at, '#eeeeee', .4, .49, ht - .27, ht - .12) }
  if (f.piloto === 'gota') { lamp(B, fr, rojo, .62, .99, ht - .25, ht - .06, .02); lamp(B, at, '#eeeeee', .55, .61, ht - .22, ht - .1) }
  if (f.piloto === 'vertical') { lamp(B, fr, rojo, .86, .995, ht - .42, ht - .1); lamp(B, at, '#eeeeee', .86, .995, ht - .5, ht - .43); both(k => { g.layer = OPTICA; const a = G(C0 + .02, .02, k), b = G(C1 + .05, .45, k); tira(g, [a[0], a[1], a[2] - .05], [b[0], b[1], b[2] - .05], .03, .08, rojo) }) }
  if (f.piloto === 'rejilla') { lamp(B, fr, rojo, .55, .97, ht - .24, ht - .08); lamp(B, at, '#eeeeee', .46, .54, ht - .24, ht - .08); for (let i = 0; i < 6; i++) pF(g, '#17181a', MATE, -.98, .98, ht - .27 + i * .04, ht - .258 + i * .04, .02, B) }
  for (const [P, y] of [[F, f.gc + .2], [B, f.piloto === 'franja' || f.piloto === 'rejilla' ? f.gc + .32 : ht - .24]] as [typeof F, number][]) { pF(g, '#f3f3ee', MATE, -.26 / f.W * 2, .26 / f.W * 2, y, y + .11, f.parachoques && P === F ? .046 : .016, P); if (D) { pF(g, '#27449c', MATE, -.26 / f.W * 2 * (P === F ? 1 : -1), -.22 / f.W * 2 * (P === F ? 1 : -1), y, y + .11, f.parachoques && P === F ? .05 : .02, P); for (let i = 0; i < 7; i++) if (i !== 4) { const c = (-.17 + i * .06) / f.W * 2; pF(g, '#22252a', MATE, c - .018, c + .018, y + .03, y + .085, f.parachoques && P === F ? .05 : .02, P) } } }
  // montantes, cristales y paneles ciegos
  const cg = f.ciego === undefined ? -99 : q.z(f.ciego), pil = [A0, ...f.pil.map(q.z), C0]
  both(k => {
    for (let i = 0; i + 1 < pil.length; i++) { const a = pil[i], b = pil[i + 1], solid = (a + b) / 2 < cg, n = D ? 8 : 3, gm = malla(n, D ? 5 : 2, (u, t) => G(mix(a, b, u), t, k)); if (solid) { g.layer = PINTURA; g.add(gm, color) } else if (D) v.add(gm, '#fff'); else { g.layer = NEGRO; g.add(gm, '#20292d') } }
    // los montantes son franjas de la propia superficie, a ambos lados de la arista, con guarnecido por dentro
    const wc = f.ciego !== undefined ? .1 : f.c0 - f.c1 > .55 ? .34 : .2, n = D ? 8 : 3, franja = (e: number, c: string, la: number) => { g.layer = la; g.add(malla(2, n, (u, t) => { const p = G(A0, t, k, e); p[2] -= (.075 + (e < 0 ? .015 : 0)) * u; return p }), c); g.add(malla(2, n, (u, t) => { const p = G(C0, t, k, e); p[2] += (wc + (e < 0 ? .015 : 0)) * u; return p }), c); g.add(malla(1, n, (u, t) => PB(k * mix(1, .945, u), t, e)), c); g.add(malla(1, n, (u, t) => LU(k * mix(1, .93, u), t, e)), c) }
    franja(.004, color, PINTURA); if (D) franja(-.022, f.dash === 'ferrari' || f.aleron ? '#26272a' : '#a9a69d', MATE)
    g.layer = MATE; for (const s of pil.slice(1, -1)) tira(g, G(s, 0, k, -.004), G(s, 1, k, -.004), .085, .03, '#17191b')
    // marco del techo
    g.layer = f.bar ? CROMO : MATE; if (D) for (let i = 0; i < 6; i++) { const p = T(k, i / 6), r = T(k, (i + 1) / 6); tira(g, [p[0] - k * .02, p[1] + (f.bar ? .05 : .012), p[2]], [r[0] - k * .02, r[1] + (f.bar ? .05 : .012), r[2]], .02, .02, f.bar ? '#a4a8ab' : '#222426') }
    // junta inferior de las ventanillas, puertas, tiradores y retrovisor
    if (D) { g.layer = MATE; const w = pil.filter(s => s > cg); g.add(malla(10, 1, (u, t) => S(mix(A0, w[w.length - 1], u), hombro(mix(A0, w[w.length - 1], u)) - .018 * t, k, .005)), f.dash === 'lujo' ? '#aeb2b5' : '#1b1d1f')
      const doors = f.plazas ? [A0 + .02, q.z(f.pil[0])] : [A0 + .02, ...f.pil.map(q.z).filter(s => s > q.ax[1] + q.R * .2)]; if (f.piloto === 'vertical' && f.plazas === 3) doors.push(q.z(f.pil[0]) - 1.05)
      for (const s of doors) g.add(malla(1, 7, (u, t) => S(s + (u - .5) * .009, mix(Math.max(f.gc + .08, bajo(s)), hombro(s) - .02, t), k, .003)), '#141516')
      g.layer = f.dash === 'antiguo' || f.plazas ? MATE : PINTURA; for (const s of doors.slice(1)) { const y = hombro(s) - .13, p = S(s + .14, y, k, .012); g.box(.022, .028, .15, p[0], p[1], p[2], f.dash === 'antiguo' || f.plazas ? '#1c1e20' : dark(color, .9)) } }
    const e = G(A0 - .22, .06, k); g.layer = f.dash === 'antiguo' || f.plazas === 3 ? MATE : PINTURA; g.add(new THREE.SphereGeometry(1, D ? 12 : 6, D ? 8 : 4), f.dash === 'antiguo' || f.plazas === 3 ? '#1e2022' : color, new THREE.Matrix4().makeScale(.095, f.plazas === 3 ? .12 : .068, .055).setPosition(e[0] + k * .1, e[1] + .04, e[2])); g.layer = CROMO; g.add(new THREE.CylinderGeometry(1, 1, 1, D ? 16 : 6), '#9fb0b8', new THREE.Matrix4().makeRotationX(Math.PI / 2).premultiply(new THREE.Matrix4().makeScale(.08, f.plazas === 3 ? .1 : .055, .02)).setPosition(e[0] + k * .1, e[1] + .04, e[2] - .05))
  })
  { const w = (P: typeof PB, dkc: string) => { const m = malla(D ? 10 : 4, D ? 6 : 2, (u, t) => P(u * 2 - 1, t)); if (D) v.add(m, '#fff'); else { g.layer = NEGRO; g.add(m, dkc) } }; w(PB, '#263136'); if (f.ciego !== undefined && f.plazas === 3) { g.layer = PINTURA; g.add(malla(6, 4, (u, t) => LU(u * 2 - 1, t)), color); g.layer = NEGRO; for (const k of [-1, 1]) g.add(malla(2, 2, (u, t) => LU(k * mix(.14, .74, u), mix(.12, .78, t), .008)), '#1c2529') } else w(LU, '#1f282c') }
  if (D) { g.layer = MATE; g.add(malla(10, 1, (u, t) => { const p = PB(u * 2 - 1, t * .045, .003); return p }), '#101113'); for (const [a, b] of [[.75, .08], [-.05, -.68]]) { const p = PB(a, .02, .012), r = PB(b, .1, .014); tira(g, p, r, .016, .012, '#141516') } g.cyl(.004, .003, .32, f.wr ? 0 : q.wr * .1, f.H + .13, f.c1 - f.a1 > 1 ? C1 + .15 : C1, '#1a1b1d', 5, 0, -.7) }
  if (f.aleron) { g.layer = PINTURA; g.add(malla(8, 2, (u, t) => { const p = T(u * 2 - 1, 0); return [p[0] * .97, p[1] + .004 - t * .012, p[2] - t * .17] }), color) }
  // bajos y huecos de rueda
  g.layer = MATE; g.box(f.W * .86, .06, ZF - ZR, 0, f.gc + .06, (ZF + ZR) / 2, '#0e0f10'); for (const a of q.ax) for (const k of [-1, 1]) { g.add(new THREE.CylinderGeometry(q.R * .99, q.R * .99, .2, D ? 16 : 8, 1, true, 0, Math.PI), '#0c0d0e', new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(k * (f.W / 2 - .235), f.r, a)); g.box(.02, q.R * 1.2, q.R * 2, k * (f.W / 2 - .32), f.r + q.R * .4, a, '#0c0d0e') }
  if (D) { g.layer = CROMO; for (const x of f.dash === 'ferrari' ? [.5, .42, -.42, -.5] : f.aleron ? [.45, -.45] : [.45]) g.cyl(.03, .03, .1, x, f.gc + .06, -q.zf + .05, '#84888b', 10, 0, Math.PI / 2) }
  if (o.wheels) for (const a of q.ax) for (const k of [1, -1]) rueda(g, f, new THREE.Matrix4().makeTranslation(k * (f.W / 2 - .115), f.r, a), k, D)
  if (o.livery) { g.layer = OPTICA; const y = f.H + .06, z = (A1 + C1) / 2 + .35; g.box(1.05, .09, .24, 0, y, z, '#2b62ff'); g.layer = MATE; g.box(.3, .1, .25, 0, y, z, '#e9eaec') }
  if (D) interior(f, g, color)
  const none = (m: Geo) => m.n ? m.build() : new THREE.BufferGeometry()
  return { body: g.build(), glass: v.n ? v.build() : null, luces: l.n ? (() => { pF(l, '#8f1114', 0, .7, .95, ht - .2, ht - .13, .014, B); pF(l, '#8f1114', 0, -.7, -.95, ht - .2, ht - .13, .014, B); return l.build() })() : none(l), freno: none(fr), atras: none(at) }
}

/** Habitáculo: salpicadero, consola, radio, asientos, paneles de puerta y techo, según el tipo de coche. */
function interior(f: Ficha, g: Geo, color: string) {
  const q = formaDe(f), p = puesto(f), { hombro, lado } = q, I = f.int, dk = dark(I, .62), wi = p.wi, zt = f.plazas ? (f.plazas === 3 ? q.z(f.pil[0]) + .02 : p.z - .42) : q.C0 + .03, zdf = q.A0 + .05
  const M = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s: P3 = [1, 1, 1]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(...s)), bol = (w: number, h: number, d: number, c: string, m: THREE.Matrix4, r = .3) => { const b = new THREE.SphereGeometry(1, 14, 10), a = b.getAttribute('position'); for (let i = 0; i < a.count; i++) { const e = (n: number) => Math.sign(n) * Math.abs(n) ** r; a.setXYZ(i, e(a.getX(i)) * w / 2, e(a.getY(i)) * h / 2, e(a.getZ(i)) * d / 2) } b.computeVertexNormals(); g.add(b, c, m) }
  g.layer = TELA; g.box(f.W * .94, .02, zdf - zt + .1, 0, p.suelo + .01, (zdf + zt) / 2, dark(I, .5))
  // puertas, forro del techo y mamparas
  const doorEnd = Math.max(zt, q.C0 + .02); for (const k of [1, -1]) { g.layer = MATE; g.add(malla(10, 5, (u, t) => { const s = mix(zdf, doorEnd, u), y = mix(Math.max(p.suelo, q.bajo(s) + .03), hombro(s) - .004, t); return [k * (lado(s, Math.max(y, f.gc + .1)) - .055 + .02 * t - .035 * Math.exp(-(((t - .62) / .09) ** 2))), y, s] }), I); g.layer = TELA; g.add(malla(4, 1, (u, t) => { const s = mix(p.z + .42, p.z - .25, u); return [k * (lado(s, hombro(s) - .15) - .088), mix(hombro(s) - .27, hombro(s) - .07, t), s] }), f.seat); g.layer = CROMO; g.box(.018, .02, .1, k * (lado(p.z, hombro(p.z)) - .1), hombro(p.z) - .1, p.z + .3, '#9ea3a6'); g.layer = MATE; if (f.dash === 'antiguo' || f.plazas === 3) g.cyl(.012, .012, .09, k * (lado(p.z, hombro(p.z)) - .12), hombro(p.z) - .24, p.z + .22, '#1c1d1f', 7, 0, Math.PI / 2.4) }
  g.layer = TELA; g.add(malla(8, 5, (u, t) => { const v = q.T((u * 2 - 1) * .97, t); v[1] -= f.dash === 'ferrari' ? .05 : .03; return v }), f.dash === 'ferrari' ? '#2a2623' : f.aleron ? '#2a2b2d' : '#b9b6ad')
  for (const s of [1, -1]) { const v = q.PB(s * .42, .97, -.02); g.layer = MATE; g.box(.32, .1, .012, v[0], v[1] - .012, v[2] - .1, f.dash === 'ferrari' ? '#2a2623' : '#a9a69d', 0, 0, 1.38) } { const v = q.PB(0, .84, -.03); g.box(.2, .06, .03, v[0], v[1], v[2] - .07, '#17181a'); g.layer = CROMO; g.box(.185, .048, .004, v[0], v[1], v[2] - .088, '#8b9aa1') }
  if (f.plazas === 3) { g.layer = MATE; const v = hombro(zt); g.box(wi * 2, v - p.suelo, .03, 0, (v + p.suelo) / 2, zt, '#8d9093'); g.box(q.wr * 2 + .16, f.H - v - .06, .03, 0, (f.H + v) / 2 - .03, zt, '#8d9093') }
  // salpicadero: perfil barrido a lo ancho con visera sobre el cuadro
  const y = p.yd, zd = p.zd, visera = (x: number) => Math.exp(-(((x - p.x) / .2) ** 4)), old = f.dash === 'antiguo', prof: [number, number][] = old ? [[zdf + .1, y + .01], [zd + .06, y + .005], [zd + .015, y - .01], [zd + .02, y - .14], [zd - .03, y - .17], [zd - .01, y - .3], [zd + .12, y - .4]] : f.dash === 'moderno' ? [[zdf + .1, y - .01], [zd + .1, y - .02], [zd + .03, y - .05], [zd + .015, y - .1], [zd - .03, y - .15], [zd + .01, y - .26], [zd + .14, y - .4]] : [[zdf + .1, y - .005], [zd + .08, y + .005], [zd + .01, y - .03], [zd + .012, y - .15], [zd - .015, y - .2], [zd + .02, y - .32], [zd + .13, y - .42]]
  g.layer = MATE; g.add(malla(28, prof.length - 1, (u, t) => { const x = (u * 2 - 1) * wi, i = Math.round(t * (prof.length - 1)), [z, h] = prof[i], v = visera(x); return [x, h + (i === 1 ? .045 * v : i === 2 ? .05 * v : 0), z + (i === 2 ? -.012 * v : i === 3 ? .02 * v : 0) + .05 * (x / wi) ** 2 * (i > 0 ? 1 : 0)] }), I)
  const [cw, ch, rw, rh] = TALLA[f.dash], quad = (x: number, yy: number, z: number, w: number, h: number, c: string, la: number, d = .012, rx = 0) => { g.layer = la; g.add(new THREE.BoxGeometry(w, h, d), c, M(x, yy, z, rx)) }
  quad(p.cuadro[0], p.cuadro[1], p.cuadro[2] + .008, cw + .03, ch + .02, '#0d0e0f', MATE, .02, .3); quad(p.radio[0], p.radio[1], p.radio[2] + .008, rw + .024, rh + .024, f.dash === 'moderno' ? '#0b0c0d' : '#1a1b1d', f.dash === 'moderno' ? NEGRO : MATE, .02, .18)
  if (f.dash === 'lujo') for (const [a, b] of [[-wi + .04, -.13], [.13, p.x - .19]] as const) { g.layer = NEGRO; g.add(malla(6, 1, (u, t) => { const x = mix(a, b, u); return [x, mix(y - .13, y - .075, t), zd - .006 + .05 * (x / wi) ** 2] }), f.acc) } else if (!old) { g.layer = MATE; g.add(malla(8, 1, (u, t) => { const x = mix(-wi + .05, -.17, u); return [x, mix(y - .125, y - .1, t), zd - .012 + .05 * (x / wi) ** 2] }), f.acc) }
  // consola: mandos de clima, ventilación, palanca y freno de mano
  const cy = p.radio[1] - rh / 2; g.layer = MATE; const conT = f.plazas === 3 ? .26 : p.y + .06 - p.suelo; if (f.plazas !== 3) { g.box(.23, cy - p.suelo + .1, .16, 0, (cy + p.suelo) / 2 + .02, zd + .09, dk); g.box(.19, conT, zd - p.z + .2, 0, p.suelo + conT / 2, (zd + p.z) / 2 - .06, dk) } else g.box(.34, cy - p.suelo - .22, .2, 0, (cy + p.suelo) / 2 + .13, zd + .1, dk)
  for (let i = -1; i < 2; i++) { g.add(new THREE.CylinderGeometry(.018, .02, .02, 14), i || old ? '#0f1011' : f.acc, M(i * .062, cy - .055, zd - .004, Math.PI / 2 - .18)); g.layer = CROMO; g.box(.003, .014, .004, i * .062, cy - .05, zd - .018, '#e8eaec'); g.layer = MATE }
  for (const x of [-.055, .055]) quad(x, f.dash === 'moderno' ? cy - .1 : p.radio[1] + rh / 2 + .038, zd - .001, .09, .042, '#0c0d0e', MATE, .014, .18); for (const k of [1, -1]) { g.add(new THREE.CylinderGeometry(.034, .034, .014, 16), '#0c0d0e', M(k * (wi - .085), y - .075, zd + .035, Math.PI / 2 - .2)); if (f.dash === 'lujo' || f.dash === 'ferrari' || f.dash === 'moderno') { g.layer = CROMO; g.add(new THREE.TorusGeometry(.035, .003, 5, 18), '#a7abae', M(k * (wi - .085), y - .075, zd + .027)); g.layer = MATE } }
  quad(-p.x, y - .24, zd - .012, .36, .12, dk, MATE, .012, .1)
  const lx = 0, ly = f.plazas === 3 ? cy - .16 : p.suelo + conT, lz = f.plazas === 3 ? zd - .06 : zd - .28; g.layer = f.dash === 'ferrari' ? CROMO : MATE; if (f.dash === 'ferrari') { g.box(.1, .006, .13, 0, ly + .003, lz, '#b9bdc0'); g.layer = MATE; for (const x of [-.028, 0, .028]) g.box(.006, .008, .1, x, ly + .004, lz, '#0c0c0d'); g.box(.06, .008, .006, 0, ly + .004, lz, '#0c0c0d') } else g.add(new THREE.ConeGeometry(.045, .07, 10), '#141516', M(lx, ly + .035, lz)); g.layer = CROMO; g.cyl(.006, .006, .13, lx, ly + .09, lz, '#9fa3a6', 7, 0, f.plazas === 3 ? -.5 : .1); g.layer = MATE; g.ball(.024, lx, ly + .16, f.plazas === 3 ? lz - .035 : lz + .005, '#121314', 1, 1.15, 1, 0, 2); if (f.plazas !== 3) { g.box(.028, .028, .2, .05, ly + .06, p.z - .02, '#141516', 0, 0, .25) }
  // pedales, columna y palancas
  for (const [x, w] of [[-.1, .05], [.02, .06], [.12, .06]]) g.box(w, .07, .012, p.x + x, p.suelo + .14, zd + .1, '#26282a', 0, 0, .5); { const [vx, vy, vz] = p.volante; tira(g, [vx, vy, vz + .02], [vx, vy - .07, vz + .22], .07, .07, dk); g.box(.2, .012, .014, vx, vy + .01, vz + .05, '#121314') }
  // asientos
  const sport = f.aleron || f.dash === 'ferrari', silla = (x: number, z: number, w: number, c = f.seat) => { g.layer = TELA; bol(w, .15, .5, c, M(x, p.y - .06, z + .07, -.1)); const h = f.plazas === 3 ? .66 : .62, b = M(x, p.y + h / 2 - .02, z - .2, -.24); bol(w * .98, h, .15, c, b); for (const k of [1, -1]) { bol(.09, h * .72, .2, sport ? f.acc : dark(c, .8), M(x + k * (w / 2 - .035), p.y + h * .42, z - .15, -.24)); bol(.085, .13, .46, sport ? f.acc : dark(c, .8), M(x + k * (w / 2 - .035), p.y - .03, z + .07, -.1)) } bol(w * .56, .16, .1, dark(c, .85), M(x, p.y + h + .08, z - .31, -.16)); if (f.dash === 'ferrari' || f.dash === 'lujo') for (let i = 0; i < 5; i++) { g.layer = MATE; g.box(w * .62, .006, .004, x, p.y + .12 + i * .085, z - .12 - i * .021, dark(c, .55)) } g.layer = MATE; g.box(w * .8, p.y - .12 - p.suelo, .4, x, (p.y - .12 + p.suelo) / 2, z + .05, '#121314') }
  if (f.plazas === 3) { silla(p.x, p.z, .5); silla(-p.x - .06, p.z, .44); silla(-.06, p.z, .4) } else { silla(p.x, p.z, .5); silla(-p.x, p.z, .5) }
  if (!f.plazas) { const z2 = Math.max(q.C0 + .3, p.z - .84), w2 = wi * 1.82; g.layer = TELA; bol(w2, .16, .48, f.seat, M(0, p.y - .04, z2 + .06, -.08), .18); bol(w2, .56, .15, f.seat, M(0, p.y + .24, z2 - .2, -.28), .18); for (const x of [-.4, .4]) bol(.24, .13, .08, dark(f.seat, .85), M(x, p.y + .58, z2 - .31, -.2)); g.layer = MATE; const y2 = hombro(q.C0 + .05) - .05; if (z2 - .3 > q.C0 + .02) g.box(w2, .015, z2 - .3 - q.C0, 0, y2, (z2 - .3 + q.C0) / 2, dk) }
  if (f.dash === 'ferrari') { g.layer = TELA; g.box(wi * 2, .5, .03, 0, p.y + .16, zt, dark(I, .8)) } void color
}

/** Persona al volante de los coches que circulan: figura ligera, se ve a través del cristal. */
export function conductor(f: Ficha, n: number, poli: boolean) {
  const g = new Geo(), p = puesto(f), P = ['#d9a47e', '#b87d55', '#7a4a2f', '#e5b896'][n % 4], R = poli ? '#1d2f5c' : ['#a83a3a', '#d8d4c8', '#3f5f7f', '#4f6b4a', '#c08a3a', '#2b2d33'][n % 6], H = ['#1c1613', '#4a2f20', '#8d8a86', '#a3733f'][(n * 7) % 4], [x, y, z] = [p.x, p.y, p.z], S = (rx: number, ry: number, rz: number, a: number, b: number, c: number, col: string, t = 0) => g.add(new THREE.SphereGeometry(1, 10, 8), col, new THREE.Matrix4().makeRotationX(t).scale(new THREE.Vector3(rx, ry, rz)).setPosition(a, b, c))
  g.layer = TELA; S(.2, .31, .125, x, y + .25, z - .09, R, -.2); const hy = Math.min(y + .69, f.H - .19); S(.05, .08, .05, x, hy - .13, z - .1, P); S(.078, .115, .095, x, hy, z - .06, P); S(.088, .1, .1, x, hy + .035, z - .085, poli ? '#141c33' : H); if (n % 2 && !poli) S(.085, .15, .05, x, hy - .05, z - .14, H)
  const v = p.volante; for (const k of [1, -1]) { const h: P3 = [x + k * .16, y + .43, z - .1], c: P3 = [x + k * .24, y + .2, z + .08], m: P3 = [v[0] + k * .16, v[1] + .03, v[2] - .02]; tira(g, h, c, .085, .085, R); tira(g, c, m, .07, .07, n % 3 ? R : P); S(.04, .045, .045, ...m, P) } for (const k of [1, -1]) tira(g, [x + k * .09, y + .07, z], [x + k * .1, y + .1, z + .42], .13, .13, '#2a3346')
  return g.build()
}

const EU = { kf: .24, kr: .15 }
/** Fichas de los modelos, con medidas aproximadas a las reales. */
export const FICHAS: Record<string, Ficha> = {
  kadett: { L: 4, W: 1.66, H: 1.4, wb: 2.52, fo: .8, r: .285, gc: .19, hn: .7, hc: .91, hb: .95, ht: .92, a0: 1.18, a1: 1.92, c1: 3.3, c0: 3.78, kf: .13, kr: .1, pil: [2.38, 3.3], faro: 'cuadrado', piloto: 'franja', parachoques: true, moldura: true, tapacubos: true, llanta: 8, dash: 'antiguo', int: '#4a4038', seat: '#7a6650', acc: '#a08a6c', radio: '#ff9a2e', volante: 2, asiento: 2.22, alto: .27 },
  ibiza: { L: 3.95, W: 1.7, H: 1.44, wb: 2.46, fo: .82, r: .3, gc: .18, hn: .72, hc: .96, hb: 1.01, ht: .97, a0: 1.06, a1: 1.85, c1: 3.28, c0: 3.75, ...EU, pil: [2.32, 3.2], faro: 'gota', piloto: 'gota', moldura: true, llanta: 6, dash: 'sencillo', int: '#2b2d30', seat: '#3a4152', acc: '#9aa0a6', radio: '#ff6a3a', volante: 3, asiento: 2.15, alto: .28 },
  almera: { L: 4.43, W: 1.71, H: 1.45, wb: 2.54, fo: .9, r: .3, gc: .18, hn: .71, hc: .95, hb: .99, ht: 1, a0: 1.18, a1: 1.98, c1: 3.2, c0: 3.82, ...EU, pil: [2.45, 3.28], faro: 'gota', piloto: 'gota', moldura: true, tapacubos: true, llanta: 7, dash: 'sencillo', int: '#55534e', seat: '#8b867a', acc: '#6d6a62', radio: '#9be04a', volante: 4, asiento: 2.28, alto: .28 },
  cupra: { L: 4.27, W: 1.81, H: 1.42, wb: 2.63, fo: .86, r: .335, gc: .15, hn: .74, hc: .96, hb: 1.02, ht: .98, a0: 1.18, a1: 2.02, c1: 3.5, c0: 4.02, ...EU, pil: [2.5, 3.4], faro: 'fino', piloto: 'gota', llanta: 5, dash: 'moderno', int: '#1c1d1f', seat: '#26272a', acc: '#a5663f', radio: '#e2935f', volante: 3, asiento: 2.34, alto: .24, aleron: true },
  mercedes: { L: 4.69, W: 1.81, H: 1.44, wb: 2.84, fo: .79, r: .33, gc: .16, hn: .76, hc: .97, hb: 1.01, ht: 1.02, a0: 1.42, a1: 2.25, c1: 3.35, c0: 4.08, ...EU, pil: [2.72, 3.55], faro: 'fino', piloto: 'gota', llanta: 10, dash: 'lujo', int: '#2a2724', seat: '#a48a68', acc: '#5a3a22', radio: '#e9edf2', volante: 4, asiento: 2.56, alto: .26 },
  audi: { L: 4.7, W: 1.83, H: 1.45, wb: 2.81, fo: .88, r: .335, gc: .16, hn: .75, hc: .97, hb: 1.02, ht: 1, a0: 1.38, a1: 2.2, c1: 4.02, c0: 4.5, ...EU, pil: [2.68, 3.52], faro: 'fino', piloto: 'gota', llanta: 7, dash: 'lujo', int: '#1f2022', seat: '#4a4b4f', acc: '#8f9498', radio: '#ff3b30', volante: 3, asiento: 2.52, alto: .26, bar: true },
  golf: { L: 4.25, W: 1.79, H: 1.46, wb: 2.63, fo: .87, r: .32, gc: .17, hn: .74, hc: .98, hb: 1.02, ht: .98, a0: 1.18, a1: 1.98, c1: 3.55, c0: 3.98, ...EU, pil: [2.46, 3.34], faro: 'gota', piloto: 'gota', llanta: 5, dash: 'sencillo', int: '#26282a', seat: '#45484c', acc: '#b8bcc0', radio: '#4aa8ff', volante: 3, asiento: 2.3, alto: .27 },
  clio: { L: 4.06, W: 1.73, H: 1.45, wb: 2.59, fo: .85, r: .31, gc: .17, hn: .74, hc: .98, hb: 1.05, ht: 1, a0: 1.02, a1: 1.86, c1: 3.4, c0: 3.84, kf: .3, kr: .2, pil: [2.35, 3.2], faro: 'gota', piloto: 'gota', llanta: 5, dash: 'moderno', int: '#2a2b2e', seat: '#3b3d42', acc: '#b03a34', radio: '#7fd0ff', volante: 3, asiento: 2.2, alto: .28 },
  berlingo: { L: 4.38, W: 1.81, H: 1.8, wb: 2.73, fo: .88, r: .315, gc: .19, hn: .82, hc: 1.08, hb: 1.1, ht: 1.04, a0: .98, a1: 1.68, c1: 4.08, c0: 4.26, wr: .74, kf: .3, kr: .1, pil: [2.3, 3.3], faro: 'gota', piloto: 'vertical', moldura: true, tapacubos: true, llanta: 6, dash: 'sencillo', int: '#3f4448', seat: '#4e6377', acc: '#7d8a94', radio: '#ffb13a', volante: 4, asiento: 2.05, alto: .36, bar: true },
  kangoo: { L: 4.21, W: 1.83, H: 1.81, wb: 2.7, fo: .87, r: .315, gc: .19, hn: .84, hc: 1.09, hb: 1.1, ht: 1.05, a0: .92, a1: 1.6, c1: 3.98, c0: 4.12, wr: .76, kf: .32, kr: .08, pil: [2.2], ciego: 2.25, faro: 'gota', piloto: 'vertical', moldura: true, tapacubos: true, llanta: 7, dash: 'sencillo', int: '#34373a', seat: '#50555b', acc: '#5d6368', radio: '#8fe06a', volante: 4, asiento: 1.94, alto: .38, plazas: 3 },
  qashqai: { L: 4.38, W: 1.81, H: 1.6, wb: 2.65, fo: .9, r: .35, gc: .24, hn: .86, hc: 1.08, hb: 1.16, ht: 1.08, a0: 1.12, a1: 1.92, c1: 3.65, c0: 4.12, ...EU, pil: [2.46, 3.36], faro: 'fino', piloto: 'gota', llanta: 5, dash: 'moderno', int: '#25272a', seat: '#34373b', acc: '#8d9296', radio: '#7fd0ff', volante: 3, asiento: 2.26, alto: .33, bar: true },
  proace: { L: 4.96, W: 1.92, H: 1.94, wb: 3.28, fo: .88, r: .335, gc: .19, hn: .92, hc: 1.2, hb: 1.2, ht: 1.12, a0: .82, a1: 1.62, c1: 4.74, c0: 4.88, wr: .8, kf: .28, kr: .07, pil: [2.2], ciego: 2.25, faro: 'gota', piloto: 'vertical', moldura: true, tapacubos: true, llanta: 5, dash: 'moderno', int: '#2f3235', seat: '#474c52', acc: '#5a6066', radio: '#7fd0ff', volante: 4, asiento: 1.9, alto: .47, plazas: 3 },
  testarossa: { L: 4.49, W: 1.98, H: 1.13, wb: 2.55, fo: 1.05, r: .32, gc: .13, hn: .5, hc: .74, hb: .82, ht: .84, a0: 1.32, a1: 2.12, c1: 2.76, c0: 3.32, kf: .2, kr: .08, wr: .62, pil: [2.62], faro: 'oculto', piloto: 'rejilla', llanta: 5, dash: 'ferrari', int: '#7a5232', seat: '#b98a57', acc: '#a37546', radio: '#ffb13a', volante: 3, asiento: 2.2, alto: .15, plazas: 2 }
}
