/** Dónde crece cada árbol del pinar y del casco. Es pura: el dibujo y las colisiones salen de la misma lista. */
import { WorldMap, rnd } from './map'

/** Lado de cada sector del bosque, en metros. */
export const SECTOR = 128
/** Radio del tronco de un árbol de escala 1, a la altura de un parachoques. */
export const TRONCO = 0.21
export interface Arbol {
  x: number
  y: number
  z: number
  giro: number
  /** Escala en planta y en altura. */ s: number
  alto: number
  /** Especie, tono y sequedad. */ tinte: [number, number, number]
}
export function siembra(map: WorldMap, ci: number, cj: number) {
  const L: Arbol[] = [],
    S = SECTOR,
    step = 9
  for (let i = 0; i < S / step; i++)
    for (let j = 0; j < S / step; j++) {
      const n = ci * 131 + cj * 977 + i * 17.3 + j * 5.7,
        x = ci * S + (i + rnd(n)) * step,
        z = cj * S + (j + rnd(n + 1)) * step
      if (!map.enMapa(x, z, 10) || map.fino?.en(x, z)) continue
      const c = map.classAt(x, z)
      if (!(c === 0 && rnd(n + 2) < 0.72) && !(c === 1 && rnd(n + 2) < 0.1)) continue
      if (
        [
          [4, 0],
          [-4, 0],
          [0, 4],
          [0, -4],
        ].some(([a, b]) => [7, 8, 2, 4].includes(map.classAt(x + a, z + b)))
      )
        continue
      // un tronco no puede cortar una pista ni un sendero
      if (map.slope(x, z) > 1.1 || map.deckAt(x, z) > 0 || map.calzada(x, z) < 0.6) continue
      const s = 0.75 + rnd(n + 3) * 0.85
      L.push({
        x,
        y: map.terrain(x, z) - 0.2,
        z,
        giro: rnd(n + 4) * 6.3,
        s,
        alto: s * (0.85 + rnd(n + 5) * 0.4),
        tinte: [+(c === 0 && rnd(n + 6) < 0.7), 0.78 + rnd(n + 7) * 0.4, rnd(n + 8) ** 3],
      })
    }
  const T = map.orto.trees // árboles del casco urbano, en su sitio
  for (let i = 0; i < T.length; i += 3) {
    const x = T[i],
      z = T[i + 1]
    if (Math.floor(x / S) !== ci || Math.floor(z / S) !== cj) continue
    const k = map.classAt(x, z),
      fijo = map.orto.fijos?.has(x)
    if (k === 0 || k === 4 || map.slope(x, z) > 0.8) continue
    if (!fijo && (map.calzada(x, z) < 0.35 || map.tapia(x, z, 0.6, map.terrain(x, z) + 0.5))) continue
    const s = (T[i + 2] / 40) * (0.75 + rnd(i) * 0.3)
    L.push({
      x,
      y: map.terrain(x, z) - 0.1,
      z,
      giro: rnd(i + 4) * 6.3,
      s,
      alto: map.orto.chopos?.has(x) ? s * 1.75 : s,
      tinte: [+(!fijo && rnd(i + 6) < 0.15), 0.85 + rnd(i + 7) * 0.3, rnd(i + 8) ** 3 * 0.7],
    })
  }
  return L
}
