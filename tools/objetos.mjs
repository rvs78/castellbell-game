// Amplía los escondites de armas y explosivos de src/places/datos/botin.json y reparte los objetos con física en src/places/datos/objetos.json.
// Conserva los escondites que ya había: las partidas guardadas los recuerdan por su orden.
// Uso: node tools/play.mjs capturas/objetos tools/objetos.mjs   (con el servidor de desarrollo en marcha)
import { readFileSync, writeFileSync } from 'node:fs'
import { start } from './pruebas/lib.mjs'
const B = 'src/places/datos/botin.json'
export default async p => {
  await start(p)
  const antes = JSON.parse(readFileSync(B, 'utf8'))
  const r = await p.evaluate(b => {
    const m = game.map,
      INICIO = [-42, 9]
    let s = 90533
    const R = () => (s = (s * 16807) % 2147483647) / 2147483647,
      tomados = [...b.fijos, ...b.diarios, ...Object.values(b.armas).flat()]
    const libre = (x, z, r) =>
      m.inside(x, z, 45) &&
      ![4, 7].includes(m.classAt(x, z)) &&
      m.water(x, z) === null &&
      m.slope(x, z) < 0.3 &&
      !m.blocked(x, z, r, m.terrain(x, z) + 0.4)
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
    const vias = m.roads.filter(r => !r.b && r.k !== 'rail' && r.p.length > 5)
    // a la vista desde la calle, sin estorbar en la acera, en la calzada ni ante un local
    const busca = (de, a, r = 0.7, sep = 16) => {
      for (let t = 0; t < 60000; t++) {
        const v = vias[Math.floor(R() * vias.length)],
          i = Math.floor(R() * (v.p.length / 3)) * 3,
          g = R() * 6.28,
          d = (v.w ?? 4) / 2 + 1.5 + r + R() * 7,
          x = v.p[i] + Math.sin(g) * d,
          z = v.p[i + 2] + Math.cos(g) * d,
          D = Math.hypot(x - INICIO[0], z - INICIO[1])
        if (D < de || D > a || !libre(x, z, r)) continue
        const q = m.nearestRoad(x, z)
        if (q.d < q.w / 2 + r + 0.6 || m.enAcera(x, z) || m.calzada(x, z) < r + 0.4) continue
        if (
          tomados.some(q => Math.hypot(q[0] - x, q[1] - z) < sep) ||
          m.places.some(q => Math.hypot(q.x - x, q.z - z) < 12) ||
          m.doors.some(q => Math.hypot(q.x - x, q.z - z) < 3.5) ||
          !paso(v.p[i], v.p[i + 2], x, z)
        )
          continue
        const o = [+x.toFixed(1), +z.toFixed(1)]
        tomados.push(o)
        return o
      }
      throw Error('sin sitio ' + de + ' ' + a)
    }
    // cada arma, cinco escondites: el tercero, cerca de donde se empieza
    const armas = {}
    for (const [id, L] of Object.entries(b.armas)) {
      armas[id] = L.slice(0, 2)
      for (const [de, a] of [
        [25, 170],
        [170, 450],
        [450, 1100],
      ])
        armas[id].push(busca(de, a))
    }
    const explosivos = {
      petard: [
        [18, 80],
        [60, 160],
        [150, 300],
        [300, 500],
        [500, 900],
        [700, 1300],
      ].map(q => busca(...q)),
      dinamita: [
        [60, 190],
        [190, 420],
        [420, 800],
        [700, 1300],
      ].map(q => busca(...q)),
    }
    const G = [
      ['caixa', 'caixa', 'caixa', 'bombona'],
      ['bido', 'bido', 'roda', 'roda'],
      ['con', 'con', 'con'],
      ['caixa', 'caixa', 'bido'],
      ['bombona', 'bombona', 'bombona'],
      ['roda', 'roda', 'roda', 'con'],
    ]
    const grupos = Array.from({ length: 42 }, (_, i) => {
      const [x, z] = busca(...(i < 6 ? [15, 110] : i < 16 ? [100, 300] : i < 28 ? [300, 700] : [700, 1700]), 1.5, 22)
      return { x, z, o: G[i % G.length] }
    })
    return { armas, explosivos, grupos }
  }, antes)
  const { grupos, ...resto } = r,
    todo = { ...antes, ...resto }
  delete todo._
  writeFileSync(
    B,
    '{\n "_": "Generado con tools/botin.mjs y ampliado con tools/objetos.mjs. fijos: [x, z, euros]; diarios: [x, z]; armas y explosivos: escondites de cada uno",\n' +
      Object.entries(todo)
        .map(([k, v]) => ` "${k}": ${JSON.stringify(v)}`)
        .join(',\n') +
      '\n}\n',
  )
  writeFileSync(
    'src/places/datos/objetos.json',
    '{\n "_": "Generado con tools/objetos.mjs. Grupos de objetos con física: posición y tipos (src/systems/objetos.ts)",\n "grupos": [\n' +
      grupos.map(q => '  ' + JSON.stringify(q)).join(',\n') +
      '\n ]\n}\n',
  )
  console.log(JSON.stringify(r.armas), JSON.stringify(r.explosivos), grupos.length)
}
