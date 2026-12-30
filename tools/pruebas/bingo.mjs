// Bingo de El Refugi: comprar cartón, tachar, cantar en falso, cobrar línea y bingo, perder con un rival, empatar y salir.
import { start, ligero } from './lib.mjs'
export default async (p, foto) => {
  await start(p)
  const mal = [],
    ok = (n, v) => {
      console.log(n, v)
      if (!v) mal.push(n)
    },
    D = (f, a) => p.evaluate(f, a),
    w = ms => p.waitForTimeout(ms),
    espera = (f, a) => p.waitForFunction(f, a, { timeout: 60000 }),
    dinero = () => D(() => game.state.d.money),
    ficha = () => espera(() => !document.querySelector('#sheet').hidden && document.querySelector('#sheet .opt')),
    /** Acelera la partida: cada fotograma vale medio segundo mientras `prisa` esté puesta. */
    listo = async () => {
      await p.waitForSelector('.bingo .mesa', { timeout: 30000 })
      await D(() => {
        const E = game.escenario,
          q = E.paso.bind(E)
        window.prisa = false
        E.paso = async () => {
          const d = await q()
          return d < 0 || !window.prisa ? d : 0.5
        }
      })
    },
    prisa = v => D(q => void (window.prisa = q), v),
    /** Fija el orden de salida: primero los números dados. */
    ordena = L =>
      D(L => {
        const B = game.expuesto.bingo.B,
          resto = B.bolas.filter(n => !L.includes(n) && !B.fuera.has(n))
        B.bolas.splice(B.fuera.size, 99, ...L.filter(n => !B.fuera.has(n)), ...resto)
      }, L),
    carton = k => D(k => game.expuesto.bingo.B.cartones[k].map(f => f.filter(Boolean)), k),
    tacha = () =>
      D(() => {
        const B = game.expuesto.bingo.B
        for (const b of document.querySelectorAll('.carton button[aria-pressed=false]')) if (B.fuera.has(+b.dataset.n)) b.click()
      }),
    aviso = t => espera(t => document.querySelector('.bingo .mesa > p').textContent.includes(t), t)
  await D(async () => {
    const d = game.state.d
    d.hour = 12
    d.money = 50
    const q = game.map.place('refugi')
    await game.act.enter(q, q.kind)
    game.x = game.room.w / 2 - 1.6
    game.z = 3
    game.yaw = game.camYaw = Math.PI / 2
    game.camPitch = 0.15
  })
  await w(700)
  ok('la mesa del bar ofrece jugar', (await D(() => label())) === 'Jugar al bingo')
  await foto('bar')
  await D(() => void act())
  await ficha()
  await foto('ficha')
  await p.locator('#sheet .opt', { hasText: 'Cartón de 5' }).click()
  await listo()
  ok('el cartón de 5 € se paga', (await dinero()) === 45)
  const shot = await ligero(p, foto)
  await w(800)
  await shot('mesa')
  ok(
    'cinco rivales con quince números',
    await D(() => game.expuesto.bingo.rivales.length === 5 && document.querySelectorAll('.carton button').length === 15),
  )
  ok(
    'casillas para el pulgar',
    await D(() => [...document.querySelectorAll('.bingo .mesa button')].every(b => b.offsetHeight >= 44 && b.offsetWidth >= 38)),
  )
  ok(
    'todo cabe en pantalla',
    await D(() =>
      [...document.querySelectorAll('.bingo button, .bingo .tanteo, .bingo p')].every(b => {
        const r = b.getBoundingClientRect()
        return !r.width || (r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1)
      }),
    ),
  )
  // un número que no ha salido no se tacha, y cantar sin tenerla avisa
  let mio = await carton(0)
  await p.locator('.carton button').first().click()
  ok('no se tacha lo que no ha salido', await D(() => !document.querySelector('.carton [aria-pressed=true]')))
  await p.locator('[data-canta=linea]').click()
  await aviso('Repasa el cartón')
  ok('cantar en falso no paga', (await dinero()) === 45 && (await D(() => game.expuesto.bingo.B.busca === 'linea')))
  await shot('falso')
  ok(
    'el aviso largo no ensancha el cartón',
    await D(() => [...document.querySelectorAll('.bingo .mesa *')].every(b => b.getBoundingClientRect().right <= innerWidth)),
  )
  // línea propia: salen los cinco de la primera fila
  await ordena(mio[0])
  await prisa(true)
  await espera(L => L.every(n => game.expuesto.bingo.B.fuera.has(n)), mio[0])
  await prisa(false)
  await tacha()
  ok('cinco casillas tachadas', (await D(() => document.querySelectorAll('.carton [aria-pressed=true]').length)) >= 5)
  await p.locator('[data-canta=linea]').click()
  await espera(() => game.expuesto.bingo.B.busca === 'bingo')
  ok('la línea paga 6 €', (await dinero()) === 51)
  await shot('linea')
  // bingo propio
  await ordena(mio.flat())
  await prisa(true)
  await espera(L => L.every(n => game.expuesto.bingo.B.fuera.has(n)), mio.flat())
  await prisa(false)
  await tacha()
  await w(300)
  ok(
    'ninguna bola anterior sale cortada',
    await D(() => {
      const c = document.querySelector('.bolas ol').getBoundingClientRect(),
        L = [...document.querySelectorAll('.bolas li')].map(q => q.getBoundingClientRect()).filter(q => q.top < c.bottom)
      return L.length >= 4 && L.every(q => q.right <= c.right + 0.5)
    }),
  )
  await shot('lleno')
  await p.locator('[data-canta=bingo]').click()
  await prisa(true)
  await ficha()
  await w(400)
  ok('el bingo paga 18 €', (await dinero()) === 69)
  ok('se apunta en el historial', await D(() => game.state.d.record.bingo === 1))
  await foto('final')
  // otra partida: se deja pasar la línea y gana un rival
  await p.locator('#sheet .opt', { hasText: 'Otro cartón' }).click()
  await w(500)
  await p.locator('#sheet .opt', { hasText: 'Cartón de 2' }).click()
  await listo()
  const suyo = await carton(1)
  await ordena(suyo.flat())
  await prisa(true)
  await espera(() => /¡Línea!/.test(document.querySelector('.bingo .mesa > p').textContent))
  await prisa(false)
  await w(200)
  await shot('rival')
  await prisa(true)
  await ficha()
  await w(400)
  ok('si gana un rival, el jugador no cobra', (await dinero()) === 67)
  await foto('perdida')
  await p.locator('#sheet .opt', { hasText: 'Otro cartón' }).click()
  await w(500)
  await p.locator('#sheet .opt', { hasText: 'Cartón de 2' }).click()
  await listo()
  await p.setViewportSize({ width: 844, height: 390 })
  await w(700)
  await shot('horizontal')
  ok(
    'en horizontal también cabe todo',
    await D(() =>
      [...document.querySelectorAll('.bingo .mesa button, .bingo .tanteo, .bingo .sec, .bingo p')].every(b => {
        const r = b.getBoundingClientRect()
        return r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1
      }),
    ),
  )
  await p.getByRole('button', { name: 'Salir' }).click()
  await espera(() => !document.querySelector('.escenario') && game.mode !== 'busy')
  ok('salir devuelve al bar', await D(() => !!game.room && game.me.root.visible))
  if (mal.length) throw new Error('Falla: ' + mal.join(', '))
}
