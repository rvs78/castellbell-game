// Dedos de verdad: bajar de un coche robado sin volver a cogerlo, abrir la mochila, acción con dos dedos, andar frente a correr y pescar.
import { comprueba, start } from './lib.mjs'
export default async (p, shot) => {
  const { ok, fin } = comprueba()
  await start(p)
  const cdp = await p.context().newCDPSession(p),
    D = (f, a) => p.evaluate(f, a),
    w = ms => p.waitForTimeout(ms),
    T = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }),
    centro = s =>
      D(s => {
        const r = [...document.querySelectorAll(s)].at(-1)?.getBoundingClientRect()
        return r?.width ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null
      }, s),
    dedo = async (q, ms = 90) => {
      await T('touchStart', [q])
      await w(ms)
      await T('touchEnd', [])
    }
  // coche ajeno: un toque para bajar no puede volver a robarlo
  await D(() => at('lacova', 6))
  await w(900) // los coches de la fila aparecen al acercarse
  await D(() => {
    const lejos = v => Math.hypot(v.x - game.x, v.z - game.z),
      v = game.life.parked.filter(v => !v.owned && !v.m.two).sort((a, b) => lejos(a) - lejos(b))[0],
      [s, c] = v.dir
    tp(v.x + c * 1.9, v.z - s * 1.9)
  })
  await w(900)
  await dedo(await centro('#act'))
  await w(1500)
  ok('sube con el dedo', await D(() => !!game.car))
  const salir = await centro('#bExit')
  await dedo(salir)
  await w(250)
  await dedo(salir)
  await w(1500)
  ok('baja y no lo vuelve a robar', await D(() => !game.car && game.state.d.faltas.robos.length === 1))
  await shot('bajado')
  // mochila: el dedo que la abre no elige nada
  await dedo(await centro('#bBag'), 300)
  await w(500)
  ok('la mochila sigue abierta', await D(() => !document.querySelector('#sheet').hidden))
  await dedo(await centro('#sheet .opt'))
  await w(700)
  ok('se cierra y no hace nada más', await D(() => document.querySelector('#sheet').hidden && !game.car))
  // andar y correr con la palanca al máximo
  const H = await D(() => innerHeight),
    A = { x: 70, y: H - 130 },
    B = { x: 70, y: H - 210 },
    mide = async () => {
      await D(() => {
        at('lacova', 5)
        game.state.d.hambre = game.state.d.energia = 100
        game.camYaw += 1.5
      })
      await T('touchStart', [A])
      await T('touchMove', [B])
      await w(1000)
      let v = 0
      for (let i = 0; i < 5; i++) {
        v = Math.max(v, await D(() => game.speed))
        await w(120)
      }
      return v
    }
  const anda = await mide()
  await T('touchEnd', [])
  await dedo(await centro('#bRun'))
  const corre = await mide()
  await shot('corriendo')
  ok('correr triplica el paso', corre > anda * 2.6, `${anda.toFixed(1)} y ${corre.toFixed(1)} m/s`)
  ok('la vista acompaña', await D(() => +document.querySelector('#prisa').style.opacity > 0.6))
  await T('touchEnd', [])
  await dedo(await centro('#bRun'))
  // la acción responde con el otro dedo en la palanca, cuando no hay `click`
  await D(() => at('ajuntament', 1.5))
  await w(1200)
  const a = await centro('#act')
  await T('touchStart', [{ ...A, id: 0 }])
  await T('touchStart', [
    { ...A, id: 0 },
    { ...a, id: 1 },
  ])
  await w(80)
  await T('touchEnd', [])
  await w(700)
  ok('acción con dos dedos', await D(() => !!game.room || game.mode === 'busy'))
  await p.waitForFunction(() => game.room && game.mode === 'walk')
  await D(() => game.act.leave())
  await p.waitForFunction(() => !game.room && game.mode === 'walk')
  // pesca: ofrecerla, abrirla y lanzar con dos toques
  await D(() => tp(20.1, -1173.5, 3.1, 0.3))
  await w(900)
  ok('se ofrece pescar', (await D(() => label()))?.includes('Pescar'))
  await dedo(await centro('#act'))
  await p.waitForSelector('#sheet:not([hidden]) .opt.main')
  await w(300)
  await dedo(await centro('#sheet .opt.main'))
  await p.waitForFunction(() => game.expuesto.pesca?.fase === 'lance', null, { timeout: 20000 })
  await w(600)
  await dedo(await centro('.escenario .accion'), 60)
  await w(700)
  ok('la barra sigue cargando sola', await D(() => game.expuesto.pesca.fase === 'lance'))
  await shot('cargando')
  await dedo(await centro('.escenario .accion'), 60)
  await w(700)
  ok('el segundo toque lanza', await D(() => game.expuesto.pesca.fase !== 'lance'))
  fin()
}
