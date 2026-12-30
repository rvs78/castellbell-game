/** Correcciones del mapa según las fotografías del autor: carriles y aparcamiento de Joaquim Borràs, y puertas reales de algunos locales. */
import { boxRing, inPoly, type Place, type WorldMap } from '../world/map'
import info from './places.json'

/** Marco de la calle: origen en la puerta de La Cova, u hacia el este y v hacia la acera de enfrente. */
export const calle = (m: WorldMap) => {
  const p = m.places.find(q => q.id === 'lacova')!,
    skew = (u: number) => -0.0165 * u
  return {
    p,
    skew,
    at: (u: number, v: number) => {
      const w = v + skew(u)
      return [p.x + p.nz * u + p.nx * w, p.z - p.nx * u + p.nz * w] as [number, number]
    },
    uv: (x: number, z: number) => {
      const dx = x - p.x,
        dz = z - p.z,
        u = dx * p.nz - dz * p.nx
      return [u, dx * p.nx + dz * p.nz - skew(u)] as [number, number]
    },
  }
}
/** Límites transversales de la calle en metros. */
export const VIA = { u0: -66, u1: 26, norte: 2.65, sur: 8.25, bordillo: 10.25, fachada: 11.75 }

/** Recinto de la piscina: rectángulo girado en metros y cota de la playa. */
export const RECINTO = { x: -404.04, z: -312.74, hx: 28.5, hz: 30.4, a: 0.2974, y: 181.16 }
const fuera = (x: number, z: number) => {
  const { a, hx, hz } = RECINTO,
    dx = x - RECINTO.x,
    dz = z - RECINTO.z,
    c = Math.cos(a),
    s = Math.sin(a)
  return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - hx), Math.max(0, Math.abs(dx * s + dz * c) - hz))
}
export const enRecinto = (x: number, z: number) => fuera(x, z) === 0

/** Zona deportiva sobre el campo de fútbol, medida en la ortofoto y el LiDAR del ICGC: terraza de tenis y pádel, y pista cubierta. */
export const TERRAZA = { x: -52.5, z: -325, hx: 18.5, hz: 20.5, y: 185.9, a: -0.42 }
export const COBERTA = { x: -18.5, z: -314.5, hx: 15.6, hz: 22.6, y: 184.8, a: -0.42 }
/** Las dos pistas de pádel. Se juega en la primera. */
export const PADEL = { x: -51, z: -313.7, y: TERRAZA.y, a: -0.42 },
  PADEL2 = { x: -67.5, z: -319.7, y: TERRAZA.y, a: -0.42 + Math.PI / 2 }
/** Recinto de los módulos escolares y parque infantil, al norte de l'Avinguda. */
export const ESCOLA = [-551, -310, -543.5, -325.5, -505, -335.5, -503.5, -339.5, -458, -355, -455.8, -360, -489.5, -282, -501, -277],
  PARC = [-479.5, -269.5, -460, -301, -452, -302, -443.5, -269, -447, -261.5, -459, -259]
/** Casa en venta y helipuerto: ficticios, en prados sin edificar junto a la parroquia. */
export const CASA = { x: -20, z: -145, hx: 9, hz: 8, y: 0 },
  HELI = { x: -45, z: -170, hx: 9, hz: 9, y: 0 }
/** Plaza de la iglesia de la Bauma: cota del pavimento y distancia de la portada al muro de la ribera. */
export const BAUMA = { x: 0, z: 0, hx: 10.6, hz: 6.6, y: 0, a: 0, rio: 9.4 }
/** Campo de fútbol: centro, medios lados y giro medidos sobre la ortofoto; cota intermedia de la parcela. */
export const CAMPO = { x: 56.5, z: -291, hx: 57, hz: 35.5, y: 182.22, a: -0.4335 }
/** Allana un rectángulo, girado si lleva `a`; `lejos` es el ancho del talud y `clase`, el suelo que queda. */
function explana(m: WorldMap, P: { x: number; z: number; hx: number; hz: number; y: number; a?: number }, lejos = 13, clase = 2) {
  const W = m.nx + 1,
    Y = (P.y ||= m.terrain(P.x, P.z)),
    antes = m.llano,
    C = Math.cos(P.a ?? 0),
    S = Math.sin(P.a ?? 0),
    d = (x: number, z: number) => {
      const dx = x - P.x,
        dz = z - P.z
      return Math.hypot(Math.max(0, Math.abs(dx * C - dz * S) - P.hx), Math.max(0, Math.abs(dx * S + dz * C) - P.hz))
    }
  m.llano = (x, z) => (d(x, z) === 0 ? Y + 0.02 : antes(x, z))
  for (let j = 0; j <= m.nz; j++)
    for (let i = 0; i < W; i++) {
      const x = m.x0 + i * m.s,
        z = m.z0 + j * m.s,
        k = d(x, z)
      if (k > lejos) continue
      const o = j * W + i
      m.h[o] = Y + (m.h[o] - Y) * suave((k - lejos * 0.3) / (lejos * 0.7)) - (k < 1 ? 0.1 : 0)
      if (k < 3) m.cls[o] = clase
    }
  if (m.orto) {
    const T = m.orto.trees
    m.orto.trees = T.filter((_, i) => {
      const o = i - (i % 3)
      return d(T[o], T[o + 1]) > 1.5
    })
  }
}

const cerca = (r: number[], x: number, z: number) => {
  let b = 1e9
  for (let i = 0; i < r.length; i += 2) {
    const j = (i + 2) % r.length,
      dx = r[j] - r[i],
      dz = r[j + 1] - r[i + 1],
      t = Math.min(1, Math.max(0, ((x - r[i]) * dx + (z - r[i + 1]) * dz) / (dx * dx + dz * dz)))
    b = Math.min(b, Math.hypot(x - r[i] - dx * t, z - r[i + 1] - dz * t))
  }
  return b
}
/** El Caliu: cota de la planta baja, edificios de suroeste a nordeste con su alero en metros sobre ella, y contorno de la explanada.
 * Alturas del LiDAR 2021-2023 y contorno de la ortofoto de 2025, ambos del ICGC (CC BY 4.0). La punta oeste se recorta para no pisar el ramal. */
export const CALIU = {
  y: 135.3,
  aleros: { 1574: 7.6, 1576: 8.9, 1575: 7.8 } as Record<number, number>,
  suelo: [
    222, 878, 223.3, 877.2, 228.9, 873.6, 243, 869.2, 253, 865.8, 256.5, 867.5, 261, 874, 268.5, 878.5, 278, 883.5, 276, 887, 270.8, 891.8,
    264.9, 895.7, 256.4, 900.2, 252, 897.5, 249, 896.5, 243, 895, 238, 891.5, 233, 889.5, 228, 886.5, 222, 882,
  ],
}
/** Rebaja el talud que la malla de 4 m mete en la explanada y contra el hastial. Solo quita tierra, y nunca junto a una calzada. */
function explanadaCaliu(m: WorldMap) {
  const { suelo, y: Y, aleros } = CALIU,
    W = m.nx + 1,
    antes = m.llano,
    casas = Object.keys(aleros).map(i => m.buildings[+i]),
    // hacia dentro del edificio, desde el centro de la fachada noroeste
    fondo = (x: number, z: number) => (x - 267.85) * 0.551 + (z - 893.75) * 0.834,
    vias = m.roads.filter(r => !r.b && r.p.some((v, i) => i % 3 === 0 && v > 190 && v < 325 && r.p[i + 2] > 840 && r.p[i + 2] < 945)),
    // `m.calzada` guarda sus tramos la primera vez, y aquí las calles aún están cambiando
    aCalzada = (x: number, z: number) => {
      let b = 1e9
      for (const { p, w } of vias)
        for (let i = 0; i + 5 < p.length; i += 3) {
          const dx = p[i + 3] - p[i],
            dz = p[i + 5] - p[i + 2],
            t = Math.min(1, Math.max(0, ((x - p[i]) * dx + (z - p[i + 2]) * dz) / (dx * dx + dz * dz || 1)))
          b = Math.min(b, Math.hypot(x - p[i] - dx * t, z - p[i + 2] - dz * t) - w / 2)
        }
      return b
    }
  for (let j = Math.ceil((862 - m.z0) / m.s); j <= (922 - m.z0) / m.s; j++)
    for (let i = Math.ceil((214 - m.x0) / m.s); i <= (298 - m.x0) / m.s; i++) {
      const x = m.x0 + i * m.s,
        z = m.z0 + j * m.s,
        o = j * W + i,
        dentro = inPoly(suelo, x, z),
        d = dentro ? 0 : cerca(suelo, x, z),
        e = casas.some(b => inPoly(b.r, x, z)) ? 0 : Math.min(...casas.map(b => cerca(b.r, x, z))),
        f = fondo(x, z)
      // sin hierba sobre el pavimento
      if (d < 2.5 && m.cls[o] !== 7) m.cls[o] = 2
      if (d > 30 || aCalzada(x, z) < 4) continue
      // cae unos 0,9 m de la fachada a la carretera; fuera sube en talud
      const plano = Y - 0.9 * Math.min(1, Math.max(0, -f / 34)) + Math.max(0, d - 1.5) * 0.55,
        // detrás, el suelo real llega a unos 2 m sobre la planta baja
        detras = Y + 0.1 + Math.max(0, f) * 0.15 + Math.max(0, e - 2) * 0.8
      m.h[o] = Math.min(m.h[o], plano, detras)
    }
  // el pavimento que dibuja caliu.ts queda 5 cm por encima del terreno
  m.llano = (x, z) => (x > 222 && x < 278 && z > 865 && z < 901 && inPoly(suelo, x, z) ? m.terrain(x, z) + 0.05 : antes(x, z))
  for (const [i, h] of Object.entries(aleros)) {
    const b = m.buildings[+i],
      e = Math.round(h * 10)
    Object.assign(b, { y: Y, lo: Math.min(b.lo, Y - 1.5), f: 2, m: [e, e, 0, 0, 0] })
    // el choque se creó con la cota antigua, cuatro metros más alta
    for (const l of m['solids'].values()) for (const s of l) if (s.r === b.r) Object.assign(s, { bottom: b.lo - 5, top: Y + h + 2.2 })
  }
}
function piscina(m: WorldMap) {
  const W = m.nx + 1,
    Y = RECINTO.y
  m.llano = (x, z) => (enRecinto(x, z) ? Y + 0.04 : null)
  const raw = Float32Array.from(m.h),
    P = m.raw.pools.filter(q => enRecinto(q.r[0], q.r[1]))
  for (const q of P) q.h = Y - 0.24
  for (let j = 0; j <= m.nz; j++)
    for (let i = 0; i < W; i++) {
      const x = m.x0 + i * m.s,
        z = m.z0 + j * m.s,
        d = fuera(x, z)
      if (d > 16) continue
      const t = Math.max(0, (d - 4) / 12),
        o = j * W + i
      m.h[o] = Y + (raw[o] - Y) * t * t * (3 - 2 * t)
      if (d < 3) m.cls[o] = 2
      if (d === 0 && (m.water(x, z) !== null || P.some(q => cerca(q.r, x, z) < 5))) m.h[o] -= 1.2
    }
  for (const b of [2271, 2272]) Object.assign(m.buildings[b], { y: Y, lo: Y - 0.5, f: 1 })
}

/** Rotonda del Jackpot: centro y radio del eje. */
export const ROTONDA = { x: 151.55, z: -3.67, r: 6.16 }
/** Contorno del parque de la plaça de Barcelona, por dentro de la calle curva. Los tres primeros puntos y el último dan a Sant Jeroni. */
export const PARQUE = [
  162.4, -8.2, 166.6, -7.14, 169.5, -6.75, 194.2, 2.45, 195.1, -3, 194.4, -12, 193.1, -16.3, 191.1, -18.6, 187.5, -20.9, 184, -22.5, 177,
  -24.35, 170.6, -23, 166.5, -20.8, 163.6, -18.2, 161.1, -14.8, 160.2, -13.3, 160.3, -12, 161.3, -10.4,
]
const suave = (t: number) => {
  t = Math.min(1, Math.max(0, t))
  return t * t * (3 - 2 * t)
}
/** Pavimento de la plaza y rotonda en un solo plano. */
function plaza(m: WorldMap) {
  const W = m.nx + 1,
    calle = m.roads.find(r => r.n === 'Plaça de Barcelona')!,
    eje: number[] = []
  for (let i = 0; i < calle.p.length; i += 3) eje.push(calle.p[i], calle.p[i + 2])
  const alEje = (x: number, z: number) => {
    let b = 1e9
    for (let i = 0; i + 3 < eje.length; i += 2) {
      const dx = eje[i + 2] - eje[i],
        dz = eje[i + 3] - eje[i + 1],
        t = Math.min(1, Math.max(0, ((x - eje[i]) * dx + (z - eje[i + 1]) * dz) / (dx * dx + dz * dz)))
      b = Math.min(b, Math.hypot(x - eje[i] - dx * t, z - eje[i + 1] - dz * t))
    }
    return b
  }
  const nodo = (x0: number, x1: number, z0: number, z1: number, f: (x: number, z: number, o: number) => void) => {
    for (let j = Math.floor((z0 - m.z0) / m.s); j <= (z1 - m.z0) / m.s; j++)
      for (let i = Math.floor((x0 - m.x0) / m.s); i <= (x1 - m.x0) / m.s; i++) f(m.x0 + i * m.s, m.z0 + j * m.s, j * W + i)
  }
  nodo(140, 218, -46, 24, (x, z, o) => {
    if (inPoly(PARQUE, x, z) || alEje(x, z) < 3.6) m.cls[o] = 7
  })
  const { x: X, z: Z } = ROTONDA,
    h0 = [
      [0, 0],
      [8, 0],
      [-8, 0],
      [0, 8],
      [0, -8],
    ].map(([a, b]) => m.terrain(X + a, Z + b)),
    c = h0.reduce((a, b) => a + b) / 5,
    gx = (h0[1] - h0[2]) / 16,
    gz = (h0[3] - h0[4]) / 16
  nodo(X - 20, X + 20, Z - 20, Z + 20, (x, z, o) => {
    const w = suave((18 - Math.hypot(x - X, z - Z)) / 6)
    m.h[o] += (c + gx * (x - X) + gz * (z - Z) - m.h[o]) * w
    if (w === 1) m.cls[o] = 7
  })
  for (const r of m.roads)
    if (!r.b)
      for (let i = 0; i < r.p.length; i += 3) if (Math.hypot(r.p[i] - 172, r.p[i + 2] + 8) < 46) r.p[i + 1] = m.terrain(r.p[i], r.p[i + 2])
  for (const d of m.doors) if (Math.hypot(d.x - 172, d.z + 8) < 50) d.y = m.terrain(d.x + d.nx, d.z + d.nz)
  // plantas que se ven en las fotos y arranque de cada fachada a la cota de su acera
  for (const [i, f, nx, nz] of [
    [381, 3, -0.7, 0.71],
    [382, 3, -0.98, 0.21],
    [383, 3, -0.96, 0.29],
    [385, 2, -0.98, 0.19],
    [387, 2, -0.93, 0.37],
    [394, 3, -0.18, 0.98],
    [395, 4, -0.18, 0.98],
    [399, 1, -0.13, 0.99],
    [393, 1, -0.4, 0.92],
    [409, 1, 0.67, 0.74],
    [408, 3, -0.33, 0.94],
    [337, 3, -0.23, -0.97],
    [212, 3, 0.31, -0.95],
  ]) {
    const b = m.buildings[i],
      q = frente(m, i, [nx, nz])
    b.f = f
    b.y = i === 212 ? b.y : m.terrain(q.x + q.nx * 0.8, q.z + q.nz * 0.8) + 0.1
    b.lo = Math.min(b.lo, b.y - 3)
  }
  const b = m.places.find(q => q.id === 'bonarea')!
  b.y = m.terrain(b.x + b.nx * 1.5, b.z + b.nz * 1.5)
}

/** Terraplén de la parroquia: la nave queda a la cota `PISO`, por encima de la avinguda. */
export const PARROQUIA = { piso: 168.2, talud: [-30.2, -73, -58.5, -82.6, -61, -100, -51.2, -101, -22.7, -91.8, -24.2, -89.5] }
function esglesia(m: WorldMap) {
  const T = PARROQUIA.talud,
    W = m.nx + 1
  for (let j = Math.floor((-104 - m.z0) / m.s); j <= (-68 - m.z0) / m.s; j++)
    for (let i = Math.floor((-66 - m.x0) / m.s); i <= (-20 - m.x0) / m.s; i++) {
      const x = m.x0 + i * m.s,
        z = m.z0 + j * m.s,
        o = j * W + i
      if (!inPoly(T, x, z)) continue
      m.h[o] = Math.max(m.h[o], 167.95)
      m.cls[o] = 2
    }
}

/** Ancho de cada calzada del paseo, en metros. */
export const CALZADA = 4.6
/** Aceras, mediana y patio pavimentados a lo largo de la avinguda: sin hierba sobre el pavimento. */
function aceras(m: WorldMap) {
  // el paseo tiene dos calzadas de un solo sentido: más estrechas, con una mediana ancha en medio
  const dobles = m.roads.filter(
    r =>
      r.n === 'Avinguda de Catalunya' &&
      r.k === 'residential' &&
      Math.min(r.p[0], r.p[r.p.length - 3]) < -500 &&
      Math.max(r.p[0], r.p[r.p.length - 3]) > -110,
  )
  for (const r of dobles) r.w = CALZADA
  const junto = (i: number) => {
    const [x, z] = m.raw.nodes[i]
    return dobles.some(r => {
      for (let k = 0; k + 3 < r.p.length; k += 3) {
        const dx = r.p[k + 3] - r.p[k],
          dz = r.p[k + 5] - r.p[k + 2],
          t = Math.min(1, Math.max(0, ((x - r.p[k]) * dx + (z - r.p[k + 2]) * dz) / (dx * dx + dz * dz || 1)))
        if (Math.hypot(r.p[k] + dx * t - x, r.p[k + 2] + dz * t - z) < 0.6) return true
      }
      return false
    })
  }
  for (const e of m.raw.edges) if (junto(e[0]) && junto(e[1])) e[3] = CALZADA
  const W = m.nx + 1,
    PISOS = [-404, -196, -401, -199, -422, -213, -445, -213, -445, -203, -424, -206],
    GRAU = [35, -49, 64, -40, 70, -60, 62, -74, 50, -70, 34, -60]
  const pon = (x: number, z: number, r: number) => {
    for (let j = Math.ceil((z - r - m.z0) / m.s); j <= (z + r - m.z0) / m.s; j++)
      for (let i = Math.ceil((x - r - m.x0) / m.s); i <= (x + r - m.x0) / m.s; i++)
        if (Math.hypot(m.x0 + i * m.s - x, m.z0 + j * m.s - z) < r) m.cls[j * W + i] = 7
  }
  for (const r of m.roads)
    if (r.n === 'Avinguda de Catalunya' && !r.b)
      for (let i = 0; i < r.p.length; i += 3) if (r.p[i] > -580) pon(r.p[i], r.p[i + 2], r.k === 'cycleway' ? 3.4 : 5.6)
  for (const T of [PISOS, GRAU])
    for (let x = -448; x < 72; x += m.s) for (let z = -216; z < -38; z += m.s) if (inPoly(T, x, z)) pon(x, z, 2.9)
}

export function ajustar(m: WorldMap) {
  // lugares que no salen del mapa generado
  for (const [id, x, z, nx, nz, g] of [
    ['forn', 0, 0, -0.35, 0.94, 27],
    ['estanc', 0, 0, 0.33, -0.944, 7],
    ['peixos', 0, 0, 0.33, -0.944, 6],
    ['calmisto', 0, 0, 0.816, 0.577, 749],
    ['queviures', 0, 0, -0.18, 0.98, 364],
    ['cap', -14.35, -119.75, 0.3, 0.954, 75],
    ['padel', PADEL.x - 7.4 * Math.sin(PADEL.a), PADEL.z - 7.4 * Math.cos(PADEL.a), -Math.sin(PADEL.a), -Math.cos(PADEL.a), 0],
    ['casa', CASA.x, CASA.z + 1.6, 0, 1, 0],
    ['helipuerto', HELI.x, HELI.z + 4, 0, 1, 0],
    [
      'futbol',
      CAMPO.x + 27.6 * Math.cos(CAMPO.a) + 34 * Math.sin(CAMPO.a),
      CAMPO.z - 27.6 * Math.sin(CAMPO.a) + 34 * Math.cos(CAMPO.a),
      -Math.sin(CAMPO.a),
      -Math.cos(CAMPO.a),
      0,
    ],
  ] as const)
    if (!m.places.some(q => q.id === id)) m.places.push({ ...info.find(q => q.id === id)!, x, z, y: 0, nx, nz, g, len: 0, off: 0 } as Place)
  piscina(m)
  plaza(m)
  esglesia(m)
  explana(m, CASA, 8, 1)
  explana(m, HELI, 10, 1)
  explana(m, CAMPO)
  explana(m, TERRAZA, 9)
  explana(m, COBERTA, 5)
  for (let j = 0; j <= m.nz; j++)
    for (let i = 0; i <= m.nx; i++) {
      const x = m.x0 + i * m.s,
        z = m.z0 + j * m.s
      if (x < -555 || x > -440 || z < -365 || z > -255) continue
      if (inPoly(ESCOLA, x, z)) m.cls[j * (m.nx + 1) + i] = 7
      else if (inPoly(PARC, x, z)) m.cls[j * (m.nx + 1) + i] = 2
    }
  m.buildings[1252].lo = CAMPO.y - 1
  // el castillo corona el peñasco: sin allanarlo, la roca asoma por delante de la puerta
  const cas = m.places.find(q => q.id === 'castell')!
  explana(m, { x: -307, z: -1494, hx: 13, hz: 12, y: 205, a: Math.atan2(cas.nx, cas.nz) }, 12, 3)
  cas.y = m.terrain(cas.x + cas.nx * 1.5, cas.z + cas.nz * 1.5)
  for (const b of m.buildings)
    if (Math.hypot(b.r[0] + 307, b.r[1] + 1494) < 45)
      b.lo = Math.min(b.lo, ...Array.from({ length: b.r.length / 2 }, (_, k) => m.terrain(b.r[k * 2], b.r[k * 2 + 1]) - 0.5))
  const c = calle(m),
    { p } = c,
    ramp = (u: number) => {
      const t = Math.min(1, Math.max(0, Math.min((u - VIA.u0 + 8) / 10, (VIA.u1 + 10 - u) / 10)))
      return t * t * (3 - 2 * t)
    },
    move = (x: number, z: number): [number, number] => {
      const [u, v] = c.uv(x, z),
        k = Math.abs(v - 6.3) < 1.6 ? ramp(u) * 0.85 : 0
      return [x - p.nx * k, z - p.nz * k]
    }
  // los carriles van pegados al norte; al sur queda la franja de aparcamiento
  const i = m.roads.findIndex(r => r.k === 'tertiary' && r.n === 'Carrer de Joaquim Borràs'),
    r = m.roads[i]
  if (r) {
    const a = r.p,
      cut: number[][] = [[], [], []]
    let last = -1
    const inside = (k: number) => {
        const u = c.uv(a[k], a[k + 2])[0]
        return u > VIA.u0 && u < VIA.u1 && Math.abs(c.uv(a[k], a[k + 2])[1] - 6.3) < 3
      },
      first = Array.from({ length: a.length / 3 }, (_, k) => k * 3).findIndex(inside)
    for (let k = 0; k < a.length; k += 3) {
      const s = inside(k) ? 1 : k / 3 < first ? 0 : 2,
        [x, z] = move(a[k], a[k + 2]),
        q = [x, a[k + 1], z]
      if (last >= 0 && s !== last) cut[last].push(...q)
      cut[s].push(...q)
      last = s
    }
    m.roads.splice(i, 1, ...cut.map((q, k) => ({ ...r, w: k === 1 ? 5.6 : r.w, p: new Float32Array(q) })).filter(q => q.p.length > 5))
  }
  const N = m.raw.nodes,
    on = N.map(n => {
      const [u, v] = c.uv(n[0], n[1])
      return Math.abs(v - 6.3) < 1.6 && u > VIA.u0 && u < VIA.u1
    })
  N.forEach(n => {
    ;[n[0], n[1]] = move(n[0], n[1])
  })
  for (const e of m.raw.edges) if (on[e[0]] && on[e[1]]) e[3] = 5.6
  // delante del Hostal Nou hay acera, no calzada
  const h = m.places.find(q => q.id === 'hostalnou')!,
    hu = (x: number, z: number) => {
      const dx = x - h.x,
        dz = z - h.z
      return [dx * h.nz - dz * h.nx, dx * h.nx + dz * h.nz]
    },
    off = (x: number, z: number) => {
      const [u, v] = hu(x, z)
      return u > -34 && u < 12 && v > -7 && v < 6
    }
  m.roads = m.roads.filter(
    q => !((q.k === 'living_street' && off(q.p[0], q.p[2])) || (q.k === 'living_street' && off(q.p[q.p.length - 3], q.p[q.p.length - 1]))),
  )
  m.raw.edges = m.raw.edges.filter(e => !(off(N[e[0]][0], N[e[0]][1]) || off(N[e[1]][0], N[e[1]][1])))
  // puertas: [lugar, edificio, desplazamiento por la fachada, arista opcional]
  const put = (id: string, b: number, du: number, dir?: [number, number]) => {
    const q = m.places.find(o => o.id === id)!,
      f = frente(m, b, dir ?? [q.nx, q.nz])
    q.x = f.x + f.nz * du
    q.z = f.z - f.nx * du
    q.nx = f.nx
    q.nz = f.nz
    q.len = f.w
    q.g = m.buildings[b].g
    q.y = m.terrain(q.x + q.nx * 1.5, q.z + q.nz * 1.5)
  }
  m.buildings[611].f = 2
  const j = m.places.find(o => o.id === 'jackpot')!
  // El Racó abre en el chaflán de su esquina
  put('elraco', 144, 0, [0.86, -0.51])
  put('jackpot', 214, 0, [j.nx * 0.46 - j.nz * 0.88, j.nz * 0.46 + j.nx * 0.88])
  put('hostalnou', 611, 1.2)
  // El Refugi abre al porche en chaflán, donde está su rótulo
  put('refugi', 1087, 2, [-0.63, 0.78])
  put('ajuntament', 88, 1.55)
  put('casino', 83, 0)
  put('forn', 78, 1.6)
  put('taller', 353, -3.5)
  put('farmacia', 359, 1.3)
  // Riera, en el 45-47; Peixos 92, a dos puertas, en el 49
  put('estanc', 29, 0.55)
  put('peixos', 27, 1.58)
  // Bauma, 33 según un directorio de recogida de paquetes; la puerta, donde el croquis del autor
  put('calmisto', 1775, 0.9)
  // El Caliu abre a su explanada, al noroeste, y no al talud del ramal. La puerta exacta es una deducción
  explanadaCaliu(m)
  put('caliu', 1576, 1, [-0.55, -0.83])
  {
    const { x, z, nx, nz, y, g } = m.places.find(o => o.id === 'caliu')!
    for (const d of m.doors) if (d.g === g) Object.assign(d, { x, z, nx, nz, y })
  }
  // la tienda del final: esquina de la calle siguiente al callejón
  // la fachada de la Bauma da a la plaza, con el río del lado de la torre
  put('bauma', 1786, 0, [0.693, -0.721])
  {
    // delante de la portada, el relieve medido cae hacia el río; la plaza real es llana y acaba en un muro
    const b = m.places.find(o => o.id === 'bauma')!,
      u = BAUMA.rio - BAUMA.hx + 0.2,
      v = BAUMA.hz + 0.1
    BAUMA.x = b.x + b.nz * u + b.nx * v
    BAUMA.z = b.z - b.nx * u + b.nz * v
    BAUMA.y = b.y
    BAUMA.a = Math.atan2(b.nx, b.nz)
    const cls = m.cls.slice()
    explana(m, BAUMA, 4.5, 7)
    // al otro lado del muro sigue la ribera
    for (let j = 0; j <= m.nz; j++)
      for (let i = 0; i <= m.nx; i++) {
        const x = m.x0 + i * m.s - b.x,
          z = m.z0 + j * m.s - b.z
        if (Math.abs(x) < 40 && Math.abs(z) < 40 && x * b.nz - z * b.nx > BAUMA.rio) m.cls[j * (m.nx + 1) + i] = cls[j * (m.nx + 1) + i]
      }
  }
  // la calle que sale junto a la tienda no tiene nombre en el mapa libre; lo da el autor
  const valls = m.roads.find(r => !r.n && Math.hypot(r.p[r.p.length - 3] + 315, r.p[r.p.length - 1] + 70) < 3)
  if (valls) {
    valls.n = 'Carrer de Joan Valls'
    // también según el autor, asfaltada: en el mapa libre consta como pista
    valls.k = 'service'
  }
  put('queviures', 774, -frente(m, 774, [-0.18, 0.98]).w * 0.2, [-0.18, 0.98])
  const s = m.places.find(o => o.id === 'cap')!
  s.y = m.terrain(s.x + s.nx * 1.5, s.z + s.nz * 1.5)
  for (const [i, f] of [
    [353, 4],
    [359, 3],
    [363, 3],
    [366, 3],
    [187, 2],
    [188, 2],
    [206, 3],
    [192, 3],
    [45, 3],
    [52, 3],
    [57, 3],
  ])
    m.buildings[i].f = f
  for (const i of [187, 188]) {
    const b = m.buildings[i]
    b.y = m.terrain(68, -41) - 0.1
    b.lo = Math.min(b.lo, b.y - 3)
  }
  aceras(m)
}
/** Arista de un edificio que mira en la dirección dada: centro, normal y ancho. */
export function frente(m: WorldMap, b: number, dir: [number, number]) {
  const r = m.buildings[b].r,
    n = r.length / 2
  let area = 0
  for (let i = 0, j = n - 1; i < n; j = i++) area += r[j * 2] * r[i * 2 + 1] - r[i * 2] * r[j * 2 + 1]
  let best = { x: 0, z: 0, nx: 0, nz: 1, w: 0 },
    s = -1
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      dx = r[j * 2] - r[i * 2],
      dz = r[j * 2 + 1] - r[i * 2 + 1],
      w = Math.hypot(dx, dz) || 1,
      k = area > 0 ? 1 : -1,
      nx = (dz / w) * k,
      nz = (-dx / w) * k,
      d = nx * dir[0] + nz * dir[1],
      q = d > 0.9 ? d * 10 + w : d
    if (q > s) {
      s = q
      best = { x: (r[i * 2] + r[j * 2]) / 2, z: (r[i * 2 + 1] + r[j * 2 + 1]) / 2, nx, nz, w }
    }
  }
  return best
}
/** Muros bajos, verjas y surtidores que se dibujan sin colisión propia: x, z, mitades, giro y alto. */
const MACIZOS: [number, number, number, number, number, number][] = [
  [397.3, 711.9, 0.51, 6.61, -0.79, 1.25],
  [380.2, 707.7, 0.55, 4.09, -0.79, 1.25],
  [366.7, 116, 2.63, 0.92, -0.74, 1.15],
  [69.6, -43.4, 3.58, 0.19, -0.31, 1.25],
  [-320.7, -1490.8, 2.17, 0.8, -1.09, 1.15],
  [166.7, -61.3, 0.88, 1.25, -0.48, 1.25],
  [222.7, -23.9, 1.75, 0.8, -0, 1.05],
  [225.1, -21, 0.62, 1.43, -0.31, 1.15],
  [-395.9, -335.1, 1.41, 0.3, -0.52, 1.05],
  [-305, -1505.3, 1.59, 0.34, -0.65, 1.05],
  [-392.9, -333.3, 1.41, 0.29, -0.52, 1.05],
  [222.5, -18.7, 0.18, 1.52, -1.13, 1.15],
  [-465.6, -165.4, 0.24, 1.33, -0.26, 1.05],
  [-961.3, -837.6, 0.23, 1.21, -0.44, 1.25],
  [219.5, -22.9, 1.04, 0.3, -0.39, 0.95],
  [126.7, -9.7, 0.19, 0.79, -0.35, 1.15],
  [-963.7, -832.3, 0.22, 1.27, -0.44, 1.05],
  [-398.2, -336.5, 0.66, 0.29, -0.57, 1.05],
  [219.7, -17, 0.12, 1.36, -0.96, 1.25],
  [203.2, 1.7, 0.26, 0.28, -1.4, 1.25],
  [-127.1, -518.1, 1.23, 0.12, -0.13, 1.25],
  [128.9, -9, 0.16, 0.74, -0.39, 1.15],
  [143.2, 22, 0.23, 0.84, -0.09, 1.05],
  [413.3, 697.5, 0.4, 0.21, -0.79, 1.05],
]
export function macizos(m: WorldMap) {
  for (const [x, z, hx, hz, a, h] of MACIZOS) {
    const y = m.terrain(x, z)
    m.addSolid({ r: boxRing(x, z, hx, hz, a), bottom: y - 2, top: y + h + 0.25 })
  }
}
