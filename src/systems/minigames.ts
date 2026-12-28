/** Minijuegos: barra de puntería compartida por petanca, pesca y baile. */
import * as THREE from 'three'
import type { Game } from '../game'
import { enPista, petancaY, pistaCerca } from '../places/exterior'
import { el } from '../ui/ui'
import { Geo, flat } from '../world/geo'

/** Barra con marcador en movimiento. Devuelve la distancia al centro de la zona (0 = perfecto, >1 = fuera). */
export function timing(g: Game, o: { label: string; speed: number; width: number; limit?: number }): Promise<number> {
  return new Promise(res => {
    const b = el('div', 'mg'), z = el('i'), m = el('b'), c = .25 + Math.random() * .5; z.style.left = (c - o.width / 2) * 100 + '%'; z.style.width = o.width * 100 + '%'; b.append(z, m); document.body.append(b); g.ui.action(o.label); g.input.take('action'); let t = 0, x = 0, last = performance.now()
    const f = (now: number) => { const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt; x = .5 + .5 * Math.sin(t * o.speed - 1.57); m.style.left = `calc(${x * 100}% - 3px)`; if (g.input.take('action') || t > (o.limit ?? 9)) { b.remove(); g.ui.action(null); res(Math.abs(x - c) / (o.width / 2)) } else requestAnimationFrame(f) }; requestAnimationFrame(f)
  })
}
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
export async function petanca(g: Game) {
  const P = pistaCerca(g.x, g.z), x = 0, z = 0, y = petancaY(g.map, P) + .07, pon = (o: THREE.Object3D, u: number, h: number, v: number) => { const [X, Z] = enPista(P, u, v); o.position.set(X, h, Z) }, mk = (r: number, c: string) => { const q = new Geo(); q.ball(r, 0, 0, 0, c, 1, 1, 1, 0, 1); const m = new THREE.Mesh(q.build(), flat); m.castShadow = true; g.scene.add(m); return m }
  g.mode = 'busy'; [g.x, g.z] = enPista(P, -1.3, 6); g.y = y; g.yaw = g.camYaw = Math.PI + P.a; g.camPitch = .5; g.me.pose = 'throw'; const jack = mk(.09, '#f2b632'), all = [jack], jz = z - 3.4 - Math.random() * 1.6, jx = x + Math.random() * 1.6 - .8; pon(jack, jx, y + .09, jz); let you = 9, him = 9
  const toss = async (c: string, tx: number, tz: number) => { const b = mk(.13, c); all.push(b); const x0 = x - 1, z0 = z + 5.6; for (let s0 = performance.now(), t = 0; t < 1; t = (performance.now() - s0) / 620) { const e = Math.min(1, t * 1.15), q = Math.min(1, e / .72); pon(b, x0 + (tx - x0) * e, y + .13 + Math.sin(q * Math.PI) * (q < 1 ? 1.5 : 0) + (1 - q) * .9, z0 + (tz - z0) * e); await wait(16) } pon(b, tx, y + .13, tz); g.audio.play('boules'); return Math.hypot(tx - jx, tz - jz) }
  for (let i = 0; i < 3; i++) { g.ui.goal(`Petanca, bola ${i + 1} de 3`, 'Suelta la bola cuando el marcador pase por el verde'); const e = await timing(g, { label: 'Lanzar', speed: 2.3 + i * .35, width: .2 }), a = Math.random() * 6.28, r = Math.min(3.2, e * .55); you = Math.min(you, await toss('#8f969c', Math.max(x - 2.2, Math.min(x + 2.2, jx + Math.cos(a) * r * .6)), jz + Math.abs(Math.sin(a)) * r)); await wait(350); const R = .25 + Math.random() * 1.7, A = Math.random() * 6.28; him = Math.min(him, await toss('#8a5a3a', Math.max(x - 2.2, Math.min(x + 2.2, jx + Math.cos(A) * R)), jz + Math.sin(A) * R)); await wait(300) }
  const win = you < him; g.audio.play(win ? 'win' : 'fail'); if (win) g.state.earn(8); g.state.emit({ type: 'petanca' }); g.ui.goal(''); await g.ui.card(win ? '¡Punto para ti!' : 'Gana el Manel', `Tu mejor bola ha quedado a ${Math.round(you * 100)} cm del boliche y la suya a ${Math.round(him * 100)} cm.${win ? '\nTe llevas los 8 € de la apuesta.' : '\nDice que otro día te deja ganar.'}`, [], { close: 'Seguir', img: 'petanca.webp' }); for (const b of all) { b.removeFromParent(); b.geometry.dispose() } g.mode = 'walk'
}
export async function fish(g: Game) {
  g.mode = 'busy'; g.me.pose = 'fish'; const q = new Geo(); q.cyl(.012, .025, 2.6, 0, 1.75, 1.15, '#6b4630', 5, 0, .95); const rod = new THREE.Mesh(q.build(), flat); g.me.root.add(rod); g.audio.play('reel'); g.ui.goal('Pescando', 'Espera a que pique'); await wait(1600 + Math.random() * 2600); g.audio.play('splash', .5); navigator.vibrate?.(80); const e = await timing(g, { label: 'Tirar', speed: 3.6, width: .17, limit: 4 })
  const F = [['una madrilla', 3], ['un barbo', 6], ['una carpa enorme', 11]] as const, f = F[e < .25 ? 2 : e < .6 ? 1 : 0]; rod.removeFromParent(); rod.geometry.dispose(); g.ui.goal('')
  if (e <= 1) { g.audio.play('win'); g.state.earn(f[1]); g.state.emit({ type: 'fish' }); g.ui.toast(`Has pescado ${f[0]}. La devuelves al río y el club te da ${f[1]} €`, 'good', 3600) } else { g.audio.play('fail'); g.ui.toast('Se ha escapado') } g.mode = 'walk'
}
export async function dance(g: Game) {
  g.mode = 'busy'; g.me.pose = 'dance'; g.camYaw = g.yaw + Math.PI; let ok = 0; for (let i = 0; i < 4; i++) { g.ui.goal(`A bailar, paso ${i + 1} de 4`, 'Marca el paso en el verde'); const e = await timing(g, { label: '¡Ahora!', speed: 3 + i * .5, width: .24, limit: 5 }); if (e <= 1) { ok++; g.audio.play('coin'); g.fire.burst(g.x, g.y + 2.4, g.z, 26, 4) } else g.audio.play('fail') }
  const p = ok * 3; g.state.earn(p); g.state.emit({ type: 'dance' }); g.ui.goal(''); g.ui.toast(ok > 2 ? `La plaza entera aplaude. Te invitan: +${p} €` : ok ? `Has pisado a dos personas, pero con gracia: +${p} €` : 'Mejor en la barra', ok ? 'good' : ''); g.mode = 'walk'
}
