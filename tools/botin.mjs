// Calcula los escondites de dinero y armas y los guarda en src/places/datos/botin.json.
// Uso: node tools/play.mjs capturas/botin tools/botin.mjs   (con el servidor de desarrollo en marcha)
import { writeFileSync } from 'node:fs'
import { start } from './pruebas/lib.mjs'
export default async p => {
  await start(p)
  const r = await p.evaluate(() => {
    const m = game.map
    let s = 20261
    const R = () => (s = (s * 16807) % 2147483647) / 2147483647,
      tomados = []
    const libre = (x, z, urbano) =>
      m.inside(x, z, 45) &&
      !(urbano ? [4] : [4, 7, 2]).includes(m.classAt(x, z)) &&
      m.water(x, z) === null &&
      m.slope(x, z) < 0.38 &&
      !m.blocked(x, z, 0.7, m.terrain(x, z) + 0.4)
    const paso = (ax, az, bx, bz) => {
      const l = Math.hypot(bx - ax, bz - az)
      let y = m.terrain(ax, az)
      for (let t = 1; t <= l; t++) {
        const x = ax + ((bx - ax) * t) / l,
          z = az + ((bz - az) * t) / l,
          h = m.terrain(x, z)
        if (m.blocked(x, z, 0.35, h + 0.4) || Math.abs(h - y) > 0.85 || m.classAt(x, z) === 4) return false
        y = h
      }
      return true
    }
    const cerca = (x, z) => {
      let n = 0
      for (let a = 0; a < 6.28; a += 0.4)
        for (const d of [2, 4, 6])
          if (m.blocked(x + Math.sin(a) * d, z + Math.cos(a) * d, 0.2, m.terrain(x, z) + 1)) {
            n++
            break
          }
      return n
    }
    // caminos y calles: puntos de salida
    const vias = m.roads.filter(r => !r.b && r.k !== 'rail' && r.p.length > 5)
    const busca = (tipo, lejos, sep = 24) => {
      for (let t = 0; t < 12000; t++) {
        const r = vias[Math.floor(R() * vias.length)],
          i = Math.floor(R() * (r.p.length / 3)) * 3,
          a = R() * 6.28,
          d = (r.w ?? 4) / 2 + (tipo === 'campo' ? 5 + R() * 22 : 2 + R() * 9),
          x = r.p[i] + Math.sin(a) * d,
          z = r.p[i + 2] + Math.cos(a) * d,
          D = Math.hypot(x, z)
        if (D < 25 || D > lejos || !libre(x, z, tipo !== 'campo')) continue
        if (tipo !== 'campo') {
          const q = m.nearestRoad(x, z)
          if (q.d < q.w / 2 + 1.2 || m.enAcera(x, z)) continue
        }
        const c = cerca(x, z)
        if (tipo === 'campo' ? c > 1 : c < 4) continue
        if (
          tomados.some(q => Math.hypot(q[0] - x, q[1] - z) < sep) ||
          m.places.some(q => Math.hypot(q.x - x, q.z - z) < 12) ||
          !paso(r.p[i], r.p[i + 2], x, z)
        )
          continue
        const o = [+x.toFixed(1), +z.toFixed(1)]
        tomados.push(o)
        return o
      }
      throw Error('sin sitio ' + tipo)
    }
    const E = [5, 5, 8, 10, 10, 12, 15, 20],
      fijos = []
    for (let i = 0; i < 40; i++)
      fijos.push([
        ...busca(i % 5 < 2 ? 'callejon' : 'campo', i < 14 ? 260 : i < 28 ? 600 : 1100),
        i % 13 === 12 ? 60 : E[Math.floor(R() * E.length)],
      ])
    const diarios = Array.from({ length: 32 }, (_, i) => busca(i % 2 ? 'campo' : 'callejon', i < 16 ? 350 : 900, 14))
    const armas = {}
    for (const [id, t, d] of [
      ['bate', 'callejon', 220],
      ['tirachinas', 'campo', 260],
      ['pistola', 'callejon', 420],
      ['revolver', 'campo', 650],
      ['escopeta', 'campo', 800],
      ['rifle', 'campo', 1000],
    ])
      armas[id] = [busca(t, d, 30), busca('campo', d + 250, 30)]
    return { fijos, diarios, armas }
  })
  writeFileSync(
    'src/places/datos/botin.json',
    '{\n "_": "Generado con tools/botin.mjs. fijos: [x, z, euros]; diarios: [x, z]; armas: escondites de cada una",\n' +
      Object.entries(r)
        .map(([k, v]) => ` "${k}": ${JSON.stringify(v)}`)
        .join(',\n') +
      '\n}\n',
  )
  console.log(
    r.fijos.length,
    r.diarios.length,
    JSON.stringify(r.armas),
    'total €',
    r.fijos.reduce((a, q) => a + q[2], 0),
  )
}
