// Personal con nombre: quién atiende en cada local, su voz y los camareros de las terrazas.
import { comprueba, start } from './lib.mjs'
const CASOS = [
  ['lacova', 11, ['Yria', 'Yebes'], [1.1, 2.6, 1.2]],
  ['lacova', 18, ['Ana', 'Juan'], [1.1, 4.2, 1.9]],
  ['jackpot', 20, ['Mati', 'Silvia'], [-1.6, 1.7, Math.PI]],
  ['refugi', 12, ['Elenin'], [-1.6, -1.2, Math.PI]],
  ['bonarea', 12, ['Loli'], [-2.4, 4.9, -Math.PI / 2]],
  ['calmisto', 12, ['Luis Antonio'], [-0.2, -0.5, Math.PI]],
  ['forn', 9, ['Carla', 'Mireia', 'Txell'], [-0.6, 1, Math.PI]],
  ['forn', 17, ['Carla', 'Txell'], [-0.6, 1, Math.PI]],
]
export default async (p, foto) => {
  const { ok, fin } = comprueba(),
    D = (f, a) => p.evaluate(f, a)
  await start(p)
  await D(() => {
    window.oido = []
    const v = game.ui.onVoz
    game.ui.onVoz = (r, t) => (oido.push(r), v(r, t))
  })
  for (const [id, hora, quien, [x, z, yaw]] of CASOS) {
    await D(
      async ([id, hora]) => {
        game.state.d.hour = hora
        const q = game.map.place(id)
        await game.act.enter(q, q.kind)
      },
      [id, hora],
    )
    const r = await p
      .waitForFunction(
        quien => {
          const L = game.room.guests.filter(q => q.fijo)
          return (
            L.length >= quien.length &&
            L.every(q => q.a.id) &&
            quien.every(n => L.some(q => q.name === n && q.a.cara !== undefined)) &&
            L.map(q => q.fijo.id)
          )
        },
        quien,
        { timeout: 12000 },
      )
      .then(h => h.jsonValue())
      .catch(() => null)
    ok(`${id} a las ${hora}: ${quien.join(' y ')}`, !!r, JSON.stringify(r))
    ok(`${id}: saluda con su voz`, await D(k => oido.includes(k), r?.[0]))
    await D(
      ([x, z, yaw]) => {
        game.x = x
        game.z = z
        game.yaw = game.camYaw = yaw
        game.camPitch = 0.12
        // sin el protagonista delante se ve quién atiende
        game.me.root.visible = false
      },
      [x, z, yaw],
    )
    await p.waitForTimeout(500)
    await foto(`${id}-${hora}`)
    await D(() => (game.me.root.visible = true))
    // pedir en la barra: la frase es la de quien atiende
    if (id !== 'bonarea' && id !== 'calmisto') {
      await D(() => {
        oido.length = 0
        void game.act.roomSpot('order')
      })
      await p.waitForSelector('#sheet .opts')
      ok(`${id}: pregunta quien está más cerca`, await D(L => L.includes(oido[0]), r ?? []))
      await p.locator('#sheet .opts .opt').last().click()
    }
    await D(() => game.act.leave())
    await p.waitForTimeout(500)
  }
  // terraza
  for (const [hora, n] of [
    [12, 'Juan'],
    [18, 'Yebes'],
  ]) {
    const visto = await D(
      async ([hora, n]) => {
        game.state.d.hour = hora
        const q = game.map.place('lacova')
        tp(q.x + q.nx * 6, q.z + q.nz * 6)
        for (let i = 0; i < 40; i++) {
          await new Promise(r => setTimeout(r, 250))
          const a = game.life.scenes.actors.find(o => o.s.id === 'camarero' && o.s.fijo)
          if (a?.name === n || (i === 39 && a)) return a.name
        }
        return null
      },
      [hora, n],
    )
    ok(`terraza de La Cova a las ${hora}: ${n}`, visto === n, visto)
  }
  fin()
}
