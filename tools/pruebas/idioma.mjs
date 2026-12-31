// Idioma de los diálogos: se elige en la portada y en Ajustes, la voz no cambia y la traducción sale debajo.
import { start } from './lib.mjs'
export default async (p, shot) => {
  const mal = [],
    ok = (n, v) => {
      console.log(n, v)
      if (!v) mal.push(n)
    },
    D = (f, a) => p.evaluate(f, a),
    pon = l => D(l => window.idiomas.eligeIdioma(l), l),
    /** Texto original y traducción de lo que hay en pantalla. */
    lee = q =>
      D(
        q =>
          [...document.querySelectorAll(q)].map(e => [
            e.querySelector('span:not(.tra)')?.textContent ?? e.textContent,
            e.querySelector('.tra')?.textContent ?? null,
            e.querySelector('span')?.lang,
          ]),
        q,
      ),
    va = async id => {
      await D(id => {
        const v = game.expuesto.vecinos.find(q => q.e.id === id),
          s = Math.sin(v.yaw),
          c = Math.cos(v.yaw)
        game.state.d.hour = 12
        tp(v.x + s * 1.6, v.z + c * 1.6, Math.atan2(-s, -c), 0.1)
      }, id)
      await p.waitForFunction(() => /^Hablar con/.test(label() ?? ''), null, { timeout: 9000 })
      await D(() => ((window.voces = []), void act()))
      await p.waitForSelector('#sheet:not([hidden]) .opt')
      const r = { t: await lee('#sheet .card p'), o: await lee('#sheet .opt'), v: await D(() => window.voces.filter(q => q[0]).join('|')) }
      await p.waitForTimeout(500)
      return r
    },
    cierra = async () => {
      await p.locator('#sheet .opt').last().click()
      await p.waitForTimeout(300)
    }
  await p.waitForSelector('.lengua')
  await p.click('.lengua [data-l=ca]')
  ok('la portada marca el catalán', (await p.getAttribute('.lengua [data-l=ca]', 'aria-pressed')) === 'true')
  await shot('portada')
  await p.reload()
  await p.waitForSelector('.lengua')
  ok('y lo recuerda al recargar', (await p.getAttribute('.lengua [data-l=ca]', 'aria-pressed')) === 'true')
  await start(p)
  await p.waitForFunction(() => game.expuesto.vecinos)
  await D(async () => {
    window.idiomas = await import('/src/places/traduccion.ts')
    const f = game.ui.onVoz
    window.voces = []
    game.ui.onVoz = (r, t) => (window.voces.push([r, t]), f(r, t))
  })
  const R = {}
  for (const l of ['ca', 'es']) {
    await pon(l)
    for (const [id, suya] of [
      ['claus', 'ca'],
      ['barra', 'es'],
    ]) {
      const r = (R[l + id] = await va(id)),
        otro = suya !== l
      ok(
        `${id} con ${l}: ${otro ? 'original y traducción' : 'solo el original'}`,
        r.t.length > 0 && r.t.every(q => q[2] === suya && !!q[1] === otro),
      )
      ok(`${id} con ${l}: las respuestas igual`, r.o.length > 2 && r.o.every(q => !!q[1] === otro))
      if (otro) await shot(`encargo-${l}`)
      await cierra()
    }
  }
  ok(
    'la voz es la misma en los dos idiomas',
    ['claus', 'barra'].every(id => R['ca' + id].v && R['ca' + id].v === R['es' + id].v && R['ca' + id].t[0][0] === R['es' + id].t[0][0]),
  )
  await pon('ca')
  await D(() => game.ui.say('Pilar', 'En la iglesia de la Bauma aún se ve hasta dónde llegó el agua en el 71.', 'vecina1'))
  ok('un vecino, traducido', (await lee('#speech'))[0][1]?.startsWith('A l’església de la Bauma'))
  await shot('calle')
  await pon('es')
  await D(() => game.ui.say('Laia', 'Avui fa bo. Demà ja ho veurem.', 'vecina1'))
  ok('una vecina en catalán, traducida', (await lee('#speech'))[0][1] === 'Hoy hace bueno. Mañana ya veremos.')
  await D(() => game.ui.say('Pilar', '¿Qué te pongo?', 'vecina1'))
  ok('sin traducción si no hace falta', (await lee('#speech'))[0][1] === null)
  // Ajustes cambia el idioma; los menús no se traducen
  await p.click('#menu')
  await p.locator('#sheet .opt', { hasText: 'Ajustes' }).click()
  await p.locator('#sheet .opt', { hasText: 'Idioma de los diálogos' }).click()
  await p.locator('#sheet .opt', { hasText: 'Català' }).waitFor()
  ok('Ajustes lo cambia', await D(() => window.idiomas.idioma() === 'ca' && localStorage.getItem('castellbell.idioma') === 'ca'))
  ok('los menús siguen en castellano', !(await p.locator('#sheet .tra').count()))
  await cierra()
  // bingo
  await D(async () => {
    game.state.d.hour = 12
    game.state.d.money = 50
    const q = game.map.place('refugi')
    await game.act.enter(q, q.kind)
    game.x = game.room.w / 2 - 1.6
    game.z = 3
  })
  await p.waitForFunction(() => label() === 'Jugar al bingo', null, { timeout: 9000 })
  await D(() => void act())
  await p.locator('#sheet .opt', { hasText: 'Cartón de 5' }).click()
  await p.waitForSelector('.bingo .mesa', { timeout: 30000 })
  await p.waitForSelector('.bingo .mesa > p .tra')
  ok('quien canta el bingo, traducido', (await lee('.bingo .mesa > p'))[0][1] === 'Tothom té cartró? Doncs comencem.')
  await shot('bingo')
  if (mal.length) throw new Error(`Falla: ${mal.join(', ')}`)
}
