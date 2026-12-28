// La música empieza con el primer toque, se puede callar y se apaga al salir a la calle.
export default async (p, shot) => {
  const w = ms => p.waitForTimeout(ms),
    on = async () => ((await p.locator('.intro').count()) ? p.getAttribute('.intro', 'aria-pressed') : 'sin botón'),
    debe = async (q, v) => {
      const r = await on()
      console.log(q, r)
      if (r !== v) throw new Error(`${q}: se esperaba ${v}`)
    }
  await p.waitForSelector('[data-k=new]')
  const hay = await p.evaluate(() =>
    fetch('./music/playlist.json')
      .then(r => r.json())
      .then(j => !!j.intro),
  )
  console.log('tema declarado', hay)
  if (!hay) return
  await p.waitForSelector('.intro')
  await p.mouse.click(420, 30)
  await w(900)
  await debe('tras el primer toque', 'true')
  await shot('portada')
  await p.click('.intro')
  await w(300)
  await debe('al callarla', 'false')
  await p.click('.intro')
  await w(500)
  await debe('al reanudarla', 'true')
  await p.evaluate(() => document.querySelector('[data-k=new]').click())
  await w(1500)
  await debe('en el creador', 'true')
  await shot('creador')
  await p.evaluate(() => document.querySelector('#maker .big').click())
  await w(3000)
  await debe('en la calle', 'sin botón')
}
