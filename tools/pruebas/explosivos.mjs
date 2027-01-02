// Explosivos, objetos con física, caída desde lo alto y muerte por falta de energía.
import { readFile } from 'node:fs/promises'
import { comprueba, start } from './lib.mjs'
export default async (p, foto) => {
  const { ok, fin } = comprueba(),
    D = (f, a) => p.evaluate(f, a),
    w = ms => p.waitForTimeout(ms),
    B = JSON.parse(await readFile('src/places/datos/botin.json', 'utf8')),
    O = JSON.parse(await readFile('src/places/datos/objetos.json', 'utf8'))
  await start(p)
  await D(() => {
    document.querySelector('#debug').style.display = 'none'
    game.r0 = game.post.render
    game.post.render = () => {}
  })
  // sin dibujar entre capturas va más rápido
  const shot = async n => {
    await D(() => (game.post.render = game.r0))
    await w(120)
    await foto(n)
    await D(() => (game.post.render = () => {}))
  }
  // los petardos se encuentran y se cogen
  await D(q => tp(q[0] + 1, q[1] + 0.6, Math.atan2(-1, -0.6), 0.5), B.explosivos.petard[0])
  await w(1200)
  ok('hay petardos en su escondite', await D(() => label()?.includes('petardos')), await D(() => label()))
  await D(() => act())
  await w(1300)
  ok('seis petardos en la mano', await D(() => game.state.d.mano === 'petard' && game.state.d.bag.petard === 6))
  // el menú dice dónde está lo que falta y lo marca
  await D(() => void game.act.menu())
  await w(500)
  await D(() => [...document.querySelectorAll('.opt')].find(b => /Armas y objetos/.test(b.textContent)).click())
  await w(600)
  const lista = await D(() => [...document.querySelectorAll('.opt')].map(b => b.textContent))
  ok(
    'lista de la caja de munición y ocho armas y explosivos',
    lista.length === 10 && lista.slice(0, 9).every(t => /\d+ m/.test(t)),
    JSON.stringify(lista.map(t => t.slice(-60))),
  )
  await shot('lista')
  await D(() => [...document.querySelectorAll('.opt')].find(b => /Pistola/.test(b.textContent)).click())
  await w(400)
  ok('marca la pistola en el mapa', await D(() => game.target?.name === 'Pistola'))
  // un petardo empuja a los objetos; un bidón estalla y daña lo que tiene cerca
  const bidones = O.grupos.find(q => q.o[0] === 'bido')
  await D(q => {
    game.state.d.hour = 12
    tp(q.x + 11, q.z, -Math.PI / 2, 0.12)
  }, bidones)
  await w(1500)
  const antes = await D(q => {
    const { objetos, golpeaObjeto } = game.expuesto,
      L = objetos.filter(o => Math.hypot(o.x - q.x, o.z - q.z) < 3)
    // un coche aparcado al lado, para ver los daños
    const c = game.mine
    c.set(q.x + 1, q.z + 4.4, 0.4, game.map)
    c.health = 100
    game.state.d.energia = 100
    window.L = L
    window.golpeaObjeto = golpeaObjeto
    return { n: L.length, salud: c.health }
  }, bidones)
  ok('hay cuatro objetos', antes.n === 4, antes.n)
  await shot('antes')
  await D(() => golpeaObjeto(game, L[0], 40, 1, 0, true))
  await w(170)
  await shot('estallido')
  await w(350)
  await shot('humo')
  await w(900)
  const d = await D(() => ({
    salud: game.mine.health,
    fuera: L.filter(o => o.fuera).length,
    mueve: L.filter(o => !o.fuera && Math.hypot(o.x - o.casa[0], o.z - o.casa[1]) > 0.5).length,
    vivas: game.particulas.vivas,
  }))
  await shot('despues')
  ok('el coche de al lado queda dañado', d.salud < 80, d.salud)
  ok('el segundo bidón estalla en cadena', d.fuera >= 2, d.fuera)
  ok('los neumáticos salen despedidos', d.mueve >= 1, d.mueve)
  // sin fuego en el coche alcanzado, que tiene su propia prueba (averia)
  await D(() => (game.mine.health = 60))
  await w(5200)
  ok('las partículas se apagan solas', await D(() => game.particulas.vivas === 0))
  // cartucho a los pies: hiere y tumba al jugador
  await D(() => {
    tp(game.map.place('lacova').x + 9, game.map.place('lacova').z + 40)
    game.state.d.energia = 100
    game.state.d.wanted = game.state.d.heat = 0
  })
  await w(400)
  await D(() => game.expuesto.estalla(game, game.x + 4, game.y, game.z, 1.15))
  await w(200)
  const h = await D(() => [game.state.d.energia, game.mode])
  ok('la onda quita energía y tumba', h[0] < 75 && h[0] > 5 && h[1] === 'busy', JSON.stringify(h))
  await p.waitForFunction(() => game.mode === 'walk', null, { timeout: 9000 })
  // caída: 3 m no hieren; 9 m, sí
  const cae = async m => {
    await D(m => {
      game.state.d.energia = 100
      game.y += m
      game.air = true
      game.vy = 0
    }, m)
    await w(700)
    await p.waitForFunction(() => !game.air, null, { timeout: 5000 })
    await w(120)
    return D(() => [Math.round(game.state.d.energia), game.mode, game.me.pose])
  }
  const bajo = await cae(3)
  ok('tres metros, sin daño', bajo[0] >= 99 && bajo[1] === 'walk', JSON.stringify(bajo))
  const alto = await cae(9)
  ok('nueve metros: herido en el suelo', alto[0] < 70 && alto[0] > 40 && alto[1] === 'busy' && alto[2] === 'caido', JSON.stringify(alto))
  await shot('caida')
  await w(2000)
  ok('sigue en el suelo dos segundos después', await D(() => game.mode === 'busy'))
  await p.waitForFunction(() => game.mode === 'walk', null, { timeout: 9000 })
  // sin energía, muere y empieza en el centro médico con el saldo mínimo
  await D(() => {
    game.state.d.money = 345
    game.state.d.done = ['x']
    game.state.d.energia = 0
  })
  await w(1700)
  ok('aviso de muerte', await D(() => /Has muerto/.test(document.querySelector('#muerte')?.textContent ?? '')))
  await shot('muerte')
  await p.waitForFunction(() => game.ui.open, null, { timeout: 9000 })
  await w(500)
  await shot('centro')
  const m = await D(() => ({
    d: game.near('cap'),
    e: Math.round(game.state.d.energia),
    eur: game.state.d.money,
    done: game.state.d.done,
    aviso: !!document.querySelector('#muerte'),
  }))
  ok('en el centro médico', m.d < 25 && m.e === 60, JSON.stringify(m))
  ok('con el saldo mínimo y los encargos hechos', m.eur === 20 && m.done.length === 1 && !m.aviso)
  fin()
}
