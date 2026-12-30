// Plaza y iglesia de la Bauma: pavimento llano, coches junto a la acera, horario, vela y presbiterio.
import { comprueba, start } from './lib.mjs'
import { revisa } from './interiors.mjs'
export default async (p, foto) => {
  const { ok, fin } = comprueba(),
    D = (f, a) => p.evaluate(f, a)
  await start(p)
  const mira = (u, v, U, V) =>
    D(
      ([u, v, U, V]) => {
        const q = game.map.place('bauma'),
          P = (a, b) => [q.x + q.nz * a + q.nx * b, q.z - q.nx * a + q.nz * b],
          [x, z] = P(u, v),
          [X, Z] = P(U, V)
        at('bauma', 3)
        game.x = x
        game.z = z
        game.y = game.map.ground(x, z, 1e4)
        game.yaw = game.camYaw = Math.atan2(X - x, Z - z)
        game.camPitch = 0.2
        return [game.y - q.y, game.map.water(x, z)]
      },
      [u, v, U, V],
    )
  await mira(-14, 16, -4, 2)
  await p.waitForTimeout(2500)
  await foto('plaza-calle')
  await mira(-9.8, -1, -9.8, -16)
  await p.waitForTimeout(900)
  await foto('plaza-costado')
  const [dy, agua] = await mira(5.5, 8, 0, 0)
  await p.waitForTimeout(900)
  await foto('plaza-ribera')
  ok('la plaza es llana', Math.abs(dy) < 0.15 && agua === null, dy)
  // de noche solo se lee la placa
  const rotulo = async h => {
    await D(h => {
      game.state.d.hour = h
      at('bauma', 1.5)
    }, h)
    await p.waitForTimeout(700)
    return D(() => label())
  }
  ok('de noche, solo la placa', (await rotulo(22)) === 'Leer la placa')
  ok('de día se entra', (await rotulo(11)) === 'Entrar en la iglesia')
  await revisa(p, foto, ok, {
    bauma: { puntos: ['vela', 'historia:bauma'], vistas: [null, [0, 3, -1.9], [0, -5.4, 0]] },
  })
  const v = await D(async () => {
    const q = game.map.place('bauma')
    await game.act.enter(q, q.kind)
    const n = () => game.room.items.velas.children.filter(c => c.visible).length,
      a = [n(), game.state.d.money],
      s = game.room.spots.find(k => k.id === 'vela')
    game.x = s.x
    game.z = s.z
    await new Promise(r => setTimeout(r, 500))
    document.querySelector('#act').click()
    await new Promise(r => setTimeout(r, 400))
    const b = [n(), game.state.d.money]
    game.x = 1.5
    game.z = -8
    await new Promise(r => setTimeout(r, 700))
    return { a, b, y: game.y }
  })
  ok('la vela cuesta un euro y se queda encendida', v.b[0] === v.a[0] + 1 && Math.abs(v.a[1] - v.b[1] - 1) < 0.01, JSON.stringify(v))
  ok('se sube al presbiterio', v.y > 0.3, v.y)
  fin()
}
