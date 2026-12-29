/** Joaquim Borràs, tramo oeste. La fila tiene tres cuerpos escalonados por parcela.
 * La entrada ocupa el bajo saliente. Los pisos se retranquean hacia el interior. */
import { L, METAL } from '../../world/surface'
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
  const { M, Y, choque, franja, pinta, poste, arbusto } = utiles(o.map, () => o.g, o.t, o.paint)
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
  cierre(-451.4, -157.9, -425.4, -142.5, '#343334', 0.83)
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
  paso(-470, -161.08, 0.49, -0.872, 7)
  const senal = M(-466.2, -164.2, 0.87, 0.49)
  poste(senal, 0, 2.64)
  senal.box(0.66, 0.66, 0.05, 0, 2, 0, '#235899')
  for (let i = 0; i < 8; i++) senal.box(0.54 - i * 0.064, 0.061, 0.02, 0, 2.09 + i * 0.06, 0.031, '#f3efe3')
  senal.box(0.06, 0.2, 0.02, 0, 2.15, 0.05, '#28292d')

  o.zona()
  paso(-532.7, -201.2, 0.812, 0.584, 6)
  franja(o.g, -536.27, -201.1, -531.4, -197.6, 0.32, 0.13, '#494741')
  for (let i = 0; i < 40; i++) {
    const a = -536.27 + i * 0.122,
      b = -201.1 + i * 0.0875
    franja(o.g, a - 0.09, b + 0.13, a + 0.09, b - 0.13, 0.027, 0.14, '#a39c90')
  }
  cierre(-529.2, -198.6, -523.8, -206.1, '#696655', 0)
  cierre(-529.2, -198.6, -495, -181, '#696655', 0)
  for (const [j, x] of [-526, -521, -514, -508].entries()) arbusto(x, -200 + (x + 529) * 0.51, 0.84, j, ['#998245', '#937b47', '#aa914f'])
  const esquina = cara(1086, [0.81, 0.58], '#bb855e', 0.75)
  esquina.panel(-1, esquina.h - 2.1, '#eee8da', L.plaster + 1)
  esquina.win(0, esquina.h - 2.26, 1.5, 1.42, { blind: 0.72, bc: '#ede6da', sill: '#eee8da' })
  esquina.win(0, 0.94, 1.3, 1.25, { bars: true })
  esquina.cornice(esquina.h - 0.16, '#e7dece', 0.3)
}
