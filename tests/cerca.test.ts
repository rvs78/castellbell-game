// @ts-expect-error los tipos de Node no se instalan: solo se usan en esta prueba
import { readFileSync } from 'node:fs'
// @ts-expect-error ídem
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { WorldMap } from '../src/world/map'
import { buildTown } from '../src/world/town'
import { Cerca } from '../src/world/cerca'

const read = (n: string): ArrayBuffer => {
  const b = gunzipSync(readFileSync(`public/map/${n}.dat`))
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
}
const json = (n: string) => JSON.parse(new TextDecoder().decode(read(n)))

describe('volumen cercano', () => {
  const m = new WorldMap()
  m.alturas = json('alturas')
  m.orto = json('orto')
  m.build(json('map'), new Uint16Array(read('height')), new Uint8Array(read('class')), new Uint16Array(read('far')))
  const c = new Cerca(m, buildTown(m, new Set(), new Set()).remates),
    // una calle con bordillo y casas a los dos lados
    r = m.roads.find(q => q.n === 'Carrer de Joan Grau' && !q.b)!,
    [x, , z] = r.p,
    pon = (q: number) => {
      for (let i = 0; i < 3; i++) c.update(x, z, q)
    }
  it('solo existe en calidad alta y se libera al bajarla', () => {
    pon(1)
    expect([c.aleros.visible, c.bordes.visible]).toEqual([false, false])
    pon(2)
    expect([c.aleros.visible, c.bordes.visible]).toEqual([true, true])
    let libres = 0
    for (const o of [c.aleros, c.bordes]) o.geometry.addEventListener('dispose', () => libres++)
    pon(1)
    expect([c.aleros.visible, c.bordes.visible, libres]).toEqual([false, false, 2])
  })
  it('el bordillo no se separa de la calzada física más que unos milímetros', () => {
    pon(2)
    const p = c.bordes.geometry.getAttribute('position'),
      n = c.bordes.geometry.getAttribute('normal')
    const alto: number[] = []
    for (let i = 0; i < p.count; i++) if (n.getY(i) > 0.9) alto.push(p.getY(i) - m.terrain(p.getX(i), p.getZ(i)) - 0.08)
    alto.sort((a, b) => a - b)
    expect(alto[alto.length >> 1]).toBeLessThan(0.02)
  })
})
