// Compartir: botón de la portada, ficha con el código QR, enlace, copia, imagen e instalación en cada tipo de dispositivo.
export default async (p, shot) => {
  let mal = 0
  const di = (q, v) => (console.log(q, v), (mal += v ? 0 : 1)),
    B = '#home > .comparte',
    opciones = q => q.locator('#sheet .opt').allTextContents(),
    tiene = async (q, t) => (await opciones(q)).some(o => o.includes(t)),
    /** Otra visita, con lo que su navegador tenga de particular. */
    aqui = p.url(),
    otra = async (opts, antes, url = aqui) => {
      const c = await p
        .context()
        .browser()
        .newContext({ viewport: { width: 390, height: 844 }, ...opts })
      if (antes) await c.addInitScript(antes)
      const q = await c.newPage()
      q.on('pageerror', e => console.log('FALLO en otra visita:', e.message))
      await q.goto(url)
      await q.waitForSelector(B, { timeout: 60000 })
      await q.click(B)
      await q.waitForSelector('#sheet .qr img')
      return q
    }
  await p.waitForSelector(B)
  const cajas = await p.evaluate(() => [...document.querySelectorAll('#screens .intro')].map(e => e.getBoundingClientRect().toJSON()))
  di(
    'tres botones redondos sin pisarse',
    cajas.length === 3 && cajas.every((a, i) => cajas.every((b, j) => i === j || a.right <= b.left || b.right <= a.left)),
  )
  await shot('portada')
  await p.click(B)
  await p.waitForSelector('#sheet .qr img')
  await p.waitForFunction(() => document.querySelector('#sheet .qr img').naturalWidth > 0)
  di('la ficha enseña el código y la dirección', (await p.textContent('#sheet .qr')) === 'castellbell.vercel.app')
  di(
    'el código sale entero y cuadrado',
    await p.evaluate(() => {
      const r = document.querySelector('#sheet .qr img').getBoundingClientRect()
      return r.width > 150 && Math.abs(r.width - r.height) < 1
    }),
  )
  di('sin menú de compartir, no lo ofrece', !(await tiene(p, 'Compartir el enlace')))
  await p.waitForTimeout(500)
  await shot('ficha')
  const [d] = await Promise.all([p.waitForEvent('download'), p.locator('#sheet .opt', { hasText: 'Guardar el código QR' }).click()])
  await d.saveAs('capturas/comparte/' + d.suggestedFilename())
  di('guarda la imagen del código', d.suggestedFilename() === 'castellbell-city-qr.png')
  await p.waitForSelector('#sheet .card')
  di('y lo dice', (await p.textContent('#sheet .card')).includes('Imagen guardada'))
  await p.locator('#sheet .opt', { hasText: 'Instalar la app' }).click()
  di('sin aviso del navegador, explica el menú', (await p.textContent('#sheet .card')).includes('Añadir a pantalla de inicio'))
  // la portada deja de dibujarse: las demás visitas cargan mucho antes
  await p.goto('about:blank')
  // un Android: menú de compartir, aviso de instalación y portapapeles
  const a = await otra({ permissions: ['clipboard-read', 'clipboard-write'] }, () => {
    navigator.share = d => ((window.enviado = d), Promise.resolve())
    addEventListener('load', () => {
      const e = new Event('beforeinstallprompt', { cancelable: true })
      e.prompt = () => ((window.pedido = true), Promise.resolve())
      e.userChoice = Promise.resolve({ outcome: 'accepted' })
      dispatchEvent(e)
      window.frenado = e.defaultPrevented
    })
  })
  di('con menú de compartir, va primero', (await opciones(a))[0] === 'Compartir el enlace')
  await a.locator('#sheet .opt', { hasText: 'Compartir el enlace' }).click()
  di('envía la dirección oficial', (await a.evaluate(() => window.enviado?.url)) === 'https://castellbell.vercel.app/')
  await a.waitForSelector('#sheet .card')
  await a.locator('#sheet .opt', { hasText: 'Copiar la dirección' }).click()
  await a.waitForFunction(() => document.querySelector('#sheet .card')?.textContent.includes('Dirección copiada'))
  di('copia la dirección', (await a.evaluate(() => navigator.clipboard.readText())) === 'https://castellbell.vercel.app/')
  await a.locator('#sheet .opt', { hasText: 'Instalar la app' }).click()
  await a.waitForFunction(() => document.querySelector('#sheet .card')?.textContent.includes('Instalada'))
  di('instala con el aviso del navegador', await a.evaluate(() => window.pedido && window.frenado))
  await a.context().close()
  // un iPhone
  const i = await otra({
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Version/26.0 Mobile/15E148 Safari/604.1',
  })
  await i.locator('#sheet .opt', { hasText: 'Instalar la app' }).click()
  di('en el iPhone explica Safari', /Safari.*Añadir a pantalla de inicio/.test(await i.textContent('#sheet .card')))
  await i.waitForTimeout(400)
  await i.screenshot({ path: 'capturas/comparte/iphone.png' })
  await i.context().close()
  // ya instalada, y la dirección antigua
  const y = await otra({}, () => Object.defineProperty(Navigator.prototype, 'standalone', { get: () => true }))
  di('instalada, no lo vuelve a ofrecer', !(await tiene(y, 'Instalar')) && (await tiene(y, 'Copiar')))
  await y.context().close()
  if (aqui.includes('localhost')) {
    const v = await otra({}, null, aqui.replace('localhost', '127.0.0.1') + '&antigua')
    di(
      'la antigua comparte la nueva, sin instalarse',
      !(await tiene(v, 'Instalar')) && (await v.textContent('#sheet .qr')) === 'castellbell.vercel.app',
    )
    await v.context().close()
  }
  if (mal) throw new Error(`${mal} comprobaciones no se cumplen`)
}
