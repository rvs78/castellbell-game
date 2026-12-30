// Fin de semana: corrillos y recados en la puerta del Jackpot, y La Cova llena por la mañana.
import { comprueba, start } from './lib.mjs'
/** Personas de la puerta que ya están en su sitio. */
const CUENTA = () => {
  const j = game.map.place('jackpot')
  return game.scene.children.filter(o => o.userData.corro && Math.hypot(o.position.x - j.x, o.position.z - j.z) < 14).length
}
export default async (p, foto) => {
  const { ok, fin } = comprueba(),
    D = (f, a) => p.evaluate(f, a),
    w = ms => p.waitForTimeout(ms),
    /** Personas en la puerta, según el contador del juego. */
    corro = () => D(CUENTA)
  await start(p)
  const Q = await D(() => game.quality)
  await D(() => {
    game.state.d.day = 1
    game.state.d.hour = 16.2
    at('jackpot', 9, 3)
  })
  await w(3000)
  ok('viernes a las cuatro no hay nadie esperando', (await corro()) === 0)
  await D(() => (game.state.d.hour = 18))
  const llena = await p
    .waitForFunction(`(${CUENTA})() >= ${Q ? 7 : 4}`, null, { timeout: 40000 })
    .then(() => true)
    .catch(() => false)
  ok('viernes tarde se llena', llena, await corro())
  await w(3500)
  await foto('viernes')
  const r = await D(async () => {
    const { personas } = await import('/src/systems/golpes.ts'),
      p = game.map.place('jackpot'),
      L = personas(game).filter(q => Math.hypot(q.x - p.x, q.z - p.z) < 12)
    const C = L.filter(q => q.a.enMano)
    return {
      total: C.length,
      manos: C.map(q => q.a.enMano),
      nombres: C.map(q => q.nombre),
      calzada: C.filter(q => {
        const r = game.map.nearestRoad(q.x, q.z)
        return r.d < r.w / 2
      }).length,
      dentro: C.filter(q => game.map.collide(q.x, q.z, 0.2, q.y).hit).length,
      juntos: C.some((a, i) => C.some((b, j) => j > i && Math.hypot(a.x - b.x, a.z - b.z) < 0.5)),
      x: C.find(q => q.nombre === 'Ricard')?.x,
      z: C.find(q => q.nombre === 'Ricard')?.z,
    }
  })
  ok('unos beben y otros fuman', r.manos.includes('botella') && r.manos.includes('cigarro'), JSON.stringify(r.manos))
  ok('nadie en la calzada, en una pared ni encima de otro', !r.calzada && !r.dentro && !r.juntos, JSON.stringify(r))
  ok('Ricard espera con un recado', r.x !== undefined, r.nombres.join(', '))
  // recado completo
  const antes = await D(() => ({ hechos: JSON.stringify([game.state.d.done, game.state.d.encargos?.hechos]), money: game.state.d.money }))
  await D(({ x, z }) => {
    tp(x, z + 0.1, 0, 0.2)
  }, r)
  await p.waitForFunction(() => /Ricard/.test(label() ?? ''), null, { timeout: 8000 }).catch(() => {})
  ok('se le puede echar una mano', await D(() => label() === 'Echar una mano a Ricard'), await D(() => label()))
  await D(() => void act())
  await p.waitForSelector('#sheet:not([hidden]) .opt')
  await foto('recado')
  await p.locator('#sheet:not([hidden]) .opt', { hasText: 'Hacerle el recado' }).click()
  await p.waitForFunction(() => game.act.job?.from === 'recado')
  for (let i = 0; i < 4 && (await D(() => !!game.act.job)); i++) {
    await D(() => {
      const s = game.act.job.stops[game.act.job.i]
      tp(s.x, s.z)
    })
    await w(700)
    await D(() => void act())
    await w(700)
    if (await D(() => !!game.act.job)) continue
  }
  const tras = await D(() => ({
    hechos: JSON.stringify([game.state.d.done, game.state.d.encargos?.hechos]),
    money: game.state.d.money,
    job: !!game.act.job,
  }))
  ok('el recado se termina y se cobra', !tras.job && tras.money > antes.money, `${antes.money} → ${tras.money}`)
  ok('no cuenta para los diez encargos', tras.hechos === antes.hechos, tras.hechos)
  await D(() => {
    document.querySelector('#sheet:not([hidden]) .close')?.click()
    game.state.d.day = 4
    game.state.d.hour = 18
    at('jackpot', 9, 3)
  })
  await w(2500)
  ok('entre semana la puerta está tranquila', (await corro()) === 0)
  // La Cova
  await D(() => {
    game.state.d.day = 2
    game.state.d.hour = 10.5
    at('lacova', 9, 2)
  })
  await w(Q ? 9000 : 6000)
  const t = await D(() => game.life.sitters.filter(s => s.s.place === 'lacova').length)
  ok('terraza de La Cova llena', t >= (Q ? 8 : 4), t)
  await foto('lacova')
  const cuenta = async dia => {
    await D(async dia => {
      game.state.d.day = dia
      game.state.d.hour = 10.5
      const q = game.map.place('lacova')
      await game.act.enter(q, q.kind)
    }, dia)
    await w(1500)
    return D(() => game.room.guests.length)
  }
  const sab = await cuenta(2)
  await D(() => {
    game.x = 0.9
    game.z = 6.6
    game.yaw = game.camYaw = Math.PI
    game.camPitch = 0.25
  })
  await w(2500)
  await foto('lacova-dentro')
  await D(() => game.act.leave())
  await w(1200)
  const lun = await cuenta(4)
  ok('dentro hay más gente el sábado que el lunes', sab >= lun + 6, `${sab} y ${lun}`)
  await D(() => game.act.leave())
  fin()
}
