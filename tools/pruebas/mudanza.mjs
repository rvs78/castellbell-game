// Mudanza: la dirección antigua avisa y lleva la partida y el idioma a la nueva. En local, la antigua es 127.0.0.1 con ?antigua y la nueva, localhost.
export default async (p, shot) => {
  let mal = 0
  const di = (q, v) => (console.log(q, v), (mal += v ? 0 : 1)),
    nueva = p.url(),
    vieja = nueva.replace('localhost', '127.0.0.1') + '&antigua',
    guardada = () => p.evaluate(() => JSON.parse(localStorage.getItem('castellbell.v1') ?? 'null')),
    ficha = () => p.locator('#sheet .card').textContent(),
    aLaVieja = async () => {
      await p.goto(vieja)
      await p.waitForSelector('[data-k=mudar]')
    },
    muda = async () => {
      await p.click('[data-k=mudar]')
      await p.waitForURL(u => u.hostname === 'localhost')
      await p.waitForSelector('#home')
    }
  if (!nueva.includes('localhost')) throw new Error('Esta prueba solo corre en local')
  di('la dirección nueva no avisa de nada', !(await p.locator('.mudanza').count()))
  await aLaVieja()
  di('la antigua avisa de la mudanza', (await p.locator('.mudanza').textContent()).includes('castellbell.vercel.app'))
  di('sin partida, solo ofrece ir', (await p.textContent('[data-k=mudar]')) === 'Ir allí')
  await p.evaluate(async () => {
    const { newSave, State } = await import('/src/systems/state.ts'),
      { heroLook } = await import('/src/player/people.ts'),
      d = { ...newSave({ ...heroLook(0), name: 'Jordi' }), day: 4, money: 777 }
    new State(d, localStorage).save()
    localStorage.setItem('castellbell.idioma', 'ca')
  })
  await p.reload()
  await p.waitForSelector('[data-k=mudar]')
  di('con partida, ofrece llevarla', (await p.textContent('[data-k=mudar]')) === 'Llevar mi partida')
  await p.waitForTimeout(600)
  await shot('antigua')
  await muda()
  await p.waitForSelector('#sheet .card')
  di('la nueva dice que la partida ha llegado', /ya está aquí.*Jordi, día 4, 777/.test(await ficha()))
  di('la deja guardada', (await guardada())?.money === 777)
  di('y con ella, el idioma', (await p.getAttribute('[data-l=ca]', 'aria-pressed')) === 'true')
  di('el enlace no se queda en la barra', !new URL(p.url()).hash)
  await p.waitForTimeout(500)
  await shot('llegada')
  await p.click('#sheet .opt:last-child')
  di('se puede continuar', (await p.textContent('[data-k=continue]')).includes('Jordi, día 4'))
  // la nueva ya tiene otra partida: pregunta antes de sustituirla
  await p.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('castellbell.v1'))
    d.money = 555
    localStorage.setItem('castellbell.v1', JSON.stringify(d))
  })
  await aLaVieja()
  await muda()
  await p.waitForSelector('#sheet .card')
  const t = await ficha()
  di('si ya había partida, pregunta', t.includes('Partida encontrada') && t.includes('777') && /Sustituirá.*555/.test(t))
  di('y no la toca hasta saberlo', (await guardada())?.money === 555)
  await shot('pregunta')
  await p.click('#sheet .opt.main')
  await p.waitForFunction(() => game.state && game.mode === 'walk', null, { timeout: 60000 })
  di('al aceptar se juega con la que llega', (await p.evaluate(() => game.state.d.money)) === 777)
  // enlace incompleto
  await p.goto('about:blank')
  await p.goto(nueva + '#p=CV1%3AAAAA%3A&l=es')
  await p.waitForSelector('#sheet .card')
  di('un enlace roto lo dice y no borra nada', (await ficha()).includes('no ha llegado') && (await guardada())?.money === 777)
  if (mal) throw new Error(`${mal} comprobaciones no se cumplen`)
}
