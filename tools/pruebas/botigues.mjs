// bonÀrea y Cal Misto: lo mismo que `interiors`, más la memoria al salir.
import { comprueba, start } from './lib.mjs'
import { revisa } from './interiors.mjs'
const SALAS = {
  bonarea: {
    puntos: ['checkout', 'shop:carn', 'shop:formatge', 'shop:nevera', 'shop:rebost', 'shop:fruita', 'job:bonarea'],
    vistas: [null, [-1.4, 2.9, Math.PI]],
  },
  calmisto: { puntos: ['estanc', 'revistes'], vistas: [null, [0.6, 0.4, 2.6]] },
}
export default async (p, foto) => {
  const { ok, fin } = comprueba(),
    D = (f, a) => p.evaluate(f, a)
  await start(p)
  await revisa(p, foto, ok, SALAS)
  // volver a entrar no deja nada atrás: los carteles, la sombra y las mallas se liberan
  const g = await D(async () => {
    const q = game.map.place('calmisto'),
      n = []
    for (let i = 0; i < 2; i++) {
      await game.act.enter(q, q.kind)
      const L = []
      game.room.scene.traverse(o => o.userData.propio && o.material.map.addEventListener('dispose', () => L.push(1)))
      await new Promise(r => setTimeout(r, 400))
      const antes = L.length
      await game.act.leave()
      n.push([antes, L.length])
    }
    return n
  })
  ok(
    'al salir se liberan los carteles',
    g.every(([a, b]) => a === 0 && b > 0),
    JSON.stringify(g),
  )
  fin()
}
