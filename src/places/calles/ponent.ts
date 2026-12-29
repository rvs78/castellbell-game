/** Joaquim Borràs, tramo oeste. La fila tiene tres cuerpos escalonados por parcela.
 * La entrada ocupa el bajo saliente. Los pisos se retranquean hacia el interior. */
import * as THREE from 'three'
import { L, METAL } from '../../world/surface'
import type { Fachada } from '../fachada'
import { utiles } from '../suelo'
import type { Obra } from './comun'

export function ponent(o: Obra) {
  const { cara } = o
  const calle: [number, number] = [0.54, -0.84]
  for (const i of [677, 682, 687, 692, 697]) {
    const ladrillo = i === 687 ? '#b67554' : '#aa6246',
      piedra = '#dacbb4',
      bajo = cara(i + 3, calle, ladrillo, 0.75),
      casa = cara(i, calle, ladrillo, 0.75),
      atico = cara(i + 1, calle, ladrillo, 0.75),
      alto = bajo.y + bajo.h - casa.y,
      paso = (casa.h - alto) / 2
    bajo.plinth(0.38, '#938577')
    bajo.shutter(-0.96, 2.85, Math.min(2.18, bajo.h - 0.4), '#a59580')
    bajo.door(1.76, 1.08, Math.min(2.2, bajo.h - 0.28), '#54443c', { glass: true, trim: piedra })
    bajo.cornice(bajo.h - 0.12, piedra, 0.19)
    for (let k = 0; k < 2; k++) {
      const y = alto + k * paso + 0.16
      casa.win(-1.25, y, 1.65, 2.13, { c: '#5d4b44', blind: ((i + k) % 4) / 6, bc: piedra })
      if (!k) {
        casa.box(casa.w - 0.14, 0.16, 0.92, 0, y - 0.16, 0.45, piedra)
        casa.box(casa.w - 0.28, 0.79, 0.06, 0, y + 0.08, 0.87, '#e1dcd3')
        for (const h of [0.04, 0.89]) casa.box(casa.w - 0.15, 0.04, 0.06, 0, y + h, 0.87, '#524740', METAL)
        for (const s of [-1, 1]) casa.box(0.3, paso, 0.9, s * (casa.w / 2 - 0.16), y, 0.45, ladrillo, L.brick + 1)
      }
      casa.win(1.55, y + 0.84, 1.17, 1.29, { c: '#685951', sill: piedra, blind: ((i + k) % 3) / 4 })
    }
    casa.pipe(casa.w / 2 - 0.16, casa.h, '#776559')
    casa.cornice(casa.h - 0.12, piedra, 0.22)
    for (const u of [-1.4, 1.4]) atico.win(u, atico.h - 2.05, 1.25, 1.2, { c: '#625049', sill: piedra })
    atico.cornice(atico.h - 0.14, piedra, 0.22)
  }

  o.zona()
  const { M, Y, choque, franja, pinta, poste, arbusto, banco, papelera } = utiles(o.map, () => o.g, o.t, o.paint)
  // Los tramos cortos siguen la pendiente. Las aberturas quedan libres de colisión.
  function cierre(x: number, z: number, X: number, Z: number, color: string, alto: number) {
    const l = Math.hypot(X - x, Z - z),
      n = Math.ceil(l / 2.3),
      w = l / n
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        a = x + (X - x) * t,
        b = z + (Z - z) * t,
        f = M(a, b, z - Z, X - x),
        pendiente = Math.atan2(Y(...f.at(w / 2, 0)) - Y(...f.at(-w / 2, 0)), w)
      if (alto) {
        f.box(w + 0.03, alto + 0.32, 0.24, 0, -0.32, 0, '#bd9e75', L.stone + 1, 0, pendiente)
        f.box(w + 0.03, 0.07, 0.29, 0, alto, 0, '#d7bd99', 0, 0, pendiente)
        f.box(w + 0.02, 1.12, 0.045, 0, alto + 0.06, 0, color, L.plaster + 1, 0, pendiente)
      } else {
        for (let k = 1; k <= 7; k++) f.box(w, 0.014, 0.014, 0, k * 0.18, 0, color, METAL, 0, pendiente)
      }
      f.box(0.06, alto + 1.5, 0.06, -w / 2, -0.16 - (Math.tan(pendiente) * w) / 2, 0, color, METAL)
      choque(a, b, w / 2, 0.12, f.ry, alto + 1.2)
    }
  }
  cierre(-484, -175.3, -479, -172.7, '#51654c', 0.42)
  cierre(-477.7, -172, -466.4, -165.8, '#51654c', 0.42)
  cierre(-451.4, -157.9, -425.4, -142.5, '#51654c', 0.83)
  franja(o.g, -452.1, -156.6, -426.1, -141.2, 2.52, 0.14, '#d7c8b3', L.panot + 1)
  for (let k = 0; k < 10; k++) pinta(-453 + k * 2.6, -154.9 + k * 1.54, -451.7 + k * 2.6, -154.13 + k * 1.54, 0.14)

  for (const [j, x] of [-442, -441.4, -434].entries()) arbusto(x, -157.9 + (x + 451.4) * 0.592 - 0.42, 1.07, j)
  // Murete del patio con un paso a cada lado.
  for (let k = 0; k < 4; k++) {
    const f = M(-459.9 + k * 1.72, -170, 0, 1)
    f.box(1.73, 1.56, 0.38, 0, -0.36, 0, '#ac9778', L.stone + 1)
    choque(f.x, f.z, 0.86, 0.19, 0, 1.2)
  }
  // Escalinata entre bloques y paso lateral libre sobre el terreno.
  for (let k = 0; k < 6; k++) {
    const f = M(-463.8, -164 - k * 0.48, 0, 1)
    f.box(3.2, 0.5, 0.5, 0, -0.36, 0, '#cfbca4', L.concrete + 1)
  }
  for (const x of [-465.5, -461.96]) {
    const f = M(x, -165.2, 1, 0)
    f.box(3.15, 1.22, 0.2, 0, -0.58, 0, '#a4947b', L.stone + 1)
    choque(x, -165.2, 0.1, 1.57, 0, 0.64)
  }
  function paso(x: number, z: number, nx: number, nz: number, n: number) {
    o.map.pasos.push({ x, z, nx, nz, l: n * 0.46 })
    for (let i = 0; i < n; i++) {
      const d = (i - (n - 1) / 2) * 0.92,
        a = x + nx * d,
        b = z + nz * d
      pinta(a - 1.5 * nz, b + 1.5 * nx, a + 1.5 * nz, b - 1.5 * nx, 0.46)
    }
  }
  // Pasos de peatones, medidos en la ortofoto del ICGC: cruzan la calle y las bocacalles.
  paso(-468.3, -160.5, 0.49, -0.872, 8)
  paso(-479.3, -166.8, 0.49, -0.872, 8)
  paso(-476.2, -158.9, 0.872, 0.49, 6)
  const senal = M(-466.2, -164.2, 0.87, 0.49)
  poste(senal, 0, 2.64)
  senal.box(0.66, 0.66, 0.05, 0, 2, 0, '#235899')
  for (let i = 0; i < 8; i++) senal.box(0.54 - i * 0.064, 0.061, 0.02, 0, 2.09 + i * 0.06, 0.031, '#f3efe3')
  senal.box(0.06, 0.2, 0.02, 0, 2.15, 0.05, '#28292d')

  o.zona()
  paso(-529.9, -204.1, 0.81, 0.585, 6)
  paso(-541.4, -200.6, 0.585, -0.81, 8)
  paso(-559.5, -203.5, 0.79, 0.62, 6)
  paso(-497.1, -252.5, 0.81, 0.58, 5)
  cierre(-529.2, -198.6, -523.8, -206.1, '#696655', 0)
  cierre(-529.2, -198.6, -495, -181, '#696655', 0)
  for (const [j, x] of [-526, -521, -514, -508].entries()) arbusto(x, -200 + (x + 529) * 0.51, 0.84, j, ['#998245', '#937b47', '#aa914f'])
  const esquina = cara(1086, [0.81, 0.58], '#bb855e', 0.75)
  esquina.panel(-1, esquina.h - 2.1, '#eee8da', L.plaster + 1)
  esquina.win(0, esquina.h - 2.26, 1.5, 1.42, { blind: 0.72, bc: '#ede6da', sill: '#eee8da' })
  esquina.win(0, 0.94, 1.3, 1.25, { bars: true })
  esquina.cornice(esquina.h - 0.16, '#e7dece', 0.3)

  o.zona()
  paso(-429.5, -145.9, 0.87, 0.5, 6)
  paso(-423.9, -135, 0.53, -0.85, 8)
  paso(-419.9, -125.8, 0.85, 0.53, 6)
  paso(-373.8, -103.3, 0.52, -0.855, 7)
  /** Tapia por tramos que sigue la pendiente y deja paso delante de cada puerta. */
  function tapia(
    x: number,
    z: number,
    X: number,
    Z: number,
    alto: number,
    color: string,
    lay: number,
    encima?: (f: Fachada, w: number, p: number) => void,
  ) {
    const l = Math.hypot(X - x, Z - z),
      n = Math.ceil(l / 2.4),
      w = l / n,
      dx = (X - x) / l,
      dz = (Z - z) / l
    for (let i = 0; i < n; i++) {
      const a = x + dx * w * (i + 0.5),
        b = z + dz * w * (i + 0.5)
      if (o.map.doors.some(d => Math.abs((d.x - a) * dx + (d.z - b) * dz) < w / 2 + 0.3 && Math.hypot(d.x - a, d.z - b) < 7)) continue
      const f = M(a, b, -dz, dx),
        p = Math.atan2(Y(...f.at(w / 2, 0)) - Y(...f.at(-w / 2, 0)), w)
      f.box(w + 0.03, alto + 0.4, 0.26, 0, -0.4, 0, color, lay, 0, p)
      f.box(w + 0.03, 0.07, 0.32, 0, alto, 0, '#d9ccb4', L.concrete + 1, 0, p)
      encima?.(f, w, p)
      choque(a, b, w / 2, 0.14, f.ry, alto + (encima ? 0.9 : 0.1))
    }
  }
  // Jardines delanteros de la acera norte y pretil sobre el río, según las fotos libres de 2019.
  tapia(-424.5, -142.2, -412.4, -134.2, 1.5, '#e4e0d6', L.plaster + 1)
  tapia(-395.5, -127.7, -370.5, -111.5, 0.95, '#b3a58c', L.stone + 1, (f, w, p) =>
    f.box(w + 0.02, 0.75, 0.16, 0, 1, 0, '#d8a878', L.plaster + 1, 0, p),
  )
  cierre(-370, -111, -362.2, -106, '#696655', 0)
  tapia(-361.3, -100.6, -337.3, -85.1, 0.9, '#d9c7a2', L.plaster + 1, (f, w, p) => {
    f.box(0.42, 1.75, 0.42, -w / 2, 0, 0, '#b77a58', L.brick + 1)
    f.add(new THREE.SphereGeometry(0.2, 10, 8), -w / 2, 1.95, 0, '#cbbb98')
    for (const y of [1.05, 1.62]) f.box(w, 0.035, 0.03, 0, y, 0, '#e2d6b4', METAL, 0, p)
    for (let u = -w / 2 + 0.35; u < w / 2; u += 0.16) f.box(0.02, 0.72, 0.02, u, 0.95 + Math.tan(p) * u, 0, '#e2d6b4', METAL)
  })
  banco(-364.5, -103.4, 0.55)
  papelera(-366.5, -104.8)

  o.zona()
  paso(-306.3, -69.7, 0.17, -0.985, 8)
  paso(-211.5, -50, 0.24, -0.97, 8)
  for (const [x, z, X, Z] of [
    [-295, -58.4, -256, -52.4],
    [-256, -52.4, -231, -47.8],
    [-231, -47.8, -214, -43],
  ])
    tapia(x, z, X, Z, 0.85, '#a89a80', L.stone + 1)
  // Plátanos de acera que se ven en la ortofoto.
  for (const [x, z] of [
    [-419.5, -137.5],
    [-411.5, -131.6],
    [-399.5, -123.8],
    [-375, -109.3],
    [-367.5, -104],
    [-358.5, -97.5],
    [-328.5, -79.5],
    [-320, -75.6],
    [-281, -66.4],
    [-272, -65],
    [-236.5, -59],
    [-224, -55.8],
    [-314.5, -66],
    [-341, -76.4],
    [-357, -87],
    [-372.5, -96.5],
  ])
    if (o.map.calzada(x, z) > 0.7) o.map.orto.trees.push(x, z, 24)
}
