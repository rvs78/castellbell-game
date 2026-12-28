/** Armas en la mano: apuntar, disparar y golpear. Sin sangre ni muertes: quien recibe un impacto cae y lo atiende una ambulancia. */
import * as THREE from 'three'
import type { Game } from '../game'
import type { Modulo } from './registro'
import type { Figure } from '../player/people'
import { Geo, flat } from '../world/geo'
import { ARMAS, Arma, CAE, dano, deFuego, GRAVE } from './armas'
import { personas, tumba, salta, Persona } from './golpes'
import { presas, hiere, Presa } from './caza'

const cache = new Map<string, THREE.BufferGeometry>(), ACERO = '#3a3e43', NEGRO = '#212427', NOGAL = '#6d4326'
/** Modelos propios y genéricos: el cañón mira a +z y la empuñadura queda en el origen. */
export function modeloArma(id: string) {
  let q = cache.get(id)
  if (!q) {
    const g = new Geo(), tubo = (r: number, l: number, y: number, z: number, c: string) => g.cyl(r, r, l, 0, y, z, c, 10, 0, Math.PI / 2)
    if (id === 'bate') { g.cyl(.036, .021, .52, 0, 0, .46, '#c79a5e', 12, 0, Math.PI / 2); g.cyl(.021, .015, .3, 0, 0, .05, '#8d5a33', 10, 0, Math.PI / 2); g.cyl(.026, .026, .02, 0, 0, -.11, '#8d5a33', 10, 0, Math.PI / 2) }
    if (id === 'tirachinas') { g.cyl(.013, .015, .14, 0, 0, 0, NOGAL, 8); for (const s of [-1, 1]) { g.cyl(.009, .012, .1, s * .032, .105, 0, NOGAL, 8, 0, 0, s * -.55); g.box(.005, .005, .15, s * .04, .14, -.07, '#a33b2c', s * .22) } g.box(.035, .02, .012, 0, .14, -.15, '#3c2a1c') }
    if (id === 'pistola') { g.box(.028, .034, .19, 0, .075, .07, ACERO); g.box(.026, .02, .15, 0, .05, .06, NEGRO); g.box(.028, .11, .042, 0, .005, -.008, NEGRO, 0, 0, .22); g.box(.008, .006, .045, 0, .024, .045, NEGRO); g.box(.006, .01, .008, 0, .097, .155, NEGRO) }
    if (id === 'revolver') { tubo(.011, .13, .078, .13, ACERO); g.cyl(.024, .024, .042, 0, .066, .042, '#54595f', 10, 0, Math.PI / 2); g.box(.018, .055, .085, 0, .066, .03, ACERO); g.box(.026, .1, .036, 0, .002, -.022, NOGAL, 0, 0, .35); g.box(.008, .006, .04, 0, .026, .04, ACERO); g.box(.008, .02, .012, 0, .1, -.02, ACERO, 0, 0, .5) }
    if (id === 'escopeta') { for (const s of [-1, 1]) g.cyl(.011, .011, .68, s * .012, .06, .45, ACERO, 10, 0, Math.PI / 2); g.box(.038, .05, .14, 0, .05, .06, '#7f858b'); g.box(.036, .032, .22, 0, .032, .26, NOGAL); g.box(.032, .075, .3, 0, 0, -.15, NOGAL, 0, 0, .16) }
    if (id === 'rifle') { tubo(.009, .6, .07, .48, NEGRO); g.box(.034, .042, .42, 0, .04, .16, NOGAL); g.box(.032, .08, .3, 0, 0, -.16, NOGAL, 0, 0, .15); g.box(.026, .026, .18, 0, .075, .1, NEGRO); tubo(.016, .24, .12, .1, NEGRO); tubo(.022, .05, .12, .23, NEGRO); g.box(.05, .008, .01, .03, .075, .03, ACERO) }
    cache.set(id, q = g.build())
  }
  const m = new THREE.Mesh(q, flat); m.castShadow = true; m.userData.arma = true; return m
}
const heridas = new WeakMap<Figure, number>()
let puesta = '', espera = 0, objetivo: Blanco | null = null, mira = 0, linea: THREE.Line | null = null, visible = 0, arma3d: THREE.Mesh | null = null
interface Blanco { x: number; y: number; z: number; d: number; ang: number; p?: Persona; presa?: Presa; coche?: Game['mine'] }
const giro = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/** ¿Hay línea de tiro? */
function limpia(g: Game, b: { x: number; y: number; z: number }, d: number) { for (let s = .6; s < d - .5; s += .5) { const k = s / d, x = g.x + (b.x - g.x) * k, z = g.z + (b.z - g.z) * k, y = g.y + 1.35 + (b.y + .9 - g.y - 1.35) * k; if (g.map.blocked(x, z, .04, y) || g.map.terrain(x, z) > y) return false } return true }
/** Ayuda de puntería: lo más centrado delante de la cámara; personas y animales antes que coches. */
function apunta(g: Game, a: Arma): Blanco | null {
  const L: (Blanco & { peso: number })[] = [], mete = (x: number, y: number, z: number, tam: number, extra: Partial<Blanco>, mal = 0) => { const dx = x - g.x, dz = z - g.z, d = Math.hypot(dx, dz); if (d > a.alcance || d < .1) return; const ang = Math.atan2(dx, dz), e = Math.abs(giro(ang - g.camYaw)), tol = (a.alcance < 4 ? .75 : .06) + tam / d; if (e < tol) L.push({ x, y, z, d, ang, ...extra, peso: e / tol + d / a.alcance * .5 + mal }) }
  for (const p of personas(g)) if (!p.nino) mete(p.x, p.y, p.z, .45, { p }); for (const q of presas()) mete(q.x, q.y - .5, q.z, .5, { presa: q })
  for (const v of [...g.life.all(), ...g.extras]) mete(v.x, v.y - .3, v.z, v.m.len * .4, { coche: v }, 1)
  return L.sort((p, q) => p.peso - q.peso).find(b => limpia(g, b, b.d)) ?? null
}
/** Los que están cerca echan a correr. */
export function espanta(g: Game, r: number) { for (const p of g.life.peds) if (Math.hypot(p.x - g.x, p.z - g.z) < r) { p.huye = 5 + Math.random() * 3; p.stop = 0 } }
/** Daño a una persona. Devuelve si le ha dado. */
export function lastima(g: Game, p: Persona, n: number, dx: number, dz: number) {
  if (p.nino) { tumba(g, p, dx, dz, false); return false }
  const t = (heridas.get(p.a) ?? 0) + n, l = Math.hypot(dx, dz) || 1, f = Math.min(6, 1.5 + n * .04)
  if (t >= CAE) { heridas.delete(p.a); tumba(g, p, dx / l * f, dz / l * f, t >= GRAVE) } else { heridas.set(p.a, t); g.ui.say(p.nombre, ['¡Ay! ¿Pero qué haces?', 'Ai! Que et passa?'][Math.floor(Math.random() * 2)]) }
  const antes = g.state.d.wanted; g.state.addWanted(antes ? .7 : 1.6); if (!antes) g.ui.toast('Has herido a alguien. Te busca la policía', 'bad', 3600); return true
}
/** Trazo breve del disparo, compartido con la armadura. */
export function trazo(g: Game, a: THREE.Vector3, b: THREE.Vector3, color = '#ffe7a8', t = .07) {
  if (!linea) { linea = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({ transparent: true, opacity: .85 })); linea.frustumCulled = false }
  if (linea.parent !== g.scene) g.scene.add(linea); (linea.material as THREE.LineBasicMaterial).color.set(color); const p = linea.geometry.attributes.position; p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, b.x, b.y, b.z); p.needsUpdate = true; linea.visible = true; visible = t
}
function usa(g: Game, id: string) {
  const a = ARMAS[id], d = g.state.d; if (g.time < espera) return; espera = g.time + a.cadencia
  if (a.cargador && !d.armas![id]) { g.audio.play('click'); g.ui.toast(`Sin ${id === 'tirachinas' ? 'canicas' : 'munición'}. Busca más por el mapa`, 'bad'); return }
  const b = apunta(g, a); g.yaw = b ? b.ang : g.camYaw; g.gesto = { pose: a.cargador ? a.largo ? 'fusil' : 'apunta' : 'golpea', hasta: g.time + (a.cargador ? 1.25 : .38) }
  if (!a.cargador) { g.audio.play('jump', .5); if (b) setTimeout(() => { g.audio.play('golpe'); da(g, a, b) }, 170); return }
  d.armas![id]--; g.audio.play(id === 'tirachinas' ? 'goma' : 'disparo', id === 'escopeta' || id === 'rifle' ? 1 : .7); navigator.vibrate?.(a.largo ? 60 : 30)
  const s = Math.sin(g.yaw), c = Math.cos(g.yaw), boca = new THREE.Vector3(g.x + s * (a.largo ? 1.15 : .8), g.y + 1.42, g.z + c * (a.largo ? 1.15 : .8)), fin = new THREE.Vector3()
  if (b) fin.set(b.x, b.y + .95, b.z); else { let r = 1; for (; r < a.alcance; r += .4) { const x = g.x + s * r, z = g.z + c * r, y = g.y + 1.4 - Math.sin(Math.max(-.2, g.camPitch - .22)) * r * .5; fin.set(x, y, z); if (g.map.blocked(x, z, .04, y) || g.map.terrain(x, z) > y) break } if (r < a.alcance) g.chispa.burst(fin.x, fin.y, fin.z, 8, 1.8, '#cfc3ae') }
  trazo(g, boca, fin, id === 'tirachinas' ? '#dfe6ea' : undefined); if (deFuego(id)) { g.chispa.burst(boca.x, boca.y, boca.z, 7, 2.4, '#ffd27a'); espanta(g, 32) }
  if (b) da(g, a, b)
}
function da(g: Game, a: Arma, b: Blanco) {
  const n = dano(a, b.d), dx = b.x - g.x, dz = b.z - g.z
  if (b.p) lastima(g, b.p, n, dx, dz); else if (b.presa) hiere(g, b.presa, n)
  else if (b.coche) { const v = b.coche, l = b.d || 1, x = v.x - dx / l * v.m.wid * .5, z = v.z - dz / l * v.m.wid * .5; v.health = Math.max(0, v.health - n * .3); v.hunde(x, z, Math.min(9, n * .06)); g.chispa.burst(x, v.y + .8, z, 9, 2.5, '#ffc35a'); g.audio.play('crash', .25); if (n > 60) salta(g, x, v.y + .8, z, 3, v.color, 2) }
}
/** Pasa a la siguiente arma que se tenga, o a ninguna. */
export function cambia(g: Game, id?: string | null) { const L = [null, ...Object.keys(g.state.d.armas ?? {})], i = L.indexOf(g.state.d.mano ?? null); g.state.d.mano = id === undefined ? L[(i + 1) % L.length] : id; g.audio.play('click') }
export const arsenal: Modulo = {
  usa(g, id) { if (!ARMAS[id]) return false; usa(g, id); return true },
  update(g, dt) {
    const d = g.state.d, m = !g.room && (g.mode === 'walk' || g.mode === 'busy') && !g.swim && d.mano && ARMAS[d.mano] ? d.mano : '', a = ARMAS[m]
    if (m !== puesta) { puesta = m; objetivo = null; if (arma3d) g.me.hold(null); arma3d = m ? modeloArma(m) : null; if (arma3d) g.me.hold(arma3d); if (m && a.cargador && d.day) g.ui.mano(m, d.armas![m]) }
    if (linea?.visible && (visible -= dt) <= 0) linea.visible = false
    g.ui.mano(m || (d.mano && !ARMAS[d.mano] && !g.room && g.mode === 'walk' ? d.mano : null), a?.cargador ? d.armas![m] : undefined)
    if (m && a.cargador && (mira -= dt) <= 0) { mira = .12; objetivo = g.mode === 'walk' ? apunta(g, a) : null } g.ui.mira(!!m && a.cargador > 0 && g.mode === 'walk', !!objetivo && (!!objetivo.p || !!objetivo.presa))
  }
}
