import { start } from './lib.mjs'
// Lista los edificios cercanos a un lugar, con el índice que piden las fachadas: LUGAR=bonarea npm run prueba -- edificios
export default async (p, shot) => {
  await start(p)
  const id = process.env.LUGAR ?? 'lacova',
    r = +(process.env.RADIO ?? 45)
  const lista = await p.evaluate(
    async ([id, r]) => {
      const { MUROS } = await import('/src/places/calles/comun.ts'),
        P = game.map.place(id),
        c = b => {
          let x = 0,
            z = 0,
            n = b.r.length / 2
          for (let i = 0; i < n; i++) {
            x += b.r[i * 2] / n
            z += b.r[i * 2 + 1] / n
          }
          return [x, z]
        }
      return game.map.buildings
        .map((b, i) => {
          const [x, z] = c(b),
            dx = x - P.x,
            dz = z - P.z
          return {
            i,
            d: Math.hypot(dx, dz),
            derecha: dx * P.nz - dz * P.nx,
            frente: dx * P.nx + dz * P.nz,
            plantas: b.f,
            hecho: i in MUROS,
          }
        })
        .filter(q => q.d < r)
        .sort((a, b) => a.derecha - b.derecha)
        .map(
          q =>
            `edificio ${q.i}: ${q.derecha.toFixed(0)} m a la derecha, ${q.frente.toFixed(0)} m al frente, ${q.plantas} plantas${q.hecho ? ', fachada ya modelada' : ''}`,
        )
        .join('\n')
    },
    [id, r],
  )
  console.log(lista)
  if (!/^edificio \d+: /.test(lista)) throw new Error('no lista ningún edificio')
  await p.evaluate(id => at(id, 14), id)
  await p.waitForTimeout(1500)
  await shot(id)
}
