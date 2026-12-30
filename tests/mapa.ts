/** El mapa real, montado una vez para las pruebas que lo necesitan. */
// @ts-expect-error los tipos de Node no se instalan: solo se usan en las pruebas
import { readFileSync } from 'node:fs'
// @ts-expect-error ídem
import { gunzipSync } from 'node:zlib'
import { WorldMap } from '../src/world/map'

export const lee = (n: string): ArrayBuffer => {
  const b = gunzipSync(readFileSync(`public/map/${n}.dat`))
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
}
const texto = (n: string) => JSON.parse(new TextDecoder().decode(lee(n)))
export const mapa = new WorldMap()
mapa.alturas = texto('alturas')
mapa.orto = texto('orto')
mapa.build(texto('map'), new Uint16Array(lee('height')), new Uint8Array(lee('class')), new Uint16Array(lee('far')))
