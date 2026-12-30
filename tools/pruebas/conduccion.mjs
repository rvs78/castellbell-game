import { comprueba, ligero, start } from './lib.mjs'
export default async (p, foto) => {
  const { ok, fin } = comprueba()
  await start(p)
  const shot = await ligero(p, foto)
  const w = ms => p.waitForTimeout(ms),
    // Los pedales y el teclado son reales. La duración se mide en pasos del juego,
    // pues un fotograma lento puede avanzar como mucho 150 ms de simulación.
    avanza = ms =>
      p.evaluate(ms => {
        for (let i = 0; i < ms; i += 20) game.pasoPrueba(Math.min(ms - i, 20) / 1000)
      }, ms),
    box = async s => {
      const b = await p.locator(s).boundingBox()
      return [b.x + b.width / 2, b.y + b.height / 2]
    },
    pulsa = async (s, ms) => {
      const [x, y] = await box(s)
      await p.mouse.move(x, y)
      await p.mouse.down()
      await avanza(ms)
      const v = await p.evaluate(() => +(game.car.v * 3.6).toFixed(1))
      await p.mouse.up()
      return v
    }
  await p.evaluate(() => {
    game.state.d.money = 5000
    at('lacova', 6)
    game.enterCar(game.mine)
    // En el carril hay espacio para recular. Junto al bordillo el coche topaba
    // con el siguiente aparcado antes de terminar la secuencia de pedales.
    const r = game.map.nearestRoad(-55, 4)
    game.car.set(r.x, r.z, r.dir, game.map)
    game.pasoPrueba = game.step.bind(game)
    game.step = () => {}
  })
  await w(700)
  const mira = (n, si, v) => ok(n, si(v), v)
  const gas = await pulsa('#bGas', 1500)
  mira('gas', v => v > 3, gas)
  mira('freno', v => v < gas && v >= -8, await pulsa('#bBrake', 700))
  await pulsa('#bGear', 60)
  const atras = await pulsa('#bGas', 1500)
  mira('marcha atrás', v => v < -1, atras)
  mira('freno en R', v => v > atras, await pulsa('#bBrake', 900))
  await pulsa('#bGear', 60)
  mira('freno largo, retrocede despacio', v => v <= -1 && v >= -5, await pulsa('#bBrake', 1600))
  await p.keyboard.down('KeyS')
  await avanza(900)
  mira('tecla S', v => v < 0, await p.evaluate(() => +game.car.v.toFixed(2)))
  await p.keyboard.up('KeyS')
  await p.keyboard.down('KeyW')
  await avanza(1500)
  mira('tecla W', v => v > 0, await p.evaluate(() => +game.car.v.toFixed(2)))
  await p.keyboard.up('KeyW')
  await pulsa('#rNext', 60)
  const suena = await p.textContent('#rDial')
  await pulsa('#rOff', 60)
  const calla = await p.textContent('#rDial')
  await pulsa('#rOff', 60)
  const vuelve = await p.textContent('#rDial')
  ok('la radio se apaga y vuelve a la misma emisora', suena !== calla && vuelve === suena, [suena, calla, vuelve].join(' / '))
  const guardado = await p.evaluate(() => {
    game.step = game.pasoPrueba
    game.exitCar(true)
    game.save()
    const d = JSON.parse(localStorage.getItem('castellbell.v1'))
    return { car: d.car?.id, escala: game.me.root.scale.x, suelto: game.me.root.parent === game.scene }
  })
  ok('se guarda y baja del coche entero', !!guardado.car && guardado.escala === 1 && guardado.suelto, JSON.stringify(guardado))
  await p.evaluate(() => {
    const t = game.map.place('taller')
    game.state.d.tesoro = true
    void game.act.garage(t)
  })
  await w(900)
  await shot('taller')
  await p.evaluate(() => [...document.querySelectorAll('.opt')].find(b => /segunda mano/.test(b.textContent)).click())
  await w(700)
  await shot('compra')
  await p.evaluate(() => [...document.querySelectorAll('.opt')].find(b => /Cupra/.test(b.textContent)).click())
  await w(700)
  const [nuevo, dinero] = await p.evaluate(() => [game.mine.m.name, game.state.d.money])
  ok('compra el Cupra', nuevo === 'Cupra León' && dinero < 5000, `${nuevo} ${dinero}`)
  fin()
}
