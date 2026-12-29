/** Equipamientos que no figuran en el Catastro ni en OpenStreetMap: pista cubierta, tenis y módulos escolares.
 * Contornos de la ortofoto y alturas del LiDAR del ICGC. Paredes, puertas y ventanas son aproximadas. */
import * as THREE from 'three'
import { boxRing, inPoly } from '../../world/map'
import { L, METAL, SMOOTH } from '../../world/surface'
import { COBERTA, ESCOLA, TERRAZA } from '../ajustes'
import { FONT, Fachada } from '../fachada'
import { utiles } from '../suelo'
import type { Obra } from './comun'

export function equipaments(o: Obra) {
  const { map, t } = o,
    { M, Y, choque, franja } = utiles(map, () => o.g, t, o.paint)
  const marco = (P: { x: number; y: number; z: number; a: number }) => new Fachada(o.g, t, P.x, P.y, P.z, Math.sin(P.a), Math.cos(P.a))
  const solido = (f: Fachada, u: number, v: number, hu: number, hv: number, abajo: number, arriba: number) => {
    const [x, z] = f.at(u, v)
    map.addSolid({ r: boxRing(x, z, hu, hv, f.ry), bottom: f.y + abajo, top: f.y + arriba })
  }

  /** Distancia de la entrada del instituto a un lado de su cierre. */
  const lejos = (i: number) => {
    const n = ESCOLA.length,
      [x, z, X, Z] = [ESCOLA[i * 2], ESCOLA[i * 2 + 1], ESCOLA[(i * 2 + 2) % n], ESCOLA[(i * 2 + 3) % n]],
      t = Math.min(1, Math.max(0, ((-495 - x) * (X - x) + (-279.5 - z) * (Z - z)) / ((X - x) ** 2 + (Z - z) ** 2)))
    return Math.hypot(x + (X - x) * t + 495, z + (Z - z) * t + 279.5)
  }

  // ---- pista cubierta: cubierta blanca a un agua sobre pórticos, abierta por los lados ----
  o.zona()
  {
    const f = marco(COBERTA),
      { hx, hz } = COBERTA,
      cae = Math.atan2(1.2, hz * 2),
      alto = (v: number) => 8.3 - Math.tan(cae) * v
    f.box(hx * 2, 0.4, hz * 2, 0, -0.34, 0, '#8f6a5a', L.concrete + 1)
    f.box(hx * 2 + 0.6, 0.22, hz * 2 + 0.6, 0, 8.4, 0, '#eceeea', SMOOTH, cae)
    solido(f, 0, 0, hx, hz, 7.6, 9.4)
    for (let i = 0; i <= 6; i++) {
      const v = -hz + 0.3 + (i * (hz * 2 - 0.6)) / 6,
        h = alto(v)
      for (const s of [-1, 1]) {
        f.box(0.3, h, 0.3, s * (hx - 0.2), 0, v, '#c9cdcc', METAL)
        solido(f, s * (hx - 0.2), v, 0.18, 0.18, -2, h)
      }
      f.box(hx * 2, 0.45, 0.18, 0, h - 0.45, v, '#c9cdcc', METAL)
    }
    const linea = (w: number, d: number, u: number, v: number) => f.box(w, 0.012, d, u, 0.065, v, '#f1efe8')
    for (const s of [-1, 1]) {
      linea(0.08, 40, s * 10, 0)
      linea(20, 0.08, 0, s * 20)
      linea(12, 0.08, 0, s * 14)
      for (const e of [-1, 1]) {
        linea(0.08, 6, e * 6, s * 17)
        f.box(0.1, 2.1, 0.1, e * 1.5, 0.05, s * 20.1, e < 0 ? '#c9302c' : '#f1efe8', SMOOTH)
        solido(f, e * 1.5, s * 20.1, 0.08, 0.08, 0, 2.1)
      }
      f.box(3.1, 0.1, 0.1, 0, 2.1, s * 20.1, '#c9302c', SMOOTH)
    }
    linea(20, 0.08, 0, 0)
    // grada interior de tres filas en el lado oeste, de cara al campo de fútbol
    for (let i = 0; i < 3; i++) {
      const u = -12.9 - i * 0.75,
        h = 0.42 * (i + 1)
      f.box(0.75, h, 24, u, 0.06, 0, '#b3b0a8', L.concrete + 1)
      f.box(0.38, 0.03, 23.8, u + 0.1, h + 0.06, 0, '#c9cdcc', SMOOTH)
      solido(f, u, 0, 0.375, 12, -2, h + 0.06)
      if (i < 2)
        for (let v = -10.5; v <= 10.5; v += 3) {
          const [x, z] = f.at(u + 0.1, v + i * 1.5)
          o.seats.push({ place: 'futbol', x, y: f.y + 0.06 + h - 0.42, z, yaw: f.ry + Math.PI / 2 })
        }
    }
  }

  // ---- tenis ----
  o.zona()
  {
    const f = marco({ ...TERRAZA, x: -46.5, z: -335.5 }),
      linea = (w: number, d: number, u: number, v: number) => f.box(w, 0.012, d, u, 0.076, v, '#f3f5f5')
    f.box(33, 0.4, 17, 0, -0.36, 0, '#8fa565', SMOOTH)
    f.box(23.77, 0.03, 10.97, 0, 0.042, 0, '#2f6cb0', SMOOTH)
    for (const s of [-1, 1]) {
      linea(23.77, 0.06, 0, s * 5.45)
      linea(23.77, 0.06, 0, s * 4.11)
      linea(0.06, 10.97, s * 11.85, 0)
      linea(0.06, 8.23, s * 6.4, 0)
      f.cyl(0.05, 0.05, 1.07, 0, 0.04, s * 6.2, '#26343a', METAL, 8)
      solido(f, 0, s * 6.2, 0.06, 0.06, 0, 1.1)
      // valla alta en los fondos
      for (let i = 0; i <= 6; i++) f.box(0.06, 3, 0.06, s * 16.4, 0, -8 + (i * 16) / 6, '#2f5a44', METAL)
      for (let y = 0.3; y <= 3; y += 0.3) f.box(0.015, 0.015, 16, s * 16.4, y, 0, '#4b6f5c', METAL)
      solido(f, s * 16.4, 0, 0.06, 8, -2, 3)
    }
    linea(12.8, 0.06, 0, 0)
    f.box(0.03, 0.08, 12.4, 0, 0.9, 0, '#f3f5f5')
    for (let y = 0.15; y < 0.9; y += 0.12) f.box(0.012, 0.012, 12.4, 0, y, 0, '#1b2226')
    for (let v = -6.2; v < 6.2; v += 0.2) f.box(0.012, 0.85, 0.012, 0, 0.05, v, '#1b2226')
    solido(f, 0, 0, 0.05, 6.2, 0, 0.95)
  }

  // ---- módulos escolares: una planta, cubierta plana blanca ----
  o.zona()
  const n: [number, number] = [-0.455, 0.89]
  for (const [x, z, w, d] of [
    [-544.1, -315.2, 6.3, 15.7],
    [-537.2, -314.4, 6.5, 19.8],
    [-527.6, -315.5, 6.3, 29.2],
    [-520.7, -314.6, 6.5, 34],
    [-511.8, -304.5, 12.9, 24.7],
    [-498.4, -297.5, 12.4, 24.9],
    [-532.6, -316, 4.2, 4],
    [-518, -309.5, 5, 4],
    [-504.6, -301.8, 4.4, 4],
  ]) {
    const f = M(x, z, ...n)
    f.y += 0.12
    f.box(w, 3.6, d, 0, -0.8, 0, '#ece8de', L.plaster + 1)
    f.box(w + 0.35, 0.22, d + 0.35, 0, 2.8, 0, '#f4f4f0', SMOOTH)
    choque(x, z, w / 2, d / 2, f.ry, 3.2)
    if (d < 5) continue
    // fachadas a l'Avinguda y al patio
    for (const s of [-1, 1]) {
      const [X, Z] = f.at(0, (s * d) / 2),
        q = new Fachada(o.g, t, X, f.y, Z, n[0] * s, n[1] * s, w)
      q.panel(-0.8, 1.05, '#c98b4e', L.plaster + 1)
      const k = Math.floor(w / 2.6)
      for (let i = 0; i < k; i++) {
        const u = ((i + 0.5) / k - 0.5) * (w - 0.6)
        if (s < 0 && !i) q.door(u, 1.5, 2.2, '#3f6f8f', { glass: true })
        else q.win(u, 0.95, 1.7, 1.25, { c: '#e6e8e6', blind: ((i + Math.round(d)) % 3) / 4, bc: '#e4ded0' })
      }
    }
  }
  // patio de color, en franjas que siguen el suelo
  for (let i = 0; i < 26; i++) {
    const x = -508 + i * 1.65,
      z = -319.5 + i * 0.84
    let a = -1
    for (let k = 0; k <= 60; k++) {
      const X = x + 0.455 * k,
        Z = z - 0.89 * k
      if (inPoly([-509, -319.5, -503, -337.5, -484, -343.5, -462, -350.5, -484.5, -304.5], X, Z)) a < 0 && (a = k)
      else if (a >= 0) {
        franja(o.g, x + 0.455 * a, z - 0.89 * a, X, Z, 1.86, 0.07, '#d9c67c', SMOOTH)
        break
      }
    }
  }
  const pista = M(-483, -327, 0.89, 0.455)
  for (const s of [-1, 1]) {
    const [x, z] = pista.at(0, s * 9),
      f = M(x, z, 0.89 * -s, 0.455 * -s)
    f.box(0.12, 3.1, 0.12, 0, 0, 0, '#4a5358', METAL)
    f.box(1.6, 1, 0.05, 0, 2.7, 0.3, '#f1efe8', SMOOTH)
    f.add(new THREE.TorusGeometry(0.23, 0.02, 6, 16).rotateX(Math.PI / 2), 0, 2.95, 0.6, '#d3532d', METAL)
    choque(x, z, 0.1, 0.1, 0, 3)
  }
  // cierre: murete y malla verde, con la entrada en la esquina de l'Avinguda
  for (let k = 0; k < ESCOLA.length; k += 2) {
    const j = (k + 2) % ESCOLA.length,
      [x, z, X, Z] = [ESCOLA[k], ESCOLA[k + 1], ESCOLA[j], ESCOLA[j + 1]],
      l = Math.hypot(X - x, Z - z),
      m = Math.ceil(l / 2.5),
      w = l / m
    for (let i = 0; i < m; i++) {
      const a = x + ((X - x) * (i + 0.5)) / m,
        b = z + ((Z - z) * (i + 0.5)) / m
      if (Math.hypot(a + 495, b + 279.5) < 2.4) continue
      const f = M(a, b, z - Z, X - x),
        p = Math.atan2(Y(...f.at(w / 2, 0)) - Y(...f.at(-w / 2, 0)), w)
      f.box(w + 0.02, 0.75, 0.2, 0, -0.35, 0, '#a5806a', L.concrete + 1, 0, p)
      f.box(0.05, 1.9, 0.05, -w / 2, 0, 0, '#3d6a4f', METAL)
      for (let h = 0.6; h < 1.9; h += 0.26) f.box(w, 0.014, 0.014, 0, h, 0, '#4f7a61', METAL, 0, p)
      choque(a, b, w / 2, 0.12, f.ry, 1.9)
    }
  }

  // rótulo junto a la entrada, en la malla; solo el oficio y el municipio
  {
    const [a, b] = [-495, -279.5],
      j = [...Array(ESCOLA.length / 2).keys()].reduce((p, q) => (lejos(q) < lejos(p) ? q : p)) * 2,
      k = (j + 2) % ESCOLA.length,
      l = Math.hypot(ESCOLA[k] - ESCOLA[j], ESCOLA[k + 1] - ESCOLA[j + 1]),
      [dx, dz] = [(ESCOLA[k] - ESCOLA[j]) / l, (ESCOLA[k + 1] - ESCOLA[j + 1]) / l],
      s = dz * (a + 510) - dx * (b + 310) > 0 ? 1 : -1,
      f = M(a - dx * 4.6 + dz * s * 0.16, b - dz * 4.6 - dx * s * 0.16, dz * s, -dx * s)
    for (const u of [-1.45, 1.45]) f.box(0.08, 2.5, 0.08, u, -0.3, -0.04, '#4a5358', METAL)
    f.box(3, 0.95, 0.05, 0, 1.2, 0, '#f4f2ea', SMOOTH)
    f.text('institut', 360, 2.9, 0.86, 0, 1.675, 0.035, (g, W, H) => {
      g.fillStyle = '#f4f2ea'
      g.fillRect(0, 0, W, H)
      g.fillStyle = '#24507a'
      g.font = `700 50px ${FONT}`
      g.fillText('INSTITUT', W / 2, H * 0.34, W * 0.9)
      g.font = `600 30px ${FONT}`
      g.fillText('Castellbell i el Vilar', W / 2, H * 0.74, W * 0.9)
    })
  }

  // ---- arbolado del parque infantil, cuyos juegos ya están en el mapa ----
  for (const [x, z] of [
    [-465, -292.5],
    [-468, -286],
    [-475, -272.5],
    [-469, -268.5],
    [-449.5, -281.5],
    [-447.2, -272.5],
    [-450.5, -262.5],
    [-454, -296],
    [-456, -305.2],
  ])
    map.orto.trees.push(x, z, 26)

  // ---- construcciones sin huella en el Catastro; las paredes y los huecos son aproximados ----
  const cuerpo = (
    x: number,
    z: number,
    n: [number, number],
    w: number,
    d: number,
    alero: number,
    cumbre: number,
    muro: string,
    teja: string,
    lay: number,
  ) => {
    const f = M(x, z, ...n),
      a = Math.atan2(cumbre - alero, d / 2),
      l = (d / 2 + 0.35) / Math.cos(a)
    f.box(w, alero + 2, d, 0, -2, 0, muro, L.plaster + 1)
    choque(x, z, w / 2, d / 2, f.ry, cumbre)
    if (cumbre === alero) {
      f.box(w + 0.4, 0.16, d + 0.4, 0, alero, 0, teja, lay)
      return f
    }
    const h = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, cumbre - alero)])
    f.add(
      new THREE.ExtrudeGeometry(h, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2),
      0,
      alero,
      0,
      muro,
      L.plaster + 1,
    )
    for (const s of [-1, 1]) f.box(w + 0.6, 0.12, l, 0, (alero + cumbre) / 2 - 0.02, (s * (d / 2 + 0.35)) / 2, teja, lay, s * a)
    return f
  }
  o.zona()
  {
    const n: [number, number] = [-0.125, 0.992],
      [w, d] = [16.6, 12.7],
      f = cuerpo(-14.7, 94.7, n, w, d, 5.2, 6.9, '#e6d3ab', '#c07a58', L.roof + 1)
    for (const s of [-1, 1]) {
      const [x, z] = f.at(0, (s * d) / 2),
        q = new Fachada(o.g, t, x, f.y, z, n[0] * s, n[1] * s, w)
      for (const u of [-6, -2, 2, 6]) {
        if (s > 0 && u === 2) q.door(u, 1.2, 2.2, '#6b4a33', { trim: '#d8cbb0' })
        else q.win(u, 1, 1.1, 1.25, { c: '#6b4a33', bars: true, sill: '#d8cbb0' })
        q.win(u, 3.5, 1.1, 1.25, { c: '#6b4a33', blind: 0.4, sill: '#d8cbb0' })
      }
    }
  }
  o.zona()
  {
    const n: [number, number] = [-0.49, 0.872]
    cuerpo(-543.8, -258.8, n, 10.2, 6.2, 4.3, 5.4, '#e4dfd3', '#c9a08e', METAL)
    const f = cuerpo(-545.6, -251.6, n, 12, 6, 2.7, 2.7, '#e9e6dd', '#efefeb', SMOOTH),
      [x, z] = f.at(0, 3)
    new Fachada(o.g, t, x, f.y, z, ...n, 12).shutter(2, 3, 2.3, '#a9a79c')
  }
}
