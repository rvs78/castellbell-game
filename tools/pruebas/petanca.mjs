// Petanca en su propia pantalla: ficha, tiro con el botón, partida completa, premio y vuelta al pueblo.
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
    boton = n => p.getByRole('button', { name: n }),
    listo = () =>
      p.waitForFunction(
        () => game.escenario && [...document.querySelectorAll('.escenario button')].some(b => b.textContent === 'Lanzar' && !b.hidden),
        null,
        { timeout: 15000 },
      )
  await D(() => {
    game.state.d.hour = 11
    tp(173.5, -10, 0, 0.1)
  })
  await w(400)
  await D(() => void act())
  await boton(/Nivel domingo/).waitFor({ timeout: 8000 })
  await foto('ficha')
  const antes = await D(() => [game.x, game.z, game.state.d.money, game.state.d.hour])
  await boton(/Nivel domingo/).click()
  await listo()
  await w(900)
  await foto('apunta')
  const shot = await ligero(p, foto)
  ok(
    'el pueblo no se dibuja',
    await D(() => game.r.info.render.calls < 90 && getComputedStyle(document.querySelector('#hud')).visibility === 'hidden'),
  )
  console.log('coste', await D(() => JSON.stringify([game.r.info.render.calls, Math.round(game.r.info.render.triangles / 1000)])))
  // tiro de verdad con el botón
  const c = await boton('Lanzar').boundingBox()
  await p.mouse.move(c.x + c.width / 2, c.y + c.height / 2)
  await p.mouse.down()
  await w(700)
  await shot('carga')
  await p.mouse.up()
  await p.waitForFunction(() => game.expuesto.petanca.m.bolas.length === 1, null, { timeout: 4000 })
  ok('al soltar sale la bola', true)
  await w(1500)
  await shot('vuelo')
  await p.waitForFunction(() => game.expuesto.petanca.m.bolas.length >= 2, null, { timeout: 15000 })
  await w(2500)
  await shot('rival')
  // el resto, acelerado: se colocan las bolas y se deja acabar cada mano
  await D(() => {
    const E = game.escenario,
      paso = E.paso.bind(E)
    E.paso = async () => {
      const dt = await paso()
      return dt < 0 ? dt : 0.05
    }
    // la partida ya va avanzada: quedan una o dos manos
    game.expuesto.petanca.pts[0] = game.expuesto.petanca.pts[1] = 5
    window.auto = setInterval(() => {
      const q = game.expuesto.petanca
      if (!q || q.m.turno !== 0) return
      if (!q.m.quieto) return
      // arrima dos bolas a mano: la partida debe acabar por puntos
      const b = q.m
      for (const o of b.bolas) if (o.de === 0) ((o.x = b.boliche.x + 0.07), (o.z = b.boliche.z), (o.viva = true))
      const l = [...document.querySelectorAll('.escenario button')].find(o => o.textContent === 'Lanzar')
      if (l.hidden) return
      l.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))
      setTimeout(() => l.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })), 260)
    }, 700)
  })
  await p.waitForFunction(() => !game.escenario, null, { timeout: 75000 }).catch(() => mal.push('la partida no acaba'))
  await D(() => clearInterval(auto))
  await w(700)
  await shot('final')
  const t = await D(() => document.querySelector('#sheet')?.innerText ?? '')
  console.log(t.replace(/\s+/g, ' '))
  ok('anuncia el resultado', /7 a \d|\d a 7/.test(t))
  const gano = /para ti/.test(t)
  await boton('Seguir').click()
  await w(500)
  const d = await D(() => [
    game.x,
    game.z,
    game.state.d.money,
    game.state.d.hour,
    game.mode,
    game.me.root.parent === game.scene,
    game.me.pose,
  ])
  ok('vuelve al mismo sitio', Math.hypot(d[0] - antes[0], d[1] - antes[1]) < 0.5 && d[4] === 'walk' && d[5])
  ok('paga solo si ganas', d[2] === antes[2] + (gano ? 8 : 0))
  // salir a medias no premia ni deja nada abierto
  await D(() => void act())
  await boton(/Practicar/).click()
  await listo()
  await boton('Salir').click()
  await p.waitForFunction(() => !game.escenario && game.mode === 'walk', null, { timeout: 6000 })
  ok('se puede salir', await D(() => !document.querySelector('.escenario') && !document.body.classList.contains('en-escenario')))
  if (mal.length) throw new Error(mal.join(' | '))
}
