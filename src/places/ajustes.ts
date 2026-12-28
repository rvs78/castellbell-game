/** Correcciones del mapa según las fotografías del autor: carriles y aparcamiento de Joaquim Borràs, y puertas reales de algunos locales. */
import type { Place, WorldMap } from '../world/map'
import info from './places.json'

/** Marco de la calle: origen en la puerta de La Cova, u hacia el este y v hacia la acera de enfrente. */
export const calle = (m: WorldMap) => {
  const p = m.places.find(q => q.id === 'lacova')!, skew = (u: number) => -.0165 * u
  return { p, skew, at: (u: number, v: number) => { const w = v + skew(u); return [p.x + p.nz * u + p.nx * w, p.z - p.nx * u + p.nz * w] as [number, number] }, uv: (x: number, z: number) => { const dx = x - p.x, dz = z - p.z, u = dx * p.nz - dz * p.nx; return [u, dx * p.nx + dz * p.nz - skew(u)] as [number, number] } }
}
/** Límites transversales de la calle en metros. */
export const VIA = { u0: -66, u1: 26, norte: 2.65, sur: 8.25, bordillo: 10.25, fachada: 11.75 }

/** Recinto de la piscina: rectángulo girado en metros y cota de la playa. */
export const RECINTO = { x: -404.04, z: -312.74, hx: 28.5, hz: 30.4, a: .2974, y: 182.86 }
const fuera = (x: number, z: number) => { const { a, hx, hz } = RECINTO, dx = x - RECINTO.x, dz = z - RECINTO.z, c = Math.cos(a), s = Math.sin(a); return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - hx), Math.max(0, Math.abs(dx * s + dz * c) - hz)) }
export const enRecinto = (x: number, z: number) => fuera(x, z) === 0

const cerca = (r: number[], x: number, z: number) => { let b = 1e9; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length, dx = r[j] - r[i], dz = r[j + 1] - r[i + 1], t = Math.min(1, Math.max(0, ((x - r[i]) * dx + (z - r[i + 1]) * dz) / (dx * dx + dz * dz))); b = Math.min(b, Math.hypot(x - r[i] - dx * t, z - r[i + 1] - dz * t)) } return b }
function piscina(m: WorldMap) {
  const W = m.nx + 1, Y = RECINTO.y; m.llano = (x, z) => enRecinto(x, z) ? Y + .04 : null
  const raw = Float32Array.from(m.h), P = m.raw.pools.filter(q => enRecinto(q.r[0], q.r[1])); for (const q of P) q.h = Y - .24
  for (let j = 0; j <= m.nz; j++) for (let i = 0; i < W; i++) { const x = m.x0 + i * m.s, z = m.z0 + j * m.s, d = fuera(x, z); if (d > 16) continue; const t = Math.max(0, (d - 4) / 12), o = j * W + i; m.h[o] = Y + (raw[o] - Y) * t * t * (3 - 2 * t); if (d < 3) m.cls[o] = 2; if (d === 0 && (m.water(x, z) !== null || P.some(q => cerca(q.r, x, z) < 5))) m.h[o] -= 1.2 }
  for (const b of [2271, 2272]) Object.assign(m.buildings[b], { y: Y, lo: Y - .5, f: 1 })
}

export function ajustar(m: WorldMap) {
  if (!m.places.some(q => q.id === 'forn')) { const i = info.find(q => q.id === 'forn')!; m.places.push({ ...i, x: 0, z: 0, y: 0, nx: -.35, nz: .94, g: 27, len: 0, off: 0 } as Place) }
  piscina(m)
  const c = calle(m), { p } = c, ramp = (u: number) => { const t = Math.min(1, Math.max(0, Math.min((u - VIA.u0 + 8) / 10, (VIA.u1 + 10 - u) / 10))); return t * t * (3 - 2 * t) }, move = (x: number, z: number): [number, number] => { const [u, v] = c.uv(x, z), k = Math.abs(v - 6.3) < 1.6 ? ramp(u) * .85 : 0; return [x - p.nx * k, z - p.nz * k] }
  // los carriles van pegados al norte; al sur queda la franja de aparcamiento
  const i = m.roads.findIndex(r => r.k === 'tertiary' && r.n === 'Carrer de Joaquim Borràs'), r = m.roads[i]; if (r) {
    const a = r.p, cut: number[][] = [[], [], []]; let last = -1
    const inside = (k: number) => { const u = c.uv(a[k], a[k + 2])[0]; return u > VIA.u0 && u < VIA.u1 && Math.abs(c.uv(a[k], a[k + 2])[1] - 6.3) < 3 }, first = Array.from({ length: a.length / 3 }, (_, k) => k * 3).findIndex(inside)
    for (let k = 0; k < a.length; k += 3) { const s = inside(k) ? 1 : k / 3 < first ? 0 : 2, [x, z] = move(a[k], a[k + 2]), q = [x, a[k + 1], z]; if (last >= 0 && s !== last) cut[last].push(...q); cut[s].push(...q); last = s }
    m.roads.splice(i, 1, ...cut.map((q, k) => ({ ...r, w: k === 1 ? 5.6 : r.w, p: new Float32Array(q) })).filter(q => q.p.length > 5))
  }
  const N = m.raw.nodes, on = N.map(n => { const [u, v] = c.uv(n[0], n[1]); return Math.abs(v - 6.3) < 1.6 && u > VIA.u0 && u < VIA.u1 }); N.forEach(n => { [n[0], n[1]] = move(n[0], n[1]) }); for (const e of m.raw.edges) if (on[e[0]] && on[e[1]]) e[3] = 5.6
  // delante del Hostal Nou hay acera, no calzada
  const h = m.places.find(q => q.id === 'hostalnou')!, hu = (x: number, z: number) => { const dx = x - h.x, dz = z - h.z; return [dx * h.nz - dz * h.nx, dx * h.nx + dz * h.nz] }, off = (x: number, z: number) => { const [u, v] = hu(x, z); return u > -34 && u < 12 && v > -7 && v < 6 }
  m.roads = m.roads.filter(q => !(q.k === 'living_street' && off(q.p[0], q.p[2]) || q.k === 'living_street' && off(q.p[q.p.length - 3], q.p[q.p.length - 1]))); m.raw.edges = m.raw.edges.filter(e => !(off(N[e[0]][0], N[e[0]][1]) || off(N[e[1]][0], N[e[1]][1])))
  // puertas: [lugar, edificio, desplazamiento por la fachada, arista opcional]
  const put = (id: string, b: number, du: number, dir?: [number, number]) => { const q = m.places.find(o => o.id === id)!, f = frente(m, b, dir ?? [q.nx, q.nz]); q.x = f.x + f.nz * du; q.z = f.z - f.nx * du; q.nx = f.nx; q.nz = f.nz; q.len = f.w; q.g = m.buildings[b].g; q.y = m.terrain(q.x + q.nx * 1.5, q.z + q.nz * 1.5) }
  m.buildings[611].f = 2; const j = m.places.find(o => o.id === 'jackpot')!
  put('jackpot', 214, 0, [j.nx * .46 - j.nz * .88, j.nz * .46 + j.nx * .88]); put('hostalnou', 611, 1.2); put('ajuntament', 88, 1.55); put('casino', 83, 0); put('forn', 78, 1.6)
}
/** Arista de un edificio que mira en la dirección dada: centro, normal y ancho. */
export function frente(m: WorldMap, b: number, dir: [number, number]) {
  const r = m.buildings[b].r, n = r.length / 2; let area = 0; for (let i = 0, j = n - 1; i < n; j = i++) area += r[j * 2] * r[i * 2 + 1] - r[i * 2] * r[j * 2 + 1]
  let best = { x: 0, z: 0, nx: 0, nz: 1, w: 0 }, s = -1; for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = r[j * 2] - r[i * 2], dz = r[j * 2 + 1] - r[i * 2 + 1], w = Math.hypot(dx, dz) || 1, k = area > 0 ? 1 : -1, nx = dz / w * k, nz = -dx / w * k, d = nx * dir[0] + nz * dir[1], q = d > .9 ? d * 10 + w : d; if (q > s) { s = q; best = { x: (r[i * 2] + r[j * 2]) / 2, z: (r[i * 2 + 1] + r[j * 2 + 1]) / 2, nx, nz, w } } }
  return best
}
