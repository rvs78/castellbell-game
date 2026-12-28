/** Piezas para componer fachadas y rótulos: las usan todos los edificios modelados según fotografías. */
import * as THREE from 'three'
import { Geo } from '../world/geo'
import { L, GLASS, METAL, SMOOTH } from '../world/surface'

export const FONT = '"Barlow Semi Condensed",sans-serif', IRON = '#17181a', STONE = '#c9bfae'

/** Rótulos dibujados en una sola lámina. */
export class Rotulos {
  c = document.createElement('canvas'); g: CanvasRenderingContext2D; y = 0; x = 0; alto = 0; pos: number[] = []; uv: number[] = []; idx: number[] = []; rows = new Map<string, number[]>()
  constructor(alto = 2048) { this.c.width = 1024; this.c.height = alto; this.g = this.c.getContext('2d')! }
  /** Reserva un hueco por estantes y lo dibuja una sola vez. */
  cell(k: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
    let r = this.rows.get(k); if (r) return r
    if (this.x + w > 1024) { this.y += this.alto + 4; this.x = this.alto = 0 } if (this.y + h > this.c.height) throw new Error('Lámina de rótulos llena')
    const g = this.g, x = this.x; g.save(); g.beginPath(); g.rect(x, this.y, w, h); g.clip(); g.translate(x, this.y); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g); g.restore()
    this.rows.set(k, r = [x, this.y, w, h]); this.x += w + 4; this.alto = Math.max(this.alto, h); return r
  }
  quad(r: number[], P: number[][]) { const o = this.pos.length / 3, [x, y, w, h] = r; P.forEach(p => this.pos.push(...p)); for (const [a, b] of [[0, 1], [1, 1], [1, 0], [0, 0]]) this.uv.push((x + a * w) / 1024, 1 - (y + b * h) / this.c.height); this.idx.push(o, o + 1, o + 2, o, o + 2, o + 3) }
  build() { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); q.setIndex(this.idx); q.computeVertexNormals(); const t = new THREE.CanvasTexture(this.c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.Mesh(q, new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .05, roughness: .8, emissiveMap: t, emissive: '#fff', emissiveIntensity: .05, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })) }
}
export const arco = (w: number, h: number, d: number, f = 1) => { const s = new THREE.Shape(), r = w / 2, k = r * f; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - k); s.absellipse(0, h - k, r, k, 0, Math.PI, false, 0); s.lineTo(-r, 0); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 7 }) }
const BALU = new THREE.LatheGeometry([[.05, 0], [.075, .02], [.045, .08], [.085, .28], [.04, .5], [.07, .58]].map(p => new THREE.Vector2(p[0], p[1])), 6)

/** Fachada: u a lo largo (derecha del observador), y altura sobre la acera, v hacia la calle. */
export class Fachada {
  ry: number; constructor(public g: Geo, public t: Rotulos, public x: number, public y: number, public z: number, public nx: number, public nz: number, public w = 0, public h = 6) { this.ry = Math.atan2(nx, nz) }
  at(u: number, v: number) { return [this.x + this.nz * u + this.nx * v, this.z - this.nx * u + this.nz * v] as const }
  add(q: THREE.BufferGeometry, u: number, y: number, v: number, c: string, lay = 0, rx = 0, rz = 0, r = 0) { const [x, z] = this.at(u, v); this.g.layer = lay; this.g.add(q, c, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, this.ry + r, rz, 'YXZ')).setPosition(x, this.y + y, z)); this.g.layer = 0 }
  /** Caja con la base en y. */
  box(w: number, h: number, d: number, u: number, y: number, v: number, c: string, lay = 0, rx = 0, rz = 0, r = 0) { this.add(new THREE.BoxGeometry(w, h, d), u, y + h / 2, v, c, lay, rx, rz, r) }
  cyl(a: number, b: number, h: number, u: number, y: number, v: number, c: string, lay = 0, seg = 10) { this.add(new THREE.CylinderGeometry(a, b, h, seg), u, y + h / 2, v, c, lay) }
  text(k: string, W: number, w: number, h: number, u: number, y: number, v: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void, tilt = 0) { const H = Math.round(W * h / w), r = this.t.cell(k, W, H, g => draw(g, W, H)); this.t.quad(r, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const [x, z] = this.at(u + a * w / 2, v - b * h / 2 * Math.sin(tilt)); return [x, this.y + y + b * h / 2 * Math.cos(tilt), z] })) }
  plinth(h: number, c: string, lay = L.granite + 1, u = 0, w = this.w) { this.box(w, h + 1.2, .07, u, -1.2, .03, c, lay) }
  panel(y: number, h: number, c: string, lay = L.plaster + 1, u = 0, w = this.w, d = .05) { this.box(w, h, d, u, y, d / 2 - .01, c, lay) }
  /** Ventana con recerco, vidrio, carpintería, persiana (0–1) y reja opcional. */
  win(u: number, y: number, w: number, h: number, o: { c?: string; trim?: string; blind?: number; bc?: string; bars?: boolean; arch?: number; sill?: string } = {}) {
    const { c = '#5b4030', trim, blind = 0, bc = '#cfcabd', bars, arch, sill } = o
    if (arch !== undefined) { if (trim) this.add(arco(w + .36, h + .18, .07, arch), u, y, .02, trim, L.plaster + 1); this.add(arco(w, h, .02, arch), u, y, .1, c); this.add(arco(w - .14, h - .1, .02, arch), u, y + .06, .11, '#10161a', GLASS); this.box(.05, h - .1, .03, u, y, .13, c); for (const k of [.36, .68]) this.box(w - .06, .04, .03, u, y + h * k, .13, c) }
    else { if (trim) for (const s of [-1, 1]) { this.box(.13, h + .26, .1, u + s * (w / 2 + .065), y - .13, .05, trim); this.box(w, .13, .1, u, s < 0 ? y - .13 : y + h, .05, trim) } this.box(w, h, .05, u, y, .02, c); this.box(w - .12, h - .12, .05, u, y + .06, .03, '#10161a', GLASS); if (w > .75) this.box(.05, h - .08, .05, u, y + .04, .04, c); if (blind > 0) this.box(w - .04, h * blind, .05, u, y + h * (1 - blind), .05, bc, L.persiana + 1) }
    if (sill) this.box(w + .3, .07, .24, u, y - .08, .1, sill, L.concrete + 1)
    if (bars) { for (let k = -w / 2 + .06; k <= w / 2; k += .13) this.box(.018, h, .018, u + k, y, .2, IRON); for (const k of [.08, .5, .92]) this.box(w, .03, .02, u, y + h * k, .2, IRON) }
  }
  door(u: number, w: number, h: number, c: string, o: { glass?: boolean; trim?: string; step?: string } = {}) { if (o.trim) { for (const s of [-1, 1]) this.box(.16, h + .16, .1, u + s * (w / 2 + .08), 0, .06, o.trim); this.box(w, .16, .1, u, h, .06, o.trim) } this.box(w, h, .06, u, 0, .06, c, o.glass ? METAL : L.wood + 1); if (o.glass) for (const s of w > 1.3 ? [-1, 1] : [0]) { this.box(w > 1.3 ? w / 2 - .14 : w - .18, h - .5, .04, u + s * w / 4, .34, .085, '#10161a', GLASS); this.box(.03, .5, .05, u + (s || 1) * .1, 1, .14, '#d5d8da', METAL) } else { for (const [a, b] of [[.2, .7], [1.05, h - 1.25]]) this.box(w * .68, b, .03, u, a, .095, c); this.add(new THREE.SphereGeometry(.035, 6, 5), u + w * .38, 1.02, .14, '#c8a24a', METAL) } if (o.step) this.box(w + .2, .74, .4, u, -.6, .18, o.step, L.granite + 1) }
  shutter(u: number, w: number, h: number, c: string, k = 1) { this.box(w + .1, .3, .22, u, h, .08, '#8f9396', METAL); this.box(w, h, .04, u, 0, .06, '#0d1013', GLASS); this.box(w, h * k, .05, u, h * (1 - k), .09, c, L.persiana + 1) }
  balcony(u: number, y: number, w: number, d: number, slab: string, o: { style?: 'forja' | 'piedra' | 'fina'; rail?: string; paso?: number } = {}) {
    const { style = 'forja', rail = IRON, paso = .125 } = o; this.box(w, .13, d, u, y - .13, d / 2, slab, L.concrete + 1); this.box(w - .14, .1, d - .08, u, y - .23, d / 2 - .05, slab); this.box(w - .3, .09, d - .2, u, y - .31, d / 2 - .1, slab)
    if (style === 'piedra') { for (const s of [-1, 1]) for (const q of w > 5 ? [1, .36] : [1]) this.box(.36, .95, .36, u + s * (w / 2 - .18) * q, y, d - .18, rail, L.concrete + 1); for (const a of [0, .75]) { this.box(w, .13, .3, u, y + a, d - .17, rail, L.concrete + 1); for (const s of [-1, 1]) this.box(.28, .13, d, u + s * (w / 2 - .15), y + a, d / 2, rail, L.concrete + 1) } for (let k = -w / 2 + .5; k < w / 2 - .4; k += .27) this.add(BALU, u + k, y + .14, d - .17, rail); for (const s of [-1, 1]) for (let k = .2; k < d - .4; k += .27) this.add(BALU, u + s * (w / 2 - .15), y + .14, k, rail); return }
    const H = 1, n = Math.round(w / paso); for (const a of [.06, H - .02]) { this.box(w - .06, .035, .04, u, y + a, d - .05, rail, METAL); for (const s of [-1, 1]) this.box(.04, .035, d - .05, u + s * (w / 2 - .05), y + a, d / 2, rail, METAL) }
    const bar = (a: number, b: number) => { this.box(.022, H, .022, a, y, b, rail); if (style === 'forja') this.box(.05, .1, .05, a, y + .42, b, rail) }; for (let i = 0; i <= n; i++) bar(u - w / 2 + .05 + i * (w - .1) / n, d - .05); for (const s of [-1, 1]) for (let k = .1; k < d - .1; k += paso) bar(u + s * (w / 2 - .05), k)
  }
  pipe(u: number, h: number, c = '#e4e0d6') { this.cyl(.055, .055, h, u, 0, .1, c, 0, 7) }
  cornice(y: number, c: string, d = .3, u = 0, w = this.w) { this.box(w, .14, d, u, y, d / 2, c); this.box(w, .12, d * .66, u, y - .12, d * .33, c); this.box(w, .1, d * .36, u, y - .22, d * .18, c) }
  eave(y: number, c: string) { this.box(this.w + .1, .1, .5, 0, y, .22, c); this.add(new THREE.CylinderGeometry(.075, .075, this.w + .1, 8, 1, true).rotateZ(Math.PI / 2), 0, y + .05, .5, c, METAL) }
  /** Toldo con faldón y texto. */
  awning(w: number, y: number, d: number, c: string, u = 0, stripes?: string) { const drop = .5, l = Math.hypot(d, drop), a = Math.atan2(drop, d), n = stripes ? Math.round(w / .16) : 1; for (let i = 0; i < n; i++) this.box(w / n + .002, .035, l, u - w / 2 + (i + .5) * w / n, y - drop / 2, d / 2 + .05, stripes && i % 2 ? stripes : c, L.canvas + 1, a); this.box(w, .27, .02, u, y - drop - .25, d + .04, c, L.canvas + 1); this.box(w + .05, .06, .06, u, y - drop - .02, d + .03, '#e9e7e1', METAL); for (const s of [-1, 1]) this.box(.03, .03, d, u + s * (w / 2 - .05), y - .52, d / 2, '#cfd2d3', METAL); return { y: y - drop - .12, v: d + .062 } }
  plaque(u: number, y: number, c = '#1f5fae') { this.box(.22, .3, .02, u, y, .06, c); this.text('B', 40, .2, .28, u, y + .15, .075, (g, W, H) => { g.fillStyle = '#fff'; g.font = `700 34px ${FONT}`; g.fillText('B', W / 2, H / 2) }) }
}
export const silla = (f: Fachada, u: number, y: number, v: number, a: number, k: 'negra' | 'blanca') => { // silla de brazos apilable
  const c = k === 'negra' ? '#1b1c1f' : '#e6e6e2', m = k === 'negra' ? '#b9bdc0' : '#d5d5d1', s = Math.sin(a), q = Math.cos(a), P = (du: number, dv: number) => [u + du * q + dv * s, v - du * s + dv * q] as const, B = (w: number, h: number, d: number, du: number, yy: number, dv: number, cc: string, lay = SMOOTH, rx = 0) => { const [U, V] = P(du, dv); f.box(w, h, d, U, y + yy, V, cc, lay, rx, 0, a) }
  B(.46, .05, .45, 0, .43, 0, c); B(.45, .4, .035, 0, .5, -.24, c, SMOOTH, -.17); B(.4, .06, .04, 0, .87, -.285, c, SMOOTH, -.17); for (const e of [-1, 1]) { B(.05, .035, .42, e * .26, .66, -.02, c); B(.03, .66, .03, e * .25, 0, .19, m, METAL); B(.03, .46, .03, e * .25, 0, -.24, m, METAL); if (k === 'negra') B(.03, .17, .32, e * .245, .49, -.05, c) }
}
export const mesa = (f: Fachada, u: number, y: number, v: number, c: string, w = .78) => { f.box(w, .035, .78, u, y + .72, v, c, SMOOTH); for (const a of [-1, 1]) for (const b of [-1, 1]) f.box(.035, .72, .035, u + a * (w / 2 - .08), y, v + b * .3, '#b9bdc0', METAL) }
