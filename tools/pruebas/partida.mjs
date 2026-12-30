/** Guardado continuo, puerta del local, «Guardar y salir», continuar y finalizar. */
import { start } from './lib.mjs'
export default async (p, foto) => {
  await start(p)
  const D = (f, a) => p.evaluate(f, a),
    leida = () => D(() => JSON.parse(localStorage.getItem('castellbell.v1'))),
    pausa = async t => {
      await D(() => void game.act.menu())
      await p.getByText('Guardar y salir').click()
      if (t) await p.getByText(t).click()
    },
    o = {}
  // andar y que pase el tiempo, sin comprar nada
  await D(() => {
    tp(104, -30)
    for (let i = 0; i < 25; i++) game.step(1)
  })
  o.guardaSolo = Math.hypot((await leida()).pos[0] - 104, (await leida()).pos[2] + 30) < 12
  // al ocultar la página
  await D(() => {
    game.state.d.money = 321
    dispatchEvent(new Event('pagehide'))
  })
  o.alCerrar = (await leida()).money === 321
  // dentro de un local se anota la puerta
  await D(async () => {
    const l = game.map.place('lacova')
    await game.act.enter(l, l.kind)
    game.save()
  })
  const q = await leida()
  o.puerta = await D(q => {
    const l = game.map.place('lacova')
    return !!game.room && Math.hypot(q.pos[0] - l.x, q.pos[2] - l.z) < 3
  }, q)
  await pausa()
  await foto('salir')
  await Promise.all([p.waitForNavigation(), p.getByText('Salir y continuar otro día').click()])
  await p.waitForSelector('[data-k=continue]', { timeout: 60000 })
  await foto('portada')
  o.portada = /321/.test(await p.locator('[data-k=continue]').textContent())
  await p.click('[data-k=continue]')
  await p.waitForFunction(() => game.mode === 'walk')
  o.continua = await D(() => {
    const l = game.map.place('lacova')
    return game.state.d.money === 321 && Math.hypot(game.x - l.x, game.z - l.z) < 8
  })
  // llevar la partida con un código
  await pausa('Pasar a otro dispositivo')
  const codigo = await p.inputValue('#codigo')
  await p.getByText('Copiar el código').click()
  await p.getByText('Código copiado').waitFor()
  await foto('codigo')
  o.codigo = /^CV1:.{200,4000}:$/.test(codigo)
  await p.locator('#sheet .opt:last-child').click()
  await p.locator('#sheet .opt:last-child').click()
  await pausa('Finalizar la partida')
  await foto('finalizar')
  await Promise.all([p.waitForNavigation(), p.getByText('Finalizar y borrar').click()])
  await p.waitForSelector('[data-k=new]', { timeout: 60000 })
  o.finalizada = (await p.locator('[data-k=continue]').count()) === 0 && (await leida()) === null
  // traerla a un dispositivo vacío
  await foto('portada-vacia')
  await p.click('[data-k=traer]')
  await p.fill('#codigo', codigo.slice(0, -9))
  await p.getByText('Comprobar el código').click()
  o.incompleto = await p.getByText('está incompleto').isVisible()
  await foto('incompleto')
  await p.fill('#codigo', `Mi partida: ${codigo} adiós`)
  await p.getByText('Comprobar el código').click()
  await foto('encontrada')
  await p.getByText('Jugar', { exact: true }).click()
  await p.waitForFunction(() => game.mode === 'walk')
  o.traida = (await leida()).money === 321 && (await D(() => game.state.d.money)) === 321
  console.log(o)
}
