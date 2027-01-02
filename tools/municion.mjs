// Reparte las cajas de munición y las guarda en src/places/datos/botin.json, sin tocar los escondites que ya había.
// Uso: node tools/play.mjs capturas/municion tools/municion.mjs   (con el servidor de desarrollo en marcha)
import { readFileSync, writeFileSync } from 'node:fs'
import { start } from './pruebas/lib.mjs'
const B = 'src/places/datos/botin.json'
export default async p => {
  await start(p)
  const antes = JSON.parse(readFileSync(B, 'utf8'))
  delete antes.municion
  const r = await p.evaluate(async b => {
    const { ESCOLA, PARC } = await import('/src/places/ajustes.ts'),
      m = game.map
    let s = 41771
    const R = () => (s = (s * 16807) % 2147483647) / 2147483647,
      tomados = [...b.fijos, ...b.diarios, ...Object.values(b.armas).flat(), ...Object.values(b.explosivos).flat()],
      cajas = [],
      // colegio, parque infantil, academia y centro médico: nada a menos de 60 m
      lejos = (P, x, z) => {
        for (let i = 0; i < P.length; i += 2) {
          const j = (i + 2) % P.length,
            dx = P[j] - P[i],
            dz = P[j + 1] - P[i + 1],
            t = Math.max(0, Math.min(1, ((x - P[i]) * dx + (z - P[i + 1]) * dz) / (dx * dx + dz * dz)))
          if (Math.hypot(x - P[i] - dx * t, z - P[i + 1] - dz * t) < 60) return false
        }
        return true
      },
      academia = m.buildings[101].r,
      sensibles = m.places.filter(q => /cap\b|m[eè]dic|escola|institut|piscina|parc/i.test(q.id + ' ' + q.name))
    const libre = (x, z, r) =>
      m.inside(x, z, 45) &&
      ![4, 7].includes(m.classAt(x, z)) &&
      m.water(x, z) === null &&
      m.slope(x, z) < 0.25 &&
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
    // a la vista desde la calle y separadas entre sí
    const busca = (cx, cz, de, a, sep) => {
      for (let t = 0; t < 90000; t++) {
        const v = vias[Math.floor(R() * vias.length)],
          i = Math.floor(R() * (v.p.length / 3)) * 3,
          g = R() * 6.28,
          d = (v.w ?? 4) / 2 + 2.2 + R() * 4,
          x = v.p[i] + Math.sin(g) * d,
          z = v.p[i + 2] + Math.cos(g) * d,
          D = Math.hypot(x - cx, z - cz)
        if (D < de || D > a || !libre(x, z, 0.7)) continue
        const q = m.nearestRoad(x, z)
        if (q.d < q.w / 2 + 1.3 || m.enAcera(x, z) || m.calzada(x, z) < 1.1) continue
        if (
          cajas.some(q => Math.hypot(q[0] - x, q[1] - z) < sep) ||
          tomados.some(q => Math.hypot(q[0] - x, q[1] - z) < 10) ||
          m.places.some(q => Math.hypot(q.x - x, q.z - z) < 12) ||
          m.doors.some(q => Math.hypot(q.x - x, q.z - z) < 4) ||
          sensibles.some(q => Math.hypot(q.x - x, q.z - z) < 60) ||
          !lejos(ESCOLA, x, z) ||
          !lejos(academia, x, z) ||
          !lejos(PARC, x, z) ||
          !paso(v.p[i], v.p[i + 2], x, z)
        )
          continue
        cajas.push([+x.toFixed(1), +z.toFixed(1)])
        return
      }
      throw Error(`sin sitio ${cx} ${cz} ${de} ${a}`)
    }
    const bauma = m.place('bauma') ?? m.places.find(q => /bauma/i.test(q.name)),
      bures = m.places.find(q => /bur[eé]s/i.test(q.name + q.id))
    // siete en el centro; la primera, cerca de donde se empieza
    for (const [de, a] of [
      [20, 90],
      [80, 200],
      [80, 200],
      [150, 320],
      [150, 320],
      [250, 450],
      [250, 450],
    ])
      busca(-42, 9, de, a, 70)
    for (const q of [bauma, bauma, bures]) busca(q.x, q.z, 20, 260, 90)
    for (const [de, a] of [
      [500, 800],
      [500, 800],
      [700, 1100],
      [700, 1100],
      [900, 1400],
      [900, 1500],
    ])
      busca(-42, 9, de, a, 260)
    return {
      cajas,
      calles: cajas.map(c => m.nearestRoad(c[0], c[1]).n ?? ''),
      sensibles: sensibles.map(q => q.id + ' ' + q.name),
      bauma: [bauma.id, bauma.x, bauma.z],
      bures: [bures.id, bures.name, bures.x, bures.z],
    }
  }, antes)
  const todo = { ...antes, municion: r.cajas }
  delete todo._
  writeFileSync(
    B,
    '{\n "_": "Generado con tools/botin.mjs y ampliado con tools/objetos.mjs y tools/municion.mjs. fijos: [x, z, euros]; diarios y municion: [x, z]; armas y explosivos: escondites de cada uno",\n' +
      Object.entries(todo)
        .map(([k, v]) => ` "${k}": ${JSON.stringify(v)}`)
        .join(',\n') +
      '\n}\n',
  )
  console.log(JSON.stringify(r, null, 1))
}
