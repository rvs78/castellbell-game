// El nombre de quien juega en las partidas de antes del aviso: se pregunta una vez, y el no se respeta.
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
    guardada = q => q.evaluate(() => JSON.parse(localStorage.getItem('castellbell.v1'))),
    /** Espera al envío que lleva la partida. */
    firma = async l => {
      for (const tope = Date.now() + 20000; Date.now() < tope; await p.waitForTimeout(200)) {
        const x = l.find(y => y.e.some(par => par[0] === 'partida'))
        if (x) return x.n ?? ''
      }
      return null
    }

  // partidas de antes del aviso
  const n = await abre({ width: 844, height: 390 })
  const vieja = await n.q.evaluate(async () => {
    const { newSave } = await import('/src/game.ts'),
      { heroLook } = await import('/src/player/people.ts')
    return newSave({ ...heroLook(0), name: 'Senglar 7' })
  })
  await n.c.close()
  ok('la partida de antes no dice nada del nombre', vieja.look.apodo === undefined)
  for (const [boton, espera] of [
    ['De acuerdo', 'Senglar 7'],
    ['No enviarlo', ''],
  ]) {
    const x = await abre({ width: 844, height: 390 }, vieja)
    await x.q.click('[data-k=continue]')
    await x.q.waitForSelector('.card', { timeout: 60000 })
    ok(`partida de antes: pregunta con el nombre (${boton})`, /Senglar 7/.test(await x.q.locator('.card').innerText()))
    ok(
      'hasta responder no sale nada',
      x.envios.every(e => !e.n),
    )
    if (espera) await x.q.screenshot({ path: 'capturas/nombreviejo/ficha.png', timeout: 25000 })
    await x.q.getByRole('button', { name: boton }).click()
    await calle(x.q)
    ok(`«${boton}» se respeta`, (await firma(x.envios)) === espera && x.envios.every(e => (e.n ?? '') === espera || !e.n))
    ok('queda guardado', (await guardada(x.q)).look.apodo === !!espera)
    if (!espera) {
      await x.q.reload()
      await x.q.waitForSelector('[data-k=continue]', { timeout: 60000 })
      await x.q.click('[data-k=continue]')
      await calle(x.q)
      ok('no lo vuelve a preguntar', (await x.q.locator('.card').count()) === 0 && x.envios.every(e => !e.n))
    }
    await x.c.close()
  }
  fin()
}
