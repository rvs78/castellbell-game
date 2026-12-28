import { start } from './lib.mjs'
export default async (p, shot) => {
  p.setDefaultTimeout(30000)
  await start(p)
  await p.evaluate(() => {
    game.setQuality(1)
    game.state.d.quality = 1
    at('casino', 7, 0, -0.12)
    void game.act.menu()
  })
  const elegir = async t =>
    p
      .locator('.card button')
      .filter({ hasText: t })
      .first()
      .evaluate(b => b.click())
  await elegir('Ruta del Borràs')
  await elegir('Activar ruta')
  await p.waitForTimeout(1200)
  await shot('casino')
  for (const [i, id] of ['casino', 'ajuntament', 'jackpot'].entries()) {
    await p.evaluate(id => at(id, 2), id)
    await p.waitForFunction(i => game.act.spot?.t === ['Recoger el programa', 'Sellar el programa', 'Entregar el programa'][i], i, {
      timeout: 15000,
    })
    await p.evaluate(() => game.act.fire())
    if ((await p.evaluate(() => game.state.d.ruta.etapa)) !== i + 1) throw Error('Etapa incorrecta en ' + id)
  }
  await p.evaluate(() => {
    game.state.addWanted(5)
    game.half()
  })
  if ((await p.locator('#wanted i.on').count()) !== 5) throw Error('Faltan estrellas')
  await shot('alerta')
  console.log('3 etapas, 5 estrellas')
}
