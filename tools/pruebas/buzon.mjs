// Buzón para escribir al autor, con clave de prueba y el servicio de correo simulado: no se envía nada.
export default async (p, shot) => {
  let mal = 0
  const di = (q, v) => (console.log(q, v), (mal += v ? 0 : 1)),
    INFO = '[data-k=info]',
    CLAVE = '00000000-0000-4000-8000-000000000000',
    aqui = p.url(),
    opciones = q => q.locator('#sheet .opt').allTextContents(),
    elige = (q, t) => q.locator('#sheet .opt', { hasText: t }).click(),
    /** Espera a que la ficha abierta diga algo. */
    dice = (q, t) =>
      q
        .waitForFunction(t => !document.querySelector('#sheet').hidden && document.querySelector('#sheet').textContent.includes(t), t, {
          timeout: 8000,
        })
        .then(
          () => true,
          () => false,
        ),
    cabe = q =>
      q.evaluate(() => {
        const c = document.querySelector('#sheet .card').getBoundingClientRect()
        return c.top >= 0 && c.bottom <= innerHeight && c.left >= 0 && c.right <= innerWidth
      })

  await p.waitForSelector(INFO)
  await p.goto('about:blank')
  const c = await p
      .context()
      .browser()
      .newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }),
    pedidos = []
  let responde = 200
  await c.route('https://api.web3forms.com/**', async r => {
    pedidos.push(r.request().postData() ?? '')
    await r.fulfill({
      status: responde,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ success: responde === 200 }),
    })
  })
  const q = await c.newPage()
  q.on('pageerror', e => console.log('FALLO en el buzón:', e.message))
  q.on(
    'request',
    r =>
      /web3forms/.test(r.url()) ||
      (!r.url().startsWith(new URL(aqui).origin) && !/^(data|blob):/.test(r.url()) && console.log('SALE A', r.url())),
  )
  await q.goto(`${aqui}&buzon=${CLAVE}`)
  await q.waitForSelector(INFO, { timeout: 60000 })
  di('con clave, la portada anuncia el contacto', (await q.textContent(INFO)).endsWith('Créditos, novedades y contacto'))
  const abre = async () => {
    await q.click(INFO)
    await dice(q, 'Sobre el juego')
    await elige(q, 'Escribir al autor')
    await q.waitForSelector('#bzTexto')
  }
  await q.click(INFO)
  await dice(q, 'Sobre el juego')
  di('los créditos explican el buzón', (await q.textContent('#sheet .card')).includes('Web3Forms'))
  await elige(q, 'Escribir al autor')
  await q.waitForSelector('#bzTexto')
  di('avisa de la privacidad', (await q.textContent('#sheet .card')).includes('No escribas datos personales'))
  di('y del permiso de un adulto', (await q.textContent('#sheet .buzon')).includes('Si eres menor'))
  di(
    'la trampa no se ve',
    await q.evaluate(() => {
      const r = document.querySelector('#bzWeb').getBoundingClientRect()
      return r.right < 0 && document.querySelector('#bzWeb').tabIndex === -1
    }),
  )
  di('la ficha cabe', await cabe(q))
  await q.screenshot({ path: 'capturas/buzon/buzon.png' })
  await elige(q, 'Enviar')
  di('vacío, pide el mensaje', (await dice(q, 'Escribe el mensaje')) && !pedidos.length)
  await q.fill('#bzTexto', 'Faltan bancos a la sombra en la plaça de Barcelona')
  di('cuenta las letras', (await q.textContent('#bzCuenta')) === '50 de 1000')
  await q.fill('#bzCorreo', 'vecina')
  await elige(q, 'Enviar')
  di('con un correo a medias, lo dice', (await dice(q, 'correo no parece')) && !pedidos.length)
  di(
    'y conserva lo escrito',
    (await q.inputValue('#bzTexto')).startsWith('Faltan bancos') && (await q.inputValue('#bzCorreo')) === 'vecina',
  )
  await q.focus('#bzTexto')
  await q.keyboard.press('Escape')
  di('Escape al escribir no cierra la ficha', await q.isVisible('#bzTexto'))
  await q.fill('#bzCorreo', '')
  await q.waitForTimeout(3100)
  responde = 500
  await elige(q, 'Enviar')
  di('si el servicio falla, lo dice y no pierde el mensaje', (await dice(q, 'No se ha podido enviar')) && pedidos.length === 1)
  di('sigue escrito', (await q.inputValue('#bzTexto')).startsWith('Faltan bancos'))
  responde = 200
  await q.selectOption('#bzMotivo', '1')
  await q.fill('#bzCorreo', 'vecina@ejemplo.org')
  await elige(q, 'Enviar')
  di('enviado, da las gracias', (await dice(q, 'Mensaje enviado')) && pedidos.length === 2)
  di('y dice que responderá', (await q.textContent('#sheet .card')).includes('te responderá'))
  await q.screenshot({ path: 'capturas/buzon/enviado.png' })
  const campos = [...pedidos[1].matchAll(/name="([^"]+)"\r\n\r\n([^\r]*)/g)].map(m => [m[1], m[2]]),
    v = Object.fromEntries(campos)
  console.log('campos enviados:', campos.map(m => m[0]).join(', '))
  di(
    'viajan solo los campos declarados',
    campos
      .map(m => m[0])
      .sort()
      .join() ===
      ['Diálogos', 'Dirección', 'Dispositivo', 'Mensaje', 'Motivo', 'Versión', 'access_key', 'email', 'from_name', 'subject'].sort().join(),
  )
  di(
    'con su contenido',
    v.access_key === CLAVE &&
      v.Mensaje === 'Faltan bancos a la sombra en la plaça de Barcelona' &&
      v.email === 'vecina@ejemplo.org' &&
      v.Motivo === 'Algo falla' &&
      v.subject === 'Castellbell City: Algo falla' &&
      /^\d+\.\d+$/.test(v.Versión),
  )
  await elige(q, 'Cerrar')
  await dice(q, 'Sobre el juego')
  await elige(q, 'Escribir al autor')
  await q.waitForSelector('#bzTexto')
  di('al volver, avisa de la espera', await dice(q, 'Acabas de enviar'))
  await q.fill('#bzTexto', 'Otro mensaje seguido del anterior')
  await elige(q, 'Enviar')
  di('y no deja enviar otro seguido', (await dice(q, 'Acabas de enviar')) && pedidos.length === 2)
  await elige(q, 'Cerrar')
  await dice(q, 'Sobre el juego')
  await elige(q, 'Cerrar')

  // un programa que rellena la casilla oculta recibe un sí y no envía nada
  await q.evaluate(() => localStorage.removeItem('castellbell.buzon'))
  await abre()
  await q.fill('#bzTexto', 'Mensaje escrito por un programa')
  await q.evaluate(() => {
    const e = document.querySelector('#bzWeb')
    e.value = 'https://ejemplo.org'
    e.dispatchEvent(new Event('input'))
  })
  await q.waitForTimeout(3100)
  await elige(q, 'Enviar')
  di('la casilla oculta frena a los programas', (await dice(q, 'Mensaje enviado')) && pedidos.length === 2)
  await elige(q, 'Cerrar')
  await dice(q, 'Sobre el juego')
  await elige(q, 'Cerrar')

  // en horizontal, con poca altura
  await q.setViewportSize({ width: 740, height: 360 })
  await q.waitForTimeout(300)
  await q.screenshot({ path: 'capturas/buzon/portada-horizontal.png' })
  await abre()
  di('tumbado, la ficha cabe', await cabe(q))
  di(
    'y se llega al botón de enviar',
    await q.evaluate(() => {
      const c = document.querySelector('#sheet .card'),
        b = document.querySelector('#sheet .opt.main')
      b.scrollIntoView({ block: 'end' })
      const r = b.getBoundingClientRect(),
        k = c.getBoundingClientRect()
      return r.top >= k.top && r.bottom <= k.bottom + 1
    }),
  )
  await q.screenshot({ path: 'capturas/buzon/buzon-horizontal.png' })
  await c.close()
  if (mal) throw new Error(`${mal} comprobaciones no se cumplen`)
}
