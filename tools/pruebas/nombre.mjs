// El nombre de quien juega: se avisa al escribirlo, solo viaja el escrito y las partidas de antes lo preguntan una vez.
import { comprueba } from './lib.mjs'
export default async p => {
  const { ok, fin } = comprueba(),
    aqui = `${p.url()}&cuenta`,
    b = p.context().browser()
  await p.goto('about:blank')
  const abre = async (viewport, partida) => {
    const c = await b.newContext({ viewport, hasTouch: true, isMobile: true }),
      envios = []
    await c.route('**/api/e', async r => {
      envios.push(JSON.parse(r.request().postData() ?? 'null'))
      await r.fulfill({ status: 204 })
    })
    const q = await c.newPage()
    if (partida)
      await q.addInitScript(
        d => localStorage.getItem('castellbell.v1') || localStorage.setItem('castellbell.v1', d),
        JSON.stringify(partida),
      )
    await q.goto(aqui)
    await q.waitForSelector('[data-k=new]', { timeout: 60000 })
    return { c, q, envios }
  }
  const calle = q => q.waitForFunction(() => window.game.state && window.game.mode === 'walk', null, { timeout: 60000 }),
    /** Espera al envío que lleva la partida. */
    firma = async l => {
      for (const tope = Date.now() + 20000; Date.now() < tope; await p.waitForTimeout(200)) {
        const x = l.find(y => y.e.some(par => par[0] === 'partida'))
        if (x) return x.n ?? ''
      }
      return null
    }

  // partida nueva, en horizontal: el aviso está junto al campo y se firma con lo escrito
  const a = await abre({ width: 844, height: 390 })
  await a.q.click('[data-k=new]')
  await a.q.waitForSelector('#avisoNombre')
  const dice = await a.q.locator('#avisoNombre').innerText()
  ok('bajo el nombre se avisa de quién lo ve y cuánto tiempo', /El autor del juego verá este nombre/.test(dice) && /30 días/.test(dice))
  const cabe = q =>
    q.evaluate(() => {
      const r = s => document.querySelector(s).getBoundingClientRect(),
        t = r('#avisoNombre'),
        c = r('#maker .body'),
        g = r('#maker .panel > .big')
      return {
        aviso: t.height > 10 && t.right <= innerWidth && t.bottom <= innerHeight,
        cuerpo: Math.round(c.height),
        boton: g.bottom <= innerHeight,
      }
    })
  const h = await cabe(a.q)
  ok('en horizontal se lee entero y queda sitio para elegir', h.aviso && h.boton && h.cuerpo > 110, JSON.stringify(h))
  await a.q.waitForTimeout(1200)
  await a.q.screenshot({ path: 'capturas/nombre/horizontal.png', timeout: 25000 })
  await a.q.fill('#maker input[type=text]', 'Senglar 7')
  await a.q.click('#maker .panel > .big')
  await calle(a.q)
  ok('la partida nueva va firmada con el nombre escrito', (await firma(a.envios)) === 'Senglar 7')
  ok('antes de escribirlo no salió ningún nombre', !a.envios[0].n && a.envios[0].e[0][0] === 'visita')
  const partida = await a.q.evaluate(() => (window.game.save(), JSON.parse(localStorage.getItem('castellbell.v1'))))
  ok('la partida recuerda que se sabe', partida.look.apodo === true)
  await a.c.close()

  // sin tocar el nombre, en vertical: el de serie no viaja
  const v = await abre({ width: 390, height: 844 })
  await v.q.click('[data-k=new]')
  await v.q.waitForSelector('#avisoNombre')
  const w = await cabe(v.q)
  ok('en vertical también se lee entero', w.aviso && w.boton && w.cuerpo > 110, JSON.stringify(w))
  await v.q.waitForTimeout(1200)
  await v.q.screenshot({ path: 'capturas/nombre/vertical.png', timeout: 25000 })
  await v.q.click('#maker .panel > .big')
  await calle(v.q)
  ok('un nombre de serie no viaja', (await firma(v.envios)) === '')
  await v.c.close()
  fin()
}
