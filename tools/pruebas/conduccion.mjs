import { start } from './lib.mjs'
export default async (p, shot) => {
  await start(p)
  const w = ms => p.waitForTimeout(ms),
    box = async s => {
      const b = await p.locator(s).boundingBox()
      return [b.x + b.width / 2, b.y + b.height / 2]
    },
    pulsa = async (s, ms) => {
      const [x, y] = await box(s)
      await p.mouse.move(x, y)
      await p.mouse.down()
      await w(ms)
      const v = await p.evaluate(() => +(game.car.v * 3.6).toFixed(1))
      await p.mouse.up()
      return v
    }
  await p.evaluate(() => {
    game.state.d.money = 5000
    at('lacova', 6)
    game.enterCar(game.mine)
  })
  await w(700)
  console.log('gas', await pulsa('#bGas', 1500))
  console.log('freno', await pulsa('#bBrake', 700))
  await pulsa('#bGear', 60)
  console.log('R+gas', await pulsa('#bGas', 1500))
  console.log('freno en R', await pulsa('#bBrake', 900))
  await pulsa('#bGear', 60)
  console.log('D+freno largo', await pulsa('#bBrake', 1600))
  await p.keyboard.down('KeyS')
  await w(900)
  console.log('tecla S', await p.evaluate(() => game.car.v.toFixed(2) + document.querySelector('#gear').textContent))
  await p.keyboard.up('KeyS')
  await p.keyboard.down('KeyW')
  await w(1500)
  console.log('tecla W', await p.evaluate(() => game.car.v.toFixed(2) + document.querySelector('#gear').textContent))
  await p.keyboard.up('KeyW')
  await pulsa('#rNext', 60)
  console.log(await p.textContent('#rDial'))
  await pulsa('#rOff', 60)
  console.log(await p.textContent('#rDial'))
  await pulsa('#rOff', 60)
  console.log(await p.textContent('#rDial'))
  console.log(
    await p.evaluate(() => {
      game.exitCar(true)
      game.save()
      const d = JSON.parse(localStorage.getItem('castellbell.v1'))
      return JSON.stringify([d.radio, d.dentro, d.car, game.me.root.scale.x, game.me.root.parent === game.scene])
    }),
  )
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
  console.log(await p.evaluate(() => game.mine.m.name + ' ' + game.state.d.money))
}
