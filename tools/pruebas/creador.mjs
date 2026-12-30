// Pantalla de elección: cara, peinado, tipo de pelo, calvicie, barba y complementos.
export default async (p, foto0) => {
  const o = {},
    D = (f, a) => p.evaluate(f, a),
    // sin dibujar entre capturas va mucho más rápido
    foto = async n => {
      await D(() => (game.post.render = game.r0))
      await p.waitForTimeout(350)
      await foto0(n)
      await D(() => (game.post.render = () => {}))
    },
    toca = async s => {
      await p.locator(s).first().scrollIntoViewIfNeeded()
      await p.locator(s).first().click()
      await p.waitForTimeout(500)
    },
    pelo = () =>
      D(() => {
        let mallas = 0
        game.me.root.traverse(m => m.isSkinnedMesh && m.visible && mallas++)
        return { mallas, pelo: game.me.body.pelo ?? '' }
      })
  await D(() => {
    game.r0 = game.post.render
    game.post.render = () => {}
  })
  await p.locator('[data-k="new"]').click()
  await p.waitForSelector('.presets button')
  o.tarjetas = (await p.locator('.presets button').count()) === 8
  await toca('[data-p="4"]')
  await toca('[data-tab="cabeza"]')
  const caras = await p.locator('[data-key="real"]').count()
  await toca('[data-mas]')
  o.masCaras = (await p.locator('[data-key="real"]').count()) > caras
  await toca('[data-key="real"][data-id="Male_Adult_13"]')
  o.peinados = (await p.locator('[data-o="peinado"]').count()) >= 14
  const antes = await pelo()
  await toca('[data-o="peinado"][data-v="calvo"]')
  o.calvo = (await pelo()).mallas > antes.mallas && (await p.locator('[data-o="rizo"]').count()) === 0
  await foto('calvo')
  await toca('[data-o="peinado"][data-v="Male_Adult_06"]')
  await toca('[data-o="rizo"][data-v="2"]')
  o.prestado = await p.waitForFunction(() => game.me.body.pelo === 'Male_Adult_06', null, { timeout: 8000 }).then(() => true)
  await toca('[data-o="barba"][data-v="4"]')
  await foto('barba')
  // una cara de melena larga no admite el rapado y lo suelta
  await toca('[data-o="peinado"][data-v="rapado"]')
  await toca('[data-key="real"][data-id="Male_Adult_01"]')
  o.suelta = (await p.locator('[data-o="peinado"][data-v=""]').getAttribute('aria-pressed')) === 'true'
  await toca('[data-tab="extra"]')
  await toca('[data-key="gorro"][data-v="1"]')
  await toca('[data-key="gafas"][data-v="1"]')
  await foto('extras')
  await toca('[data-tab="quien"]')
  await toca('[data-g="f"]')
  await toca('[data-r]')
  await foto('azar')
  o.ancho = await D(
    () =>
      document.documentElement.scrollWidth <= innerWidth &&
      document.querySelector('.panel .body').scrollWidth <= document.querySelector('.panel .body').clientWidth + 1,
  )
  await p.locator('#maker > .panel > .big').click()
  await p.waitForFunction(() => !document.querySelector('#maker'), null, { timeout: 15000 })
  console.log(JSON.stringify(o))
  if (Object.values(o).some(v => v !== true)) throw new Error('Falla el creador')
}
