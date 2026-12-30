// Coche averiado: humo por debajo del 10 %, fuego con cuenta atrás a cero, y quien sigue dentro muere.
import { start } from './lib.mjs'
export default async (p, shot) => {
  await start(p)
  const mal = [],
    ok = (n, v) => {
      console.log(n, v)
      if (!v) mal.push(n)
    },
    D = (f, a) => p.evaluate(f, a),
    sube = async () => {
      await D(() => tp(game.mine.x + 2, game.mine.z))
      await p.waitForTimeout(600)
      await D(() => act())
      await p.waitForFunction(() => game.mode === 'drive')
    }
  await D(() => {
    game.state.d.hour = 12
    window.corre = s => {
      for (let i = 0; i < s * 30; i++) game.step(1 / 30, false)
    }
    window.humos = 0
    const f = game.particulas.pon
    game.particulas.pon = function (c, e) {
      if (c === 'humo') humos++
      return f.call(this, c, e)
    }
  })
  await sube()
  await D(() => {
    game.car.health = 40
    corre(2)
  })
  ok('con el 40 % no sale humo', await D(() => humos === 0))
  await D(() => {
    game.car.health = 9
    corre(2)
    game.step(1 / 30, true)
  })
  ok('por debajo del 10 % sale humo', await D(() => humos > 4))
  ok('la barra lo dice', await D(() => document.querySelector('#hpn').textContent === '9 %'))
  await shot('humo')
  await D(() => {
    window.V = game.car
    game.car.health = 0
    corre(2)
  })
  ok('a cero avisa y cuenta atrás', await D(() => document.querySelector('#averia b')?.textContent === '3'))
  await p.waitForTimeout(300)
  await shot('fuego')
  // sale a tiempo y se aleja
  await D(() => {
    game.exitCar()
    game.x += V.dir[0] * -26
    game.z += V.dir[1] * -26
    game.y = game.map.ground(game.x, game.z, game.y + 2)
    game.yaw = game.camYaw = Math.atan2(V.dir[0], V.dir[1])
    corre(1.5)
  })
  ok('fuera del coche no hay aviso', await D(() => !document.querySelector('#averia') && V.health === 0))
  await D(() => corre(2.2))
  await shot('explota')
  const r = await D(() => ({
    e: game.state.d.energia,
    mio: !!game.mine,
    lost: game.act.lost,
    car: game.state.d.car,
    w: game.state.d.wanted,
  }))
  console.log(JSON.stringify(r))
  ok('quien sale a tiempo vive', r.e > 50)
  ok('el coche propio queda para el taller', !r.mio && r.lost && r.car.health === 20)
  ok('no trae estrellas', r.w === 0)
  // el taller lo devuelve
  await D(() => {
    game.bringCar(game.map.place('taller'))
    game.act.lost = false
  })
  ok('el taller lo recupera', await D(() => game.mine?.health === 20))
  // ahora se queda dentro
  await sube()
  await D(() => {
    game.car.health = 0
    corre(5.4)
  })
  await p.waitForTimeout(500)
  ok('quien se queda dentro muere', await D(() => !!document.querySelector('#muerte') && game.state.d.energia === 0))
  await shot('muerte')
  if (mal.length) throw new Error(mal.join(' | '))
}
