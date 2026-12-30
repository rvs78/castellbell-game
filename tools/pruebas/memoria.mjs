/** Las figuras que ya no lleva nadie dejan libre la memoria gráfica, y las sombras avanzan a saltos de un punto exacto. */
import { start } from './lib.mjs'
export default async p => {
  await start(p)
  const D = (f, a) => p.evaluate(f, a)
  const { figuras, libres, subidas, vuelve } = await D(async () => {
    const P = await import('/src/player/people.ts'),
      // texturas de cada figura que siguen en la memoria gráfica
      suyas = new Map(),
      sube = t => !!game.r.properties.get(t).__webglTexture,
      w = ms => new Promise(r => setTimeout(r, ms)),
      ids = ['Male_Adult_01', 'Male_Adult_02', 'Male_Adult_03', 'Male_Adult_05', 'Male_Adult_06', 'Male_Adult_08', 'Female_Adult_01']
        .concat([
          'Female_Adult_02',
          'Female_Adult_03',
          'Female_Adult_05',
          'Female_Adult_06',
          'Female_Adult_07',
          'Female_Adult_08',
          'Female_Adult_09',
        ])
        .concat(['Female_Adult_11', 'Female_Adult_12', 'Female_Adult_14', 'Female_Adult_15'])
    game.mode = 'busy'
    // la cuenta de quién usa cada figura no sale del módulo: se lee al escribirse
    const pon = Map.prototype.set
    let uso
    Map.prototype.set = function (k, v) {
      if (typeof v === 'number' && /_Adult_/.test(k)) uso = this
      return pon.call(this, k, v)
    }
    const pasa = async id => {
      let a = null
      for (let i = 0; i < 90 && !(a = P.fija(id)); i++) await w(100)
      // sin `id` es el muñeco de reserva: la prueba no valdría
      if (!a?.id) return 0
      a.root.position.copy(game.me.root.position).x += 1
      game.scene.add(a.root)
      await w(260)
      const T = new Set()
      a.root.traverse(o => {
        for (const m of [o.material ?? []].flat()) for (const v of Object.values(m)) if (v?.isTexture) T.add(v)
      })
      suyas.set(id, [...T])
      a.dispose()
      return 1
    }
    let n = 0
    for (const id of ids) n += await pasa(id)
    Map.prototype.set = pon
    // solo cuentan las que no lleva puestas ningún vecino
    const libres = [...suyas].filter(([id]) => uso.get(id) === 0),
      subidas = libres.filter(([, T]) => T.some(sube)).length
    // una figura liberada se vuelve a ver bien
    const [id, T] = libres.find(([, T]) => !T.some(sube)) ?? [...suyas][0],
      a = P.fija(id)
    a.root.position.copy(game.me.root.position).x += 1
    game.scene.add(a.root)
    for (let i = 0; i < 50 && !T.every(sube); i++) await w(100)
    const vuelve = T.length > 0 && T.every(sube)
    a.dispose()
    return { figuras: n, libres: libres.length, subidas, vuelve }
  })
  console.log({ figuras, libres, subidas })
  const V = await D(() => {
    const s = game.sky,
      P = game.me.root.position.constructor,
      p0 = new P(game.x, game.y, game.z),
      c = s.sun.shadow.camera,
      paso = (c.right - c.left) / s.sun.shadow.mapSize.x,
      puntos = new Set()
    let lejos = 0
    s.update(11, p0)
    // lo que se mueve el dibujo es la posición vista desde el sol; a lo largo del rayo no cambia nada
    const d = s.sun.position.clone().sub(s.sun.target.position).normalize(),
      x = new P(0, 1, 0).cross(d).normalize(),
      y = d.clone().cross(x)
    for (let i = 0; i < 60; i++) {
      const q = p0.clone()
      q.x += i * 0.01
      s.update(11, q)
      lejos = Math.max(lejos, q.distanceTo(s.sun.target.position))
      puntos.add([x, y].map(e => s.sun.target.position.dot(e).toFixed(2)).join())
    }
    return { lejos, paso, puntos: puntos.size }
  })
  console.log(V)
  const resultado = {
    libera: figuras > 12 && libres > 7 && subidas <= 6 && libres > subidas,
    vuelve,
    sombraQuieta: V.puntos > 2 && V.puntos < 20 && V.lejos < V.paso,
  }
  console.log(resultado)
  if (!Object.values(resultado).every(Boolean)) throw new Error('Memoria o sombras fuera de los límites')
}
