/** Lo que rodea y cierra el juego: Montserrat, las vallas de obra del límite y los contenedores del Borràs. */
import * as THREE from 'three'
import { WorldMap, boxRing, rnd } from './map'
import { Geo, nivel } from './geo'
import { surfaceMaterial, solid, METAL } from './surface'

interface SerraData {
  s: number
  x: number
  z: number
  nx: number
  nz: number
  h: number[]
  n: number[]
}
/** Roca Foradada (41,6111 N, 1,7855 E; 928 m), en la cresta que se ve desde el Vilar. El hueco real mide 12 × 14,5 m: aquí es cuatro veces mayor para que se distinga a 6,7 km en un móvil. */
export const FORADADA = {
  x: -6262,
  z: 1955,
  /** Centro del hueco. */ hueco: [-6262, 986, 1955] as [number, number, number],
}
function foradada(mat: THREE.Material) {
  // perfil de monolito, con el hueco triangular
  const s = new THREE.Shape(
      [
        [-110, -260],
        [-88, -70],
        [-80, -8],
        [-66, 20],
        [-61, 44],
        [-44, 66],
        [-27, 73],
        [-10, 84],
        [9, 80],
        [24, 66],
        [41, 61],
        [52, 40],
        [61, 14],
        [76, -12],
        [92, -70],
        [150, -260],
      ].map(q => new THREE.Vector2(q[0], q[1])),
    ),
    h = new THREE.Path(
      [
        [-25, -27],
        [-23, -6],
        [-14, 16],
        [-3, 32],
        [6, 27],
        [16, 8],
        [25, -12],
        [27, -29],
        [2, -33],
      ].map(q => new THREE.Vector2(q[0], q[1])),
    )
  s.holes.push(h)
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 26,
    bevelEnabled: true,
    bevelSize: 6,
    bevelThickness: 9,
    bevelSegments: 2,
    curveSegments: 4,
  })
  g.translate(0, 0, -13)
  g.deleteAttribute('uv')
  const m = new THREE.Mesh(g, mat)
  m.position.set(...FORADADA.hueco)
  // de cara al Vilar
  m.rotation.y = Math.atan2(-120 - FORADADA.x, -526 - FORADADA.z)
  m.updateMatrix()
  return m
}
/** Macizo de Montserrat con su relieve real y agujas redondeadas sobre las cumbres. */
export function buildSerra(d: SerraData, haze: THREE.Color, map: WorldMap) {
  const root = new THREE.Group(),
    W = d.nx + 1,
    pos: number[] = [],
    nor: number[] = [],
    idx: number[] = [],
    H = (i: number, j: number) => d.h[Math.min(d.nz, Math.max(0, j)) * W + Math.min(d.nx, Math.max(0, i))]
  const mat = surfaceMaterial({
    params: { vertexColors: false, fog: false },
    uniforms: { uHaze: { value: haze } },
    head: 'uniform vec3 uHaze;',
    body: `vec3 N=normalize(vWn),T=vec3(1.,0.,0.),B=vec3(0.,0.,-1.);float ds=length(cameraPosition-vWp),h=vWp.y;
      vec2 q=vec2(vWp.x+vWp.z,h);float a=texture(uCol,vec3(vWp.xz/190.,8.)).g/.2832,b=texture(uCol,vec3(q.x/70.,h/420.,8.)).g/.2832,st=sin(h*.11+a*2.5)*.5+.5;
      vec3 rock=mix(vec3(.40,.33,.29),vec3(.60,.52,.46),clamp(a*.5+b*.35-.25,0.,1.))*(.80+.28*b)*(.92+.12*st);
      float wood=smoothstep(.62,.80,N.y+(a-1.)*.22-smoothstep(650.,1150.,h)*.10);wood*=1.-.5*smoothstep(700.,900.,h);wood=max(wood,smoothstep(560.,430.,h+(a-1.)*90.));
      diffuseColor.rgb=mix(rock,mix(vec3(.055,.085,.04),vec3(.12,.15,.07),clamp(a*.7-.2,0.,1.)),wood); gRough=.95;
      float z=max(1.-exp(-ds*.000085),smoothstep(470.,250.,h)*.97);diffuseColor.rgb*=1.-z;gEmit=uHaze*z;`,
  })
  for (let j = 0; j <= d.nz; j++)
    for (let i = 0; i <= d.nx; i++) {
      const nx = H(i - 1, j) - H(i + 1, j),
        nz = H(i, j - 1) - H(i, j + 1),
        l = Math.hypot(nx, 2 * d.s, nz)
      pos.push(d.x + i * d.s, H(i, j), d.z + j * d.s)
      nor.push(nx / l, (2 * d.s) / l, nz / l)
    }
  // la cara de la montaña que no se ve desde ningún punto del mapa, ni volando, no se dibuja
  const X = [map.x0, map.x0 + map.nx * map.s],
    Z = [map.z0, map.z0 + map.nz * map.s],
    P = (k: number) => new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]),
    cara = (a: number, b: number, c: number) => {
      const o = P(a),
        n = P(b).sub(o).cross(P(c).sub(o))
      if (X.some(x => Z.some(z => n.x * (x - o.x) + n.y * (900 - o.y) + n.z * (z - o.z) > 0))) idx.push(a, b, c)
    }
  for (let j = 0; j < d.nz; j++)
    for (let i = 0; i < d.nx; i++) {
      const a = j * W + i
      if (Math.max(d.h[a], d.h[a + 1], d.h[a + W], d.h[a + W + 1]) < 230) continue
      cara(a, a + W, a + 1)
      cara(a + 1, a + W, a + W + 1)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setIndex(idx)
  root.add(new THREE.Mesh(g, mat))
  // aguja: columna de conglomerado de punta redonda
  const p = new THREE.LatheGeometry(
      [
        [0.62, -0.9],
        [0.5, 0.25],
        [0.42, 0.6],
        [0.27, 0.87],
        [0, 1],
      ].map(q => new THREE.Vector2(q[0], q[1])),
      7,
    ),
    M: THREE.Matrix4[] = [],
    q = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0)
  for (let k = 0; k < d.n.length; k += 4)
    for (let e = 0; e < 4; e++) {
      const [x, z, y, pr] = d.n.slice(k, k + 4),
        r = rnd(k + e * 7.1),
        a = rnd(k * 1.7 + e) * 6.28,
        o = e ? 28 + r * 60 : 0,
        X = x + Math.cos(a) * o,
        Z = z + Math.sin(a) * o,
        i = (X - d.x) / d.s,
        j = (Z - d.z) / d.s,
        gy = H(Math.round(i), Math.round(j)),
        hi = (55 + Math.min(80, pr * 2.4)) * (e ? 0.4 + r * 0.6 : 1)
      if (gy < 600) continue
      // nada delante ni detrás del hueco, visto desde el Vilar
      const [fx, , fz] = FORADADA.hueco,
        vl = Math.hypot(fx + 120, fz + 526)
      if (Math.abs(((X + 120) * (fz + 526) - (Z + 526) * (fx + 120)) / vl) < 140 && Math.hypot(X - fx, Z - fz) < 1500) continue
      M.push(
        new THREE.Matrix4()
          .compose(
            new THREE.Vector3(X, (e ? gy : Math.max(gy, y - 20)) + hi * 0.15, Z),
            q.setFromAxisAngle(up, a),
            new THREE.Vector3(66 + r * 62, hi * 0.9, 52 + r * 52),
          )
          .clone(),
      )
    }
  const I = new THREE.InstancedMesh(p, mat, M.length)
  M.forEach((m, i) => I.setMatrixAt(i, m))
  root.add(I, foradada(mat))
  root.traverse(o => {
    o.matrixAutoUpdate = false
  })
  return root
}

export const LIMIT = 16
const PANEL = 3.5
/** Cierre del mapa: vallas móviles de obra en todo el perímetro y corte señalizado en cada calle. */
export class Limits {
  group = new THREE.Group()
  lamp = new THREE.MeshBasicMaterial({ color: '#ff9a1f' })
  private at: THREE.Matrix4[] = []
  private pts: number[] = []
  private fence: THREE.InstancedMesh
  private lotes: { m: THREE.InstancedMesh; posiciones: THREE.Matrix4[] }[] = []
  /** Solo se envían a la GPU las instancias cercanas, igual que los paneles de la valla. */
  private lote(g: THREE.BufferGeometry, material: THREE.Material, posiciones: THREE.Matrix4[]) {
    if (!posiciones.length) return
    const m = new THREE.InstancedMesh(g, material, posiciones.length)
    m.frustumCulled = false
    m.count = 0
    this.lotes.push({ m, posiciones })
    this.group.add(m)
  }
  private x = 1e9
  private z = 1e9
  constructor(private map: WorldMap) {
    const lv = (x: number, z: number) => Math.max(map.terrain(x, z), map.water(x, z) ?? -1e9),
      rails: number[][] = []
    for (const r of map.roads)
      if (/rail|train|fgc/.test(r.k))
        for (let i = 0; i < r.p.length; i += 3) if (Math.abs(map.margen(r.p[i], r.p[i + 2])) < 24) rails.push([r.p[i], r.p[i + 2]])
    const T = map.terme,
      boyas: THREE.Matrix4[] = []
    // paneles seguidos por todo el recorrido; en el agua, boyas
    let ax = T[0],
      az = T[1],
      resto = PANEL
    for (let k = 0; k < T.length; k += 2) {
      let X = T[k],
        Z = T[k + 1]
      const bx = T[(k + 2) % T.length],
        bz = T[(k + 3) % T.length]
      for (let l = Math.hypot(bx - X, bz - Z); l >= resto; l = Math.hypot(bx - X, bz - Z)) {
        X += ((bx - X) / l) * resto
        Z += ((bz - Z) / l) * resto
        resto = PANEL
        const mx = (ax + X) / 2,
          mz = (az + Z) / 2,
          w = Math.hypot(X - ax, Z - az),
          dx = (X - ax) / w,
          dz = (Z - az) / w,
          ya = lv(ax, az),
          yb = lv(X, Z)
        ax = X
        az = Z
        if (rails.some(q => Math.hypot(q[0] - mx, q[1] - mz) < 5)) continue
        if (map.water(mx, mz) !== null) {
          boyas.push(new THREE.Matrix4().makeTranslation(mx, map.water(mx, mz)! + 0.06, mz))
          continue
        }
        this.at.push(
          new THREE.Matrix4()
            .makeBasis(
              new THREE.Vector3((dx * w) / PANEL, (yb - ya) / PANEL, (dz * w) / PANEL),
              new THREE.Vector3(0, 1, 0),
              new THREE.Vector3(-dz, 0, dx),
            )
            .setPosition(mx, (ya + yb) / 2, mz),
        )
        this.pts.push(mx, mz)
      }
      resto -= Math.hypot(bx - X, bz - Z)
    }
    if (boyas.length) {
      const g = new Geo()
      g.ball(0.3, 0, 0, 0, '#e8632b')
      g.cyl(0.05, 0.05, 0.16, 0, 0.32, 0, '#f3efe6', 8)
      this.lote(g.build(), solid, boyas)
    }
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 128
    const k = c.getContext('2d')!
    k.strokeStyle = '#b9bec2'
    k.lineWidth = 1.6
    for (let i = 0; i <= 256; i += 10) {
      k.beginPath()
      k.moveTo(i, 0)
      k.lineTo(i, 128)
      k.stroke()
    }
    for (let i = 0; i <= 128; i += 21) {
      k.beginPath()
      k.moveTo(0, i)
      k.lineTo(256, i)
      k.stroke()
    }
    k.lineWidth = 9
    k.strokeRect(2, 2, 252, 124)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    this.fence = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(PANEL, 1.95).translate(0, 1.05, 0),
      new THREE.MeshStandardMaterial({
        map: t,
        alphaTest: 0.3,
        alphaToCoverage: true,
        side: THREE.DoubleSide,
        roughness: 0.45,
        metalness: 0.5,
      }),
      180,
    )
    this.fence.frustumCulled = false
    this.fence.count = 0
    this.group.add(this.fence)
    // cortes de calle
    const luces: THREE.Matrix4[] = [],
      done: number[][] = [],
      sg: THREE.Matrix4[] = []
    const s = document.createElement('canvas')
    s.width = 512
    s.height = 256
    const w = s.getContext('2d')!
    w.fillStyle = '#f6c21c'
    w.fillRect(0, 0, 512, 256)
    w.strokeStyle = '#17181a'
    w.lineWidth = 14
    w.strokeRect(14, 14, 484, 228)
    w.fillStyle = '#17181a'
    w.textAlign = 'center'
    w.font = '700 92px "Barlow Semi Condensed", sans-serif'
    w.fillText('OBRES', 256, 112)
    w.font = '700 58px "Barlow Semi Condensed", sans-serif'
    w.fillText('Carrer tallat', 256, 194)
    const st = new THREE.CanvasTexture(s)
    st.colorSpace = THREE.SRGBColorSpace
    const sm = new THREE.MeshStandardMaterial({ map: st, roughness: 0.5, emissive: '#ffffff', emissiveMap: st, emissiveIntensity: 0.12 })
    for (const r of map.roads) {
      if (/rail|train|fgc|path|steps/.test(r.k)) continue
      for (let i = 0; i + 5 < r.p.length; i += 3) {
        const A = map.inside(r.p[i], r.p[i + 2], LIMIT + 5),
          B = map.inside(r.p[i + 3], r.p[i + 5], LIMIT + 5)
        if (A === B) continue
        const [x, y, z] = A ? [r.p[i], r.p[i + 1], r.p[i + 2]] : [r.p[i + 3], r.p[i + 4], r.p[i + 5]]
        if (done.some(q => Math.hypot(q[0] - x, q[1] - z) < 7)) continue
        done.push([x, z])
        this.cortes.push([x, z])
        const g = new Geo()
        let dx = r.p[i + 3] - r.p[i],
          dz = r.p[i + 5] - r.p[i + 2]
        const l = Math.hypot(dx, dz) || 1
        dx *= (A ? 1 : -1) / l
        dz *= (A ? 1 : -1) / l
        const a = Math.atan2(dx, dz),
          hw = r.w / 2 + 0.6,
          n = Math.max(2, Math.round((hw * 2) / 1.55))
        for (let j = 0; j < n; j++) {
          const u = -hw + ((j + 0.5) * hw * 2) / n,
            X = x + dz * u,
            Z = z - dx * u,
            Y = map.ground(X, Z, y + 1),
            cl = j % 2 ? '#e9e6df' : '#c5301f'
          g.layer = 0
          g.box(1.48, 0.3, 0.5, X, Y + 0.15, Z, cl, a)
          g.box(1.48, 0.55, 0.24, X, Y + 0.55, Z, cl, a)
          if (j % 2) luces.push(new THREE.Matrix4().makeTranslation(X, Y + 0.95, Z))
        }
        map.addSolid({ r: boxRing(x, z, hw, 0.4, a), bottom: y - 4, top: y + 1.6 })
        const X = x - dx * 0.7,
          Z = z - dz * 0.7,
          Y = map.ground(X, Z, y + 1)
        sg.push(new THREE.Matrix4().makeRotationY(a + Math.PI).setPosition(X, Y + 1.45, Z))
        g.layer = METAL
        for (const e of [-0.6, 0.6]) g.box(0.05, 1.9, 0.05, X + dz * e + dx * 0.04, Y + 0.95, Z - dx * e + dz * 0.04, '#6d7278', a)
        g.box(1.72, 0.87, 0.02, X + dx * 0.02, Y + 1.45, Z + dz * 0.02, '#6d7278', a)
        // cada corte es una malla, para dibujar solo los cercanos
        const m = new THREE.Mesh(g.build(), solid)
        m.castShadow = m.receiveShadow = true
        this.obras.push(m)
        this.group.add(m)
      }
    }
    this.lote(new THREE.IcosahedronGeometry(0.09, 0), this.lamp, luces)
    this.lote(new THREE.PlaneGeometry(1.7, 0.85), sm, sg)
  }
  private cortes: number[][] = []
  private obras: THREE.Mesh[] = []
  /** Si un punto está a menos de m de la valla o de un corte de calle. */
  toca(x: number, z: number, m: number) {
    return !this.map.inside(x, z, LIMIT + m) || this.cortes.some(q => Math.hypot(q[0] - x, q[1] - z) < m + 1.2)
  }
  /** Abre un hueco en la valla. */
  rompe(x: number, z: number, r: number) {
    const si = (i: number) => Math.hypot(this.pts[i * 2] - x, this.pts[i * 2 + 1] - z) > r,
      at = this.at.filter((_, i) => si(i))
    this.pts = this.pts.filter((_, i) => si(i >> 1))
    this.at = at
    this.x = 1e9
  }
  update(x: number, z: number, t: number) {
    this.lamp.color.set(Math.sin(t * 6) > 0 ? '#ffb02e' : '#5a3410')
    if (Math.hypot(x - this.x, z - this.z) < 10) return
    this.x = x
    this.z = z
    this.obras.forEach((m, i) => (m.visible = Math.hypot(this.cortes[i][0] - x, this.cortes[i][1] - z) < 300))
    for (const { m, posiciones } of this.lotes) {
      m.count = 0
      for (const p of posiciones) {
        const e = p.elements
        if ((e[12] - x) ** 2 + (e[14] - z) ** 2 < 300 ** 2) m.setMatrixAt(m.count++, p)
      }
      m.visible = m.count > 0
      if (m.visible) m.instanceMatrix.needsUpdate = true
    }
    let n = 0
    const near: number[][] = []
    for (let i = 0; i < this.at.length; i++) {
      const d = Math.hypot(this.pts[i * 2] - x, this.pts[i * 2 + 1] - z)
      if (d < 260) near.push([d, i])
    }
    near.sort((a, b) => a[0] - b[0])
    for (const [, i] of near.slice(0, 180)) this.fence.setMatrixAt(n++, this.at[i])
    this.fence.count = n
    this.fence.visible = n > 0
    this.fence.instanceMatrix.needsUpdate = true
  }
}

/** Islas de contenedores de recogida selectiva. Las dos primeras están donde se ven en las fotos de 2019; las demás son provisionales. Se corrigen en CONTAINERS. */
export const CONTAINERS: [number, number][] = [
  [-150, -28],
  [-10, 34],
  [248, 22],
  [330, 88],
  [60, -92],
]
const BINS: [string, string][] = [
  ['#5c6166', '#3b3f43'],
  ['#6b4526', '#4d3019'],
  ['#e0b21c', '#a98410'],
  ['#2462a8', '#184679'],
  ['#2f7d4b', '#1f5733'],
]
export function buildContainers(
  map: WorldMap,
  taken: { x: number; z: number }[],
  fijos: { x: number; z: number; nx: number; nz: number }[] = [],
) {
  const g = new Geo(),
    sites: { x: number; z: number; nx: number; nz: number }[] = [...fijos]
  for (const [tx, tz] of CONTAINERS) {
    let best: { x: number; z: number; a: number; d: number; fx: number; fz: number } | null = null
    for (const r of map.roads) {
      if (r.b || !['residential', 'tertiary', 'living_street', 'unclassified', 'secondary'].includes(r.k)) continue
      for (let i = 0; i + 5 < r.p.length; i += 3) {
        const x = r.p[i],
          z = r.p[i + 2],
          D = Math.hypot(x - tx, z - tz)
        if (D > 60 || (best && D > best.d)) continue
        const l = Math.hypot(r.p[i + 3] - x, r.p[i + 5] - z) || 1,
          dx = (r.p[i + 3] - x) / l,
          dz = (r.p[i + 5] - z) / l
        for (const s of [1, -1]) {
          const o = r.w / 2 + 0.95,
            cx = x - dz * s * o,
            cz = z + dx * s * o
          let ok = true
          for (let u = -4.2; u <= 4.2; u += 0.7) {
            const X = cx + dx * u,
              Z = cz + dz * u
            if (map.blocked(X, Z, 0.72, map.terrain(X, Z) + 0.5) || map.nearestRoad(X, Z).d < r.w / 2 + 0.4 || map.slope(X, Z) > 0.22) {
              ok = false
              break
            }
          }
          if (!ok || taken.some(q => Math.hypot(q.x - cx, q.z - cz) < 7)) continue
          best = { x: cx, z: cz, a: Math.atan2(-dz, dx), d: D, fx: dz * s, fz: -dx * s }
        }
      }
    }
    if (!best) continue
    const b = best,
      c = Math.cos(b.a),
      s = -Math.sin(b.a)
    sites.push({ x: b.x + b.fx, z: b.z + b.fz, nx: b.fx, nz: b.fz })
    BINS.forEach(([col, dk], i) => {
      const u = (i - 2) * 1.62,
        x = b.x + c * u,
        z = b.z + s * u,
        y = map.terrain(x, z) + 0.05,
        F = (o: number, h: number, w: number, hh: number, dp: number, k: string) =>
          g.box(w, hh, dp, x + b.fx * o, y + h, z + b.fz * o, k, b.a)
      g.layer = 0
      F(0, 0.72, 1.46, 1.16, 1.02, col)
      F(0, 1.36, 1.5, 0.14, 1.08, dk)
      F(-0.12, 1.48, 1.44, 0.14, 0.8, dk)
      F(0.54, 1.12, 1.1, 0.2, 0.05, '#17181a')
      F(0.53, 0.72, 0.5, 0.36, 0.04, '#e9e6df')
      for (const e of [-0.55, 0.55]) g.cyl(0.09, 0.09, 0.1, x + c * e, y + 0.08, z + s * e, '#17181a', 8)
    })
    map.addSolid({ r: boxRing(b.x, b.z, 4.1, 0.55, b.a), bottom: -1e4, top: map.terrain(b.x, b.z) + 1.5 })
  }
  const m = new THREE.Mesh(g.build(), solid)
  m.name = 'contenedores'
  m.castShadow = m.receiveShadow = true
  return { mesh: m, sites }
}
