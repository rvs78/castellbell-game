// Plaça de Barcelona: colisiones del parque y de la terraza del Jackpot, partida de petanca y ausencia de coches en la rotonda.
import { start } from './lib.mjs'
export default async (p, shot) => {
  await start(p)
  const mal = []
  const r = await p.evaluate(() => {
    const m = game.map,
      b = (x, z, k = 0.3) => m.blocked(x, z, k, m.terrain(x, z) + 0.5)
    // inundación a pie desde la acera del bar: se debe llegar al parque, a la pista y a la acera de Sant Jeroni
    const paso = 0.5,
      vis = new Set(['0,0']),
      cola = [[0, 0]],
      X = 146,
      Z = -9
    while (cola.length) {
      const [i, j] = cola.shift()
      for (const [a, c] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const u = i + a,
          v = j + c,
          k = u + ',' + v,
          x = X + u * paso,
          z = Z + v * paso
        if (vis.has(k) || x < 100 || x > 206 || z < -34 || z > 16 || b(x, z)) continue
        vis.add(k)
        cola.push([u, v])
      }
    }
    const llega = (x, z) => vis.has(Math.round((x - X) / paso) + ',' + Math.round((z - Z) / paso))
    return {
      parque: llega(174, -14),
      pista: llega(179.5, -8.5),
      acera: llega(182, -0.2),
      contenedores: llega(112, -14.5),
      columna: b(169.5 + 0, -6.2, 0.4),
      rotonda: game.life.slots.filter(s => Math.hypot(s.x - 151.5, s.z + 3.7) < 8).length,
      sillas: game.ext.seats.filter(s => s.place === 'jackpot').length,
    }
  })
  console.log(JSON.stringify(r))
  for (const k of ['parque', 'pista', 'acera', 'contenedores', 'columna']) if (!r[k]) mal.push(k)
  if (r.rotonda) mal.push('coche aparcado en la rotonda')
  if (r.sillas < 6) mal.push('faltan sillas')
  await p.evaluate(() => {
    game.state.d.hour = 12
    tp(173.5, -10, 0, 0.1)
  })
  await p.waitForTimeout(400)
  if (!/petanca/.test(await p.evaluate(() => label()))) mal.push('sin acción de petanca')
  await p.evaluate(() => {
    act()
  })
  for (let i = 0; i < 3; i++) {
    const q = p.getByRole('button', { name: 'Lanzar' })
    await q.waitFor({ timeout: 9000 })
    await q.click()
    await p.waitForTimeout(600)
  }
  await shot('petanca')
  await p
    .waitForFunction(() => !/bola \d de 3/.test(document.body.innerText), null, { timeout: 12000 })
    .catch(() => mal.push('la partida no acaba'))
  console.log(await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 200)))
  if (mal.length) throw new Error('plaza: ' + mal.join(', '))
}
