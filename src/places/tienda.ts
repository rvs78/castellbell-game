import type { Place } from '../world/map'

/** Puerta de la tienda de ropa de l'Avinguda, con la dirección hacia la calle; la fija avinguda.ts al construirla. */
export const TIENDA = { x: 0, z: 0, nx: 0, nz: 1, y: 0 }
/** Tiendas de ropa: la de l'Avinguda, junto al taller, y la de Joaquim Borràs, que añade borras-oest.ts. */
export const TIENDAS = [TIENDA]
/** La tienda no figura en el mapa de lugares: se describe aquí para poder entrar en ella. */
export const local = (i: number): Place => {
  const t = TIENDAS[i]
  return {
    id: i ? 'ropa-borras' : 'ropa',
    name: 'Tienda de ropa',
    kind: 'shop',
    lat: 0,
    lon: 0,
    color: '#c9402f',
    x: t.x - t.nx * 1.2,
    z: t.z - t.nz * 1.2,
    y: t.y,
    nx: t.nx,
    nz: t.nz,
    g: 0,
    len: 4,
    off: 0,
  }
}
