// Sobre el juego: créditos con versión y novedades, desde la portada y desde el menú.
export default async (p, shot) => {
  let mal = 0
  const di = (q, v) => (console.log(q, v), (mal += v ? 0 : 1)),
    INFO = '[data-k=info]',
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

  // portada, sin clave: créditos, versión y novedades
  await p.waitForSelector(INFO)
  di(
    'la portada anuncia las novedades y el contacto',
    (await p.textContent(INFO)) === 'Obra no oficial hecha por Rubén. Créditos, novedades y contacto',
  )
  await p.click(INFO)
  await dice(p, 'Sobre el juego')
  const t = await p.textContent('#sheet .card'),
    o = await opciones(p)
  di('los créditos dicen la versión', /Versión \d+\.\d+ · \d+ de [a-z]+ de 20\d\d/.test(t))
  di(
    'ofrece escribir al autor y las novedades',
    ['Escribir al autor', 'Novedades'].every(n => o.some(x => x.includes(n))) && t.includes('Web3Forms'),
  )
  await shot('creditos')
  await elige(p, 'Novedades')
  await p.waitForSelector('#sheet .nov')
  di('enseña las dos últimas versiones', (await p.locator('#sheet .nov h3').count()) === 2)
  di('la ficha cabe', await cabe(p))
  await shot('novedades')
  await elige(p, 'Ver versiones anteriores')
  await p.waitForFunction(() => document.querySelectorAll('#sheet .nov h3').length > 2)
  di('y después todas, hasta la primera', /^Versión 1\.0 /.test(await p.locator('#sheet .nov h3').last().textContent()))
  di(
    'la lista larga se recorre con el dedo',
    await p.evaluate(() => {
      const c = document.querySelector('#sheet .card')
      return c.scrollHeight > c.clientHeight && c.getBoundingClientRect().bottom <= innerHeight
    }),
  )
  await shot('todas')
  await elige(p, 'Cerrar')
  di('al cerrar vuelve a los créditos', await dice(p, 'Sobre el juego'))
  await elige(p, 'Cerrar')

  // dentro del juego, desde el menú
  await p.click('[data-k=new]')
  await p.waitForSelector('#maker')
  await p.click('.panel > .big')
  await p.waitForFunction(() => game.state && game.mode === 'walk', null, { timeout: 60000 })
  await p.click('#menu')
  await elige(p, 'Sobre el juego')
  di('el menú abre la misma ficha', (await dice(p, 'Versión')) && (await opciones(p)).some(o => o.includes('Novedades')))
  await elige(p, 'Novedades')
  di('con sus novedades', await p.waitForSelector('#sheet .nov').then(() => true))
  if (mal) throw new Error(`${mal} comprobaciones no se cumplen`)
}
