/** Piezas de decorado que comparten varios minijuegos. */
import { Geo } from '../world/geo'
import { rnd } from '../world/map'
import { L } from '../world/surface'

/** Hilera de casas de frente, desde `x` hacia el este, con la fachada en `Z`. `ventana` recibe las que tienen luz. */
export function casas(g: Geo, x: number, Z: number, n: number, ventana?: (x: number, y: number, z: number) => void) {
  for (let i = 0; i < n; i++) {
    const w = 4.6 + rnd(i) * 2.4,
      h = 6.2 + Math.floor(rnd(i + 3) * 3) * 2.7,
      z = Z - rnd(i + 8) * 0.7,
      cx = x + w / 2
    g.layer = [L.plaster, L.plaster, L.brick, L.stone][Math.floor(rnd(i + 5) * 4)] + 1
    g.box(w, h, 5, cx, h / 2, z - 2.5, ['#e8d8bd', '#efe9dc', '#d9b38c', '#e2c9a6', '#cfd2cc'][i % 5])
    g.layer = L.roof + 1
    g.box(w + 0.3, 0.16, 5.8, cx, h + 0.35, z - 2.3, '#b96f4c', 0, 0, 0.13)
    for (let y = 3.9; y < h - 1; y += 2.7)
      for (const k of [-0.25, 0.25]) {
        g.layer = L.persiana + 1
        g.box(0.95, 1.5, 0.05, cx + k * w, y, z + 0.02, ['#4d6b55', '#7a5a3c', '#8d959a'][i % 3])
        if (ventana && rnd(i * 5 + y + k) > 0.45) ventana(cx + k * w, y, z + 0.05)
        g.layer = L.concrete + 1
        g.box(1.15, 0.08, 0.2, cx + k * w, y - 0.8, z + 0.08, '#cfc6b6')
      }
    g.layer = L.wood + 1
    g.box(1.05, 2.15, 0.06, cx - w * 0.2, 1.08, z + 0.02, ['#6b4a2f', '#3f5a4a', '#574036'][i % 3])
    x += w + 0.02
  }
}
