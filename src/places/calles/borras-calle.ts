/** Suelo y mobiliario del Carrer de Joaquim Borràs: aceras, aparcamiento, terraza, contenedores, parada, quiosco y farolas. */
import * as THREE from 'three'
import { boxRing } from '../../world/map'
import { L, GLASS, METAL, SMOOTH } from '../../world/surface'
import { VIA } from '../ajustes'
import { FONT, Fachada, silla, mesa } from '../fachada'
import { type Obra } from './comun'

export function borrasCalle(o: Obra) {
  const { map, t, C, P, seats, bins, paint } = o
  const g = o.g
  const suelo = (u: number, v: number) => {
      const [x, z] = C.at(u, v)
      return map.terrain(x, z)
    },
    A0 = VIA.u0,
    A1 = VIA.u1 + 8
  const franja = (u0: number, u1: number, a: number, b: number, up: number, c: string, lay: number, step = 1) => {
    const o: number[] = [],
      n = Math.max(1, Math.round((u1 - u0) / step)),
      k = Math.max(1, Math.round((b - a) / 0.9))
    g.layer = lay
    const col = new THREE.Color(c)
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= k; j++) {
        const u = u0 + ((u1 - u0) * i) / n,
          v = a + ((b - a) * j) / k,
          [x, z] = C.at(u, v)
        o.push(g.n)
        g.pos.push(x, map.terrain(x, z) + up, z)
        g.nor.push(0, 1, 0)
        g.col.push(col.r, col.g, col.b)
        g.lay.push(lay)
        g.skin.push(0)
      }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < k; j++) {
        const p = o[i * (k + 1) + j],
          q = p + k + 1
        g.idx.push(p, p + 1, q, q, p + 1, q + 1)
      }
    g.layer = 0
  }
  const linea = (u0: number, u1: number, v: number) => {
    const p: number[] = []
    for (let u = u0; u <= u1; u += 2) {
      const [x, z] = C.at(u, v)
      p.push(x, map.terrain(x, z) + 0.13, z)
    }
    return p
  }
  const F = new Fachada(g, t, P.x, 0, P.z, P.nx, P.nz),
    bordillo = (u0: number, u1: number, v: number) => {
      for (let u = u0; u < u1; u++) {
        const y = (suelo(u, v) + suelo(u + 1, v)) / 2,
          w = v + C.skew(u + 0.5)
        map.piedras.push(
          [u + 0.008, u + 0.992].flatMap((k, i) => [P.x + P.nz * k + P.nx * w, suelo(u + i, v) + 0.14, P.z - P.nx * k + P.nz * w]),
        )
        F.box(0.985, 0.5, 0.2, u + 0.5, y - 0.36, w, '#a8a49b', L.granite + 1, 0, Math.atan2(suelo(u + 1, v) - suelo(u, v), 1))
      }
    }
  franja(A0, A1, -0.3, VIA.norte, 0.13, '#b7ae9f', L.panot + 1)
  bordillo(A0, A1, VIA.norte)
  franja(A0, 10, VIA.bordillo, VIA.fachada + 0.6, 0.13, '#b7ae9f', L.panot + 1)
  bordillo(A0, 24, VIA.bordillo)
  franja(10, 24, VIA.bordillo, 12.4, 0.13, '#b7ae9f', L.panot + 1)
  franja(A0, 24, VIA.sur - 0.35, VIA.bordillo - 0.05, 0.075, '#6f6e70', L.asphalt + 1)
  map.strip(linea(A0, A1, 1.2), 1.5)
  map.strip(linea(A0, 24, 11.2), 1.05)
  // pintura: línea de aparcamiento, paso de peatones y parada
  const pinta = (u: number, v: number, du: number, dv: number, c = '#dcdad2') => {
    const y = suelo(u, v),
      [x, z] = C.at(u, v)
    paint.add(
      new THREE.BoxGeometry(du, 0.012, dv),
      c,
      new THREE.Matrix4()
        .makeRotationFromEuler(new THREE.Euler(0, F.ry, Math.atan2(suelo(u + 0.5, v) - suelo(u - 0.5, v), 1), 'YXZ'))
        .setPosition(x, y + 0.105, z),
    )
  }
  for (let u = A0; u < 22; u++) if (u < -34 || u > -19) pinta(u + 0.5, VIA.sur + 0.02, 1, 0.1)
  for (let u = A0 + 7; u < 20; u++) if (u < -34 || u > -28) pinta(u + 0.5, 5.45, 1, 0.11)
  for (const c of [-30.5, 23.5, -62]) {
    const [x, z] = C.at(c, 5.52),
      [X, Z] = C.at(c, 6.52)
    map.pasos.push({ x, z, nx: X - x, nz: Z - z, l: 2.8 })
  }
  for (const c of [-30.5, 23.5, -62]) for (let k = 0; k < 6; k++) pinta(c, 3.15 + k * 0.95, 3.4, 0.5)
  for (let u = -28; u < -19; u++) pinta(u + 0.5, VIA.bordillo - 0.22, 1, 0.1, '#d9a92c')
  {
    const [x, z] = C.at(-23.5, 9.1),
      y = map.terrain(x, z) + 0.1,
      r = t.cell('bus', 300, 110, k => {
        k.fillStyle = '#dcdad2'
        k.font = `700 118px ${FONT}`
        k.fillText('BUS', 150, 60)
      })
    t.quad(
      r,
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([a, b]) => {
        const [X, Z] = C.at(-23.5 - a * 2.4, 9.1 + b * 0.75)
        return [X, Math.max(y, map.terrain(X, Z) + 0.1), Z]
      }),
    )
  }
  // terraza de La Cova: tarima, barandilla, pérgola y toldos
  {
    const u0 = -2,
      u1 = 6.6,
      a = VIA.sur + 0.1,
      b = VIA.bordillo - 0.02,
      uc = (u0 + u1) / 2,
      vc = (a + b) / 2,
      k = (u: number) => C.skew(u)
    let y = -1e9
    for (let u = u0; u <= u1; u++) y = Math.max(y, suelo(u, a), suelo(u, b))
    y += 0.13
    const wd = '#54382a',
      V = (u: number, v: number) => v + k(u)
    F.box(u1 - u0, 0.5, b - a, uc, y - 0.5, V(uc, vc), '#7a5a44', L.deck + 1)
    const [x0, z0] = C.at(u0, vc),
      [x1, z1] = C.at(u1, vc)
    map.strip([x0, y, z0, x1, y, z1], (b - a) / 2)
    const n = 4
    for (let i = 0; i <= n; i++) {
      const u = u0 + 0.07 + (i * (u1 - u0 - 0.14)) / n
      F.box(0.12, i % 2 ? 1.05 : 2.55, 0.12, u, y, V(u, a + 0.07), wd, L.wood + 1)
      if (i % 2 === 0) {
        F.box(0.12, 2.5, 0.12, u, y, V(u, b - 0.07), wd, L.wood + 1)
        F.box(0.1, 0.16, b - a + 0.5, u, y + 2.5, V(u, vc), wd, L.wood + 1)
      }
    }
    for (const v of [a + 0.07, b - 0.07]) F.box(u1 - u0 + 0.3, 0.15, 0.09, uc, y + 2.42, V(uc, v), wd, L.wood + 1)
    for (const h of [0.12, 0.55, 0.98]) F.box(u1 - u0, 0.07, 0.06, uc, y + h, V(uc, a + 0.07), wd, L.wood + 1)
    for (let u = u0 + 0.2; u < u1; u += 0.15) F.box(0.045, 0.85, 0.035, u, y + 0.14, V(u, a + 0.07), wd)
    for (const s of [u0 + 0.05, u1 - 0.05]) {
      for (const h of [0.12, 0.55, 0.98]) F.box(0.06, 0.07, b - a, s, y + h, V(s, vc), wd, L.wood + 1)
      for (let v = a + 0.2; v < b; v += 0.15) F.box(0.035, 0.85, 0.045, s, y + 0.14, V(s, v), wd)
    }
    for (const u of [0.15, 4.45]) {
      F.box(1.5, 0.5, 0.05, u, y + 0.32, V(u, a - 0.01), '#3a2a21')
      F.box(0.95, 0.3, 0.03, u, y + 0.42, V(u, a - 0.04), '#e0762b')
      const r = t.cell('covab', 260, 78, c => {
        c.fillStyle = '#2b1a10'
        c.font = `800 62px ${FONT}`
        c.fillText('LA COVA', 130, 42)
      })
      t.quad(
        r,
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([p, q]) => {
          const [X, Z] = C.at(u - p * 0.42, a - 0.065)
          return [X, y + 0.57 + q * 0.125, Z]
        }),
      )
    }
    // lona ondulada
    g.layer = L.canvas + 1
    const cl = new THREE.Color('#e8dfcb'),
      m = 44
    for (let i = 0; i < m; i++) {
      const p = (q: number) => {
          const u = u0 - 0.1 + (q * (u1 - u0 + 0.2)) / m
          return [u, y + 2.66 + Math.abs(Math.sin((q / m) * Math.PI * 11)) * -0.16]
        },
        [ua, ya] = p(i),
        [ub, yb] = p(i + 1)
      for (const s of [1, -1]) {
        const o = g.n
        for (const [u, h, v] of [
          [ua, ya, a - 0.1],
          [ub, yb, a - 0.1],
          [ub, yb, b + 0.1],
          [ua, ya, b + 0.1],
        ]) {
          const [x, z] = C.at(u, v)
          g.pos.push(x, h, z)
          g.nor.push(0, s, 0)
          g.col.push(cl.r, cl.g, cl.b)
          g.lay.push(g.layer)
          g.skin.push(0)
        }
        s > 0 ? g.idx.push(o, o + 2, o + 1, o, o + 3, o + 2) : g.idx.push(o, o + 1, o + 2, o, o + 2, o + 3)
      }
    }
    g.layer = 0
    const { nx, nz } = P
    for (const [u, d] of [
      [-1, 0],
      [1.25, 0],
      [4.35, 1],
    ]) {
      for (const e of d ? [-0.4, 0.4] : [0]) mesa(F, u + e, y, V(u, vc + 0.02), '#dd6f2a')
      for (const e of d ? [-0.72, 0, 0.72] : [-0.33, 0.33].slice(0, 2))
        for (const s of [-1, 1]) {
          const U = u + (d ? e : e * 1.35),
            W = vc + s * 0.62
          silla(F, U, y, V(U, W), s < 0 ? 0 : Math.PI, 'negra')
          const [x, z] = C.at(U, W)
          seats.push({ place: 'lacova', x, y, z, yaw: Math.atan2(nx, nz) + (s < 0 ? 0 : Math.PI) })
        }
    }
    const [rx, rz] = C.at(uc, a + 0.07)
    map.addSolid({ r: boxRing(rx, rz, (u1 - u0) / 2, 0.06, F.ry + 0.0165), bottom: y - 3, top: y + 1.1 })
    for (const s of [u0 + 0.05, u1 - 0.05]) {
      const [x, z] = C.at(s, vc)
      map.addSolid({ r: boxRing(x, z, 0.05, (b - a) / 2, F.ry), bottom: y - 3, top: y + 1.1 })
    }
  }
  // contenedores: iglú de vidrio, papel, envases y resto
  {
    let u = 12.4
    const v = 9.25,
      B = (w: number, c: string, d: string, kind: number) => {
        const y = suelo(u, v) + 0.07,
          U = u,
          V = v + C.skew(u)
        if (kind === 0) {
          F.add(new THREE.SphereGeometry(0.86, 18, 12, 0, 6.29, 0, 1.75).scale(1, 1.05, 0.92), U, y + 0.68, V, c, SMOOTH)
          F.cyl(0.86, 0.8, 0.62, U, y, V, c, SMOOTH, 18)
          F.add(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 14).rotateX(Math.PI / 2 - 0.35), U, y + 1.22, V - 0.74, '#14181a')
        } else {
          F.box(w, 1.12, 1.05, U, y + 0.16, V, c, SMOOTH)
          F.box(w + 0.06, 0.1, 1.12, U, y + 1.26, V, d, SMOOTH)
          if (kind === 1) {
            F.box(w, 0.28, 1, U, y + 1.34, V, c, SMOOTH)
            F.box(w * 0.72, 0.13, 0.03, U, y + 1.42, V - 0.52, '#14181a')
          } else
            F.add(
              new THREE.CylinderGeometry(0.54, 0.54, w, 14, 1, false, 0, Math.PI)
                .rotateZ(Math.PI / 2)
                .rotateX(-Math.PI / 2)
                .scale(1, 0.5, 1),
              U,
              y + 1.34,
              V,
              d,
              SMOOTH,
            )
          for (let q = -2; q <= 2; q++) F.box(0.05, 0.95, 0.03, U + (q * w) / 5, y + 0.22, V - 0.54, d)
          for (const s of [-1, 1]) for (const e of [-0.4, 0.4]) F.cyl(0.09, 0.09, 0.12, U + s * (w / 2 - 0.15), y, V + e, '#17181a', 0, 8)
          F.box(0.42, 0.3, 0.02, U, y + 0.65, V - 0.56, '#e9e6df')
        }
        u += w + 0.12
      }
    const s0 = u - 0.9
    u = 13.2
    B(1.7, '#4f9a45', '#3d7a36', 0)
    B(1.25, '#24559a', '#1a4076', 1)
    B(1.3, '#e0b32a', '#c79a1d', 2)
    B(1.3, '#e0b32a', '#c79a1d', 2)
    B(1.15, '#565b52', '#3d423b', 2)
    B(1.15, '#6b4a30', '#4d3421', 2)
    const um = (s0 + u) / 2,
      [x, z] = C.at(um, v)
    map.addSolid({ r: boxRing(x, z, (u - s0) / 2 - 0.3, 0.6, F.ry), bottom: P.y - 6, top: suelo(um, v) + 1.7 })
    const q = C.at(um, 7.9)
    bins.push({ x: q[0], z: q[1], nx: -P.nx, nz: -P.nz })
  }
  // marquesina, señal de direcciones, papelera
  {
    const u = -23.6,
      v = 11.05,
      y = suelo(u, v) + 0.13,
      V = v + C.skew(u),
      st = '#8c9094'
    for (const a of [-2, 0, 2])
      for (const e of [-0.6, 0.6]) {
        if (a === 0 && e < 0) continue
        F.cyl(0.065, 0.065, 2.35, u + a, y, V + e, st, METAL, 10)
        F.cyl(0.1, 0.1, 0.06, u + a, y, V + e, '#3a3e41', METAL, 10)
      }
    F.box(4.5, 0.1, 1.6, u, y + 2.35, V, '#a7aaab', L.concrete + 1)
    F.box(4.3, 0.22, 0.04, u, y + 2.12, V - 0.66, '#e7e5df')
    F.box(1.5, 0.22, 0.05, u + 1.35, y + 2.12, V - 0.665, '#d8432f')
    const r = t.cell('parada', 420, 62, c => {
      c.fillStyle = '#fff'
      c.font = `700 40px ${FONT}`
      c.fillText('Transport públic', 210, 34)
    })
    t.quad(
      r,
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([p, q]) => {
        const [X, Z] = C.at(u + 1.35 - p * 0.65, v - 0.7)
        return [X, y + 2.23 + q * 0.095, Z]
      }),
    )
    for (const a of [-1, 1]) F.box(1.9, 1.75, 0.02, u + a, y + 0.3, V + 0.6, '#25302f', GLASS)
    F.box(2.6, 0.06, 0.36, u - 0.5, y + 0.45, V + 0.3, '#c9ccce', METAL)
    for (const a of [-1.6, 0.6]) F.box(0.05, 0.45, 0.3, u + a, y, V + 0.3, st, METAL)
    F.box(0.2, 1.85, 1.2, u + 2.05, y + 0.2, V, '#26292c', METAL)
    const q = t.cell('festa', 230, 340, c => {
      const h = c.createLinearGradient(0, 0, 0, 340)
      h.addColorStop(0, '#f2b632')
      h.addColorStop(1, '#c9452f')
      c.fillStyle = h
      c.fillRect(0, 0, 230, 340)
      c.fillStyle = '#1d2a52'
      c.font = '400 40px "Bowlby One",sans-serif'
      c.fillText('Festa', 115, 60)
      c.fillText('Major', 115, 108)
      c.fillStyle = '#fff'
      c.font = `600 26px ${FONT}`
      c.fillText('Castellbell i el Vilar', 115, 300)
      for (let i = 0; i < 16; i++) {
        c.strokeStyle = ['#fff', '#1d2a52', '#ffe9a8'][i % 3]
        c.lineWidth = 5
        c.beginPath()
        c.moveTo(115 + Math.cos(i * 0.39) * 26, 200 + Math.sin(i * 0.39) * 26)
        c.lineTo(115 + Math.cos(i * 0.39) * 66, 200 + Math.sin(i * 0.39) * 66)
        c.stroke()
      }
    })
    for (const s of [-1, 1])
      t.quad(
        q,
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([p, e]) => {
          const [X, Z] = C.at(u + 2.05 + s * 0.11, v - s * p * 0.5)
          return [X, y + 1.13 + e * 0.8, Z]
        }),
      )
    const [mx, mz] = C.at(u, v + 0.55)
    map.addSolid({ r: boxRing(mx, mz, 2.1, 0.1, F.ry), bottom: P.y - 6, top: y + 2.4 })
    const [px, pz] = C.at(u + 2.05, v)
    map.addSolid({ r: boxRing(px, pz, 0.12, 0.6, F.ry), bottom: P.y - 6, top: y + 2 })
    F.cyl(0.2, 0.17, 0.5, u + 2.9, y + 0.4, V - 0.3, '#3b4a40', METAL, 12)
    F.cyl(0.21, 0.21, 0.12, u + 2.9, y + 0.88, V - 0.3, '#3f8f4a', 0, 12)
    F.box(0.05, 0.9, 0.05, u + 2.68, y, V - 0.3, '#2b2f2c', METAL)
    F.box(0.05, 0.9, 0.05, u + 3.12, y, V - 0.3, '#2b2f2c', METAL)
    const su = u + 4.2,
      sv = v - 0.45
    F.cyl(0.04, 0.04, 3.2, su, y, sv + C.skew(su), '#d5d8d9', METAL, 8)
    ;['Casino Borràs', 'Casal del Pensionista', 'Ajuntament', '↑ Deixalleria'].forEach((s, i) => {
      const h = 3.05 - i * 0.25
      F.box(1.45, 0.22, 0.03, su + 0.2, y + h - 0.11, sv + C.skew(su) - 0.06, '#eceeec')
      const r = t.cell('dir' + i, 420, 62, c => {
        c.fillStyle = '#23272e'
        c.textAlign = 'left'
        c.font = `600 44px ${FONT}`
        c.fillText(s, 14, 34)
      })
      t.quad(
        r,
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([p, q]) => {
          const [X, Z] = C.at(su + 0.2 - p * 0.7, sv - 0.08)
          return [X, y + h + q * 0.1, Z]
        }),
      )
    })
  }
  // señales de paso de peatones
  for (const [u, v] of [
    [25.6, 2.35],
    [21.2, 10.7],
    [-28.4, 2.35],
    [-32.7, 10.7],
  ]) {
    const y = suelo(u, v) + 0.12,
      V = v + C.skew(u)
    F.cyl(0.035, 0.035, 2.8, u, y, V, '#c6cacc', METAL, 7)
    F.box(0.05, 0.6, 0.6, u, y + 2.2, V, '#2462a8')
    for (const s of [-1, 1]) F.add(new THREE.ConeGeometry(0.24, 0.4, 3).rotateX(0), u + s * 0.012, y + 2.48, V, '#f2efe6')
  }
  // quiosco, seto y muro del cruce
  {
    const [x, z] = [-0.4, 29.6],
      y = map.terrain(x, z) + 0.1,
      K = new Fachada(g, t, x, y, z, -P.nx, -P.nz),
      bl = '#1f4f8f'
    K.box(1.25, 0.85, 1.15, 0, 0, 0, '#e2a22c', SMOOTH)
    K.box(1.2, 1.1, 1.1, 0, 0.85, 0, '#1a2326', GLASS)
    for (const a of [-1, 1]) for (const b of [-1, 1]) K.box(0.1, 2, 0.1, a * 0.58, 0, b * 0.53, bl)
    K.box(1.35, 0.22, 1.25, 0, 1.95, 0, bl)
    K.add(
      new THREE.CylinderGeometry(0.66, 0.66, 1.35, 16, 1, false, 0, Math.PI)
        .rotateZ(Math.PI / 2)
        .rotateX(-Math.PI / 2)
        .scale(1, 0.55, 1),
      0,
      2.17,
      0,
      '#e3dcc4',
      SMOOTH,
    )
    K.box(1.3, 0.18, 0.1, 0, 0.86, 0.6, '#c9202b')
    for (let i = 0; i < 9; i++)
      K.box(0.24, 0.16, 0.01, -0.42 + (i % 3) * 0.42, 1.12 + Math.floor(i / 3) * 0.25, 0.565, ['#f2efe6', '#f4d35e', '#a9d6e5'][i % 3])
    map.addSolid({ r: boxRing(x, z, 0.68, 0.62, K.ry), bottom: y - 3, top: y + 2.4 })
  }
  // plátanos de la acera norte
  for (const u of [13.5, 20, 27.5, 34, 41]) {
    const [x, z] = C.at(u, 2)
    map.orto.trees.push(x, z, 21)
    F.box(0.8, 0.03, 0.8, u, suelo(u, 2) + 0.12, 2 + C.skew(u), '#5a4636')
  }
  for (const [px, pz, k] of [
    [700, 470, 34],
    [740, 512, 34],
    [722, 405, 38],
    [830, 480, 30],
    [815, 415, 30],
    [1010, 740, 34],
    [1090, 655, 38],
    [1085, 700, 30],
    [1190, 760, 34],
    [1075, 915, 30],
    [490, 245, 36],
    [395, 290, 32],
    [650, 160, 38],
    [740, 130, 38],
  ])
    map.orto.trees.push((px - 760) / 12 - 406.62, (pz - 606) / 12 - 319.49, k)
  // farola delante del 34, como en la calle
  const lamps: [number, number][] = [
    [-3.5, 2.2],
    [-21, 2.2],
    [-39, 2.2],
    [-56, 2.2],
    [16.5, 2.2],
  ]
  for (const [u, v] of lamps) {
    const y = suelo(u, v) + 0.12,
      V = v + C.skew(u)
    F.cyl(0.055, 0.085, 6.4, u, y, V, '#8e979b', METAL, 9)
    F.box(0.06, 0.06, 1.5, u, y + 6.35, V + 0.6, '#8e979b', METAL, -0.12)
    F.box(0.26, 0.12, 0.62, u, y + 6.45, V + 1.5, '#c9cdcb', METAL)
  }
}
