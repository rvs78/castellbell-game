// Pisar el césped con el partido en juego lo detiene y, a los tres segundos, trae a la policía.
import { start } from './lib.mjs'
export default async (p, shot) => {
  await start(p)
  const mal = [],
    ok = (n, v) => {
      console.log(n, v)
      if (!v) mal.push(n)
    },
    D = (f, a) => p.evaluate(f, a),
    w = ms => p.waitForTimeout(ms)
  await D(() => {
    game.state.d.hour = 12
    window.corre = s => {
      for (let i = 0; i < s * 30; i++) game.step(1 / 30, i > s * 30 - 2)
    }
    tp(84, -262, 2.6, 0.25)
  })
  await w(1500)
  await D(() => corre(1))
  const fuera = await D(() => game.state.d.wanted)
  ok('junto a la banda no pasa nada', fuera === 0)
  await D(() => {
    game.state.d.wanted = game.state.d.heat = 0
    tp(56.5, -291, 2.6, 0.2)
    corre(1)
  })
  ok('avisa primero', await D(() => /sal del campo/.test(document.querySelector('#toasts').textContent) && game.state.d.wanted === 0))
  await shot('aviso')
  await D(() => corre(2.6))
  ok('a los tres segundos, una estrella', await D(() => game.state.d.wanted === 1))
  await shot('policia')
  await D(() => corre(4))
  ok('solo una', await D(() => game.state.d.wanted === 1))
  if (mal.length) throw new Error(mal.join(' | '))
}
