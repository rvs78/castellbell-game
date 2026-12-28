// Chat: dos personas hablan contra el servidor local (cd servidor/chat && npm install && npm run dev).
import { ligero, start } from './lib.mjs'
const SERVIDOR = 'http://localhost:8787'
export default async (p, foto) => {
  const mal = [],
    ok = (n, v) => {
      console.log(n, v)
      if (!v) mal.push(n)
    }
  try {
    await fetch(SERVIDOR)
  } catch {
    throw new Error('Arranca antes el servidor: cd servidor/chat && npm install && npm run dev')
  }
  const url = u => {
      const q = new URL(u)
      q.searchParams.set('chat', 'ws://localhost:8787/sala')
      return q.href
    },
    v = p.viewportSize(),
    otra = await p.context().browser().newContext({ viewport: v }),
    q = await otra.newPage()
  const entra = async (w, apodo) => {
    await w.goto(url(p.url()))
    await w.waitForSelector('[data-k=new]', { timeout: 40000 })
    await start(w)
    await w.evaluate(() => {
      game.r0 ??= game.post.render
      game.post.render = () => {}
    })
    await w.locator('#bChat').click()
    await w.locator('#apodo').fill(apodo)
  }
  const di = async (w, t) => {
      await w.locator('.chat form input').fill(t)
      await w.locator('.chat .enviar').click()
    },
    ve = (w, t) =>
      w
        .waitForFunction(t => [...document.querySelectorAll('.chat li span')].some(s => s.textContent === t), t, { timeout: 6000 })
        .then(
          () => true,
          () => false,
        ),
    pausa = () => p.waitForTimeout(3100),
    dice = async w => {
      await w.waitForTimeout(250)
      return w.locator('.chat .aviso').textContent()
    }
  await entra(p, 'Laia')
  const shot = await ligero(p, foto)
  ok('nadie se conecta sin aceptar', await p.evaluate(() => !document.querySelector('.chat')))
  await shot('aviso')
  await p.locator('.opt.main').click()
  await p.waitForFunction(() => /Solo estás tú/.test(document.querySelector('.chat .quien').textContent))
  await entra(q, 'laia')
  await q.locator('.opt.main').click()
  await q.waitForFunction(() => /ya está en uso/.test(document.querySelector('#sheet').textContent))
  ok('no hay dos apodos iguales', true)
  await q.locator('#apodo').fill('Pau')
  await q.locator('.opt.main').click()
  await p.waitForFunction(() => /2 personas/.test(document.querySelector('.chat .quien').textContent))
  ok('se ven dos personas', true)
  await di(p, '¡Hola, Pau! ¿Vienes a La Cova?')
  ok('llega el mensaje', await ve(q, '¡Hola, Pau! ¿Vienes a La Cova?'))
  await di(p, 'Otro muy seguido')
  ok('un mensaje cada tres segundos', /tres segundos/.test(await dice(p)))
  await di(q, 'Hi vaig de seguida')
  await ve(p, 'Hi vaig de seguida')
  await shot('dos')
  await di(q, 'Mi teléfono es 600 000 000')
  ok('no salen teléfonos', /teléfono/.test(await dice(q)))
  await pausa()
  await di(q, 'eres subnormal')
  ok(
    'el servidor para insultos',
    /cuida las palabras/.test(await dice(q)) && !(await p.evaluate(() => /subnormal/.test(document.querySelector('.chat').textContent))),
  )
  await pausa()
  await di(q, '<img src=x onerror="window.X=1">')
  await p.waitForTimeout(500)
  ok('el texto no se interpreta', await p.evaluate(() => !window.X && !document.querySelector('.chat img')))
  await p.evaluate(() => {
    game.input.keys.clear()
  })
  await p.locator('.chat form input').focus()
  await p.keyboard.press('w')
  ok('escribir no mueve al personaje', await p.evaluate(() => !game.input.keys.has('KeyW')))
  await p.locator('.chat .mas').last().click()
  await p.locator('.opt').nth(1).click()
  await p.waitForTimeout(400)
  ok(
    'denunciar silencia',
    await p.evaluate(() => !document.querySelector('.chat .mas') && /Denuncia enviada/.test(document.querySelector('.aviso').textContent)),
  )
  await pausa()
  await di(q, '¿Me lees?')
  await p.waitForTimeout(500)
  ok('ya no se leen sus mensajes', !(await p.evaluate(() => /Me lees/.test(document.querySelector('.chat').textContent))))
  await p.locator('.chat .cerrar').click()
  ok('sigue jugando con el chat cerrado', await p.evaluate(() => game.mode === 'walk' && document.querySelector('.chat').hidden))
  await shot('cerrado')
  await otra.close()
  await p.locator('#bChat').click()
  await p.waitForFunction(() => /Solo estás tú/.test(document.querySelector('.chat .quien').textContent), null, { timeout: 6000 })
  ok('se sabe quién sale', true)
  await p.locator('.chat .salir').click()
  ok('salir borra el apodo', await p.evaluate(() => !localStorage.getItem('castellbell-chat')))
  if (mal.length) throw new Error(mal.join(' | '))
}
