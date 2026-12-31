// Pantalla completa: botón de la portada, recuerdo al continuar, ajuste y ficha del iPhone.
export default async (p, shot) => {
  let mal = 0
  const di = (q, v) => (console.log(q, v), (mal += v ? 0 : 1)),
    dentro = () => p.evaluate(() => !!document.fullscreenElement),
    espera = v =>
      p
        .waitForFunction(v => !!document.fullscreenElement === v, v, { timeout: 8000 })
        .then(
          () => true,
          () => false,
        ),
    boton = '#home > .pantalla',
    ajustes = async () => {
      await p.click('#menu')
      await p.locator('#sheet .opt', { hasText: 'Ajustes' }).click()
      return p.locator('#sheet .opt', { hasText: 'Pantalla completa' })
    }
  await p.waitForSelector(boton)
  await shot('portada')
  di('la portada no entra sola', !(await dentro()))
  di('dice quién la hizo', (await p.locator('[data-k=info]').textContent()).includes('hecha por Rubén'))
  await p.click(boton)
  di('el botón entra', await espera(true))
  di('y pasa a ofrecer la salida', (await p.getAttribute(boton, 'aria-label')) === 'Salir de la pantalla completa')
  await p.click(boton)
  di('el botón sale', await espera(false))
  await p.click(boton)
  await espera(true)
  await p.reload()
  await p.waitForSelector(boton)
  di('al recargar espera un toque', !(await dentro()))
  await p.click('[data-k=new]')
  di('vuelve al elegir personaje', await espera(true))
  await p.waitForSelector('#maker')
  await p.click('.panel > .big')
  await p.waitForFunction(() => game.state && game.mode === 'walk', null, { timeout: 60000 })
  let f = await ajustes()
  di('Ajustes dice que sí', (await f.textContent()).includes('Sí'))
  await shot('ajustes')
  await f.click()
  di('Ajustes sale', await espera(false))
  f = p.locator('#sheet .opt', { hasText: 'Pantalla completa' })
  await p.waitForFunction(() => /completaNo/.test(document.querySelector('#sheet').textContent))
  await f.click()
  di('Ajustes entra', await espera(true))
  await p.evaluate(() => (game.save(), document.exitFullscreen()))
  await p.reload()
  await p.waitForSelector('[data-k=continue]')
  await p.click('[data-k=continue]')
  di('vuelve al continuar la partida', await espera(true))
  // un iPhone, imitado: sin pantalla completa y con su nombre de navegador
  const q = await p
    .context()
    .browser()
    .newContext({
      viewport: { width: 390, height: 844 },
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Version/26.0 Mobile/15E148 Safari/604.1',
    })
  await q.addInitScript(() => Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false }))
  const i = await q.newPage()
  await i.goto(p.url())
  await i.waitForSelector(boton)
  await i.click(boton)
  await i.waitForSelector('#sheet .card')
  di('en el iPhone explica el icono', (await i.locator('#sheet').textContent()).includes('Añadir a pantalla de inicio'))
  await i.waitForTimeout(500)
  await i.screenshot({ path: 'capturas/pantalla/iphone.png' })
  await q.close()
  if (mal) throw new Error(`${mal} comprobaciones no se cumplen`)
}
