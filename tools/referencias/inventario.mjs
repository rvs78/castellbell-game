/** Inventario local del mapa cargado en Vite. Nunca importa imágenes al juego. */
import { mkdirSync, writeFileSync } from 'node:fs'
import { start } from '../pruebas/lib.mjs'

export default async p => {
  await start(p)
  const filas = await p.evaluate(async () => {
    const { MUROS } = await import('/src/places/calles/comun.ts')
    const m = game.map
    if (!Object.keys(MUROS).length) throw new Error('Faltan las calles modeladas')
    const red = []
    for (const { p, n } of m.roads) {
      if (!n) continue
      for (let j = 3; j < p.length; j += 3) {
        const x = p[j - 3],
          z = p[j - 1],
          dx = p[j] - x,
          dz = p[j + 2] - z,
          l2 = dx * dx + dz * dz
        if (l2) red.push({ n, x, z, dx, dz, l2 })
      }
    }
    return m.buildings.map(({ r, f, g, y }, id) => {
      const xs = r.filter((_, j) => j % 2 === 0),
        zs = r.filter((_, j) => j % 2 === 1),
        x = (Math.min(...xs) + Math.max(...xs)) / 2,
        z = (Math.min(...zs) + Math.max(...zs)) / 2
      let d = 45,
        via = null
      for (const s of red) {
        const u = x - s.x,
          v = z - s.z,
          t = Math.max(0, Math.min(1, (u * s.dx + v * s.dz) / s.l2)),
          a = Math.hypot(u - t * s.dx, v - t * s.dz)
        if (a < d) {
          d = a
          via = s.n
        }
      }
      const cotas = xs.map((a, j) => m.terrain(a, zs[j])).sort((a, b) => a - b)
      return {
        id,
        grupo: g,
        x: +x.toFixed(1),
        z: +z.toFixed(1),
        plantas: f,
        viaCercana: via,
        personalizada: id in MUROS,
        desfaseBase: +(y - cotas[Math.floor(cotas.length / 2)]).toFixed(2),
      }
    })
  })
  if (!filas.length) throw new Error('Mapa vacío')
  mkdirSync('capturas', { recursive: true })
  writeFileSync('capturas/inventario.json', JSON.stringify(filas, null, 2))
  const genericas = filas.filter(f => !f.personalizada)
  console.log(
    filas.length,
    'cuerpos,',
    genericas.length,
    'sin marca de fachada,',
    filas.filter(f => Math.abs(f.desfaseBase) > 3).length,
    'desniveles para revisar',
  )
}
