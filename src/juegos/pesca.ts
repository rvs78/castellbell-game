/** Pesca en un tramo de río propio: cebo, lance con fuerza, picada y pelea con la caña. */
import * as THREE from 'three'
import type { Game } from '../game'
import { flora } from '../world/arboles'
import { flat, Geo } from '../world/geo'
import { rnd } from '../world/map'
import { L, solid } from '../world/surface'
import { waterUniforms } from '../world/town'
import { materialRio } from '../world/rio'
import { el, eur } from '../ui/ui'
import { buscado, Escenario, propia } from './escenario'
import { vaiven } from './marco'
import {
  CEBOS,
  contra,
  ESPECIES,
  guarda,
  nueva,
  PARA_CANA,
  pelea,
  sorteaEn,
  talla,
  TOPE,
  valor,
  ZONAS,
  type Captura,
  type Pesca,
} from '../systems/pescar'

const V = THREE.Vector3,
  /** Orilla de quien pesca y la de enfrente. */ CERCA = -1.2,
  LEJOS = -33
/** Altura del terreno; el agua está a cero. */
function suelo(x: number, z: number) {
  const o = Math.sin(x * 0.31) * 0.5 + Math.sin(x * 0.13 + 2) * 0.7
  if (z > CERCA + o * 0.4) return Math.min(0.5, 0.05 + (z - CERCA - o * 0.4) * 0.28) + Math.max(0, z - 5) * 0.12
  const f = LEJOS + o * 1.6 - z
  if (f < 0) return -Math.min(1.6, Math.min(-f, CERCA + o * 0.4 - z) * 0.35)
  return (
    Math.min(1.4, f * 0.35) + Math.max(0, f - 6) * (0.2 + 0.1 * Math.sin(x * 0.045)) + Math.sin(x * 0.2 + z * 0.17) * Math.min(1, f * 0.06)
  )
}
/** El mismo perfil para el agua: hondura, corriente en el centro y algo de espuma en torno a las rocas. */
const CAUCE = `vec4 cauce(vec2 P){float o=sin(P.x*.31)*.5+sin(P.x*.13+2.)*.7,h=min(1.6,min(P.y+${-LEJOS}.-o*1.6,${CERCA.toFixed(1)}+o*.4-P.y)*.35),v=mix(.7,.12,max(1.-smoothstep(.6,1.4,length((P-vec2(8.5,-9.))/vec2(6.,5.))),1.-smoothstep(0.,.9,h)));
  return vec4(.502+v*.2,.502,.34*(1.-smoothstep(.5,1.2,length((P-vec2(-8.,-11.))/vec2(5.5,5.)))),max(h,0.)/2.4);}`
/** Rocas a la izquierda, remanso con carrizo a la derecha y corriente en medio. */
export const zonaEn = (x: number, z: number) =>
  Math.hypot((x + 8) / 5.5, (z + 11) / 5) < 1 ? 2 : Math.hypot((x - 8.5) / 6, (z + 9) / 5) < 1 ? 1 : 0
function rio(E: Escenario) {
  const g = new Geo()
  g.layer = L.grass + 1
  const t = new THREE.PlaneGeometry(190, 122, 76, 100).rotateX(-Math.PI / 2).translate(0, 0, -49),
    a = t.getAttribute('position')
  for (let i = 0; i < a.count; i++) a.setY(i, suelo(a.getX(i), a.getZ(i)))
  t.computeVertexNormals()
  g.add(t, '#ffffff')
  // hierba con manchas; tierra clara junto al agua y lecho oscuro
  const k = new THREE.Color(),
    otro = new THREE.Color()
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      y = a.getY(i),
      z = a.getZ(i),
      m = 0.5 + 0.25 * Math.sin(x * 0.23 + z * 0.11) + 0.25 * Math.sin(x * 0.07 - z * 0.19 + 1)
    k.set(z > CERCA - 3 ? '#a9ab7c' : '#6f8a48').lerp(otro.set(z > CERCA - 3 ? '#8d9a5f' : '#8f9a58'), m)
    if (y < 0.3) k.lerp(otro.set(y < 0 ? '#5d5a42' : '#a8987a'), Math.min(1, 1 - y / 0.3) * 0.75)
    g.col[i * 3] = k.r
    g.col[i * 3 + 1] = k.g
    g.col[i * 3 + 2] = k.b
  }
  // cantos y losas de la orilla
  for (let i = 0; i < 90; i++) {
    const enf = i % 3 === 2,
      x = enf ? (rnd(i) - 0.5) * 70 : (rnd(i) - 0.5) * 26,
      z = enf ? LEJOS + (rnd(i + 40) - 0.5) * 3 : CERCA + (rnd(i + 40) - 0.35) * 2,
      r = 0.12 + rnd(i + 9) ** 3 * (enf ? 1.1 : 0.55)
    if (!enf && Math.abs(x) < 1.1 && z > -1.6) continue
    g.layer = L.rock + 1
    g.ball(r, x, suelo(x, z) + r * 0.15, z, ['#b8ad9a', '#a39a8c', '#c7b9a0'][i % 3], 1.3, 0.7, 1, 0, 1)
  }
  g.ball(1.5, 0, -0.5, 0.2, '#b8ad9a', 1.25, 0.6, 0.95, 0, 2)
  // roquedo dentro del agua
  for (let i = 0; i < 15; i++) {
    const x = -8 + (rnd(i + 70) - 0.5) * 9,
      z = -11 + (rnd(i + 90) - 0.5) * 8,
      r = 0.35 + rnd(i + 60) * 0.75
    g.ball(r, x, -r * 0.2, z, ['#8f8778', '#a0967f', '#7d776b'][i % 3], 1.25, 0.8, 1, 0, 1)
  }
  // colonia textil al otro lado: nave de ladrillo con chimenea
  const y = suelo(-22, -52)
  g.layer = L.brick + 1
  g.box(30, 11, 9, -22, y + 4, -54, '#d8a582')
  g.cyl(0.9, 1.4, 21, -2.5, y + 9.5, -56, '#c98f6c', 14)
  g.layer = L.roof + 1
  g.box(30.6, 0.25, 5.2, -22, y + 10.4, -51.7, '#b96f4c', 0, 0, 0.36)
  g.layer = L.concrete + 1
  for (let f = 0; f < 3; f++)
    for (let i = 0; i < 11; i++) {
      g.layer = 0
      g.box(1.25, 1.9, 0.08, -35.6 + i * 2.72, y + 1.6 + f * 3.1, -49.46, '#2c3a40')
      g.layer = L.concrete + 1
      g.box(1.6, 0.16, 0.2, -35.6 + i * 2.72, y + 0.6 + f * 3.1, -49.42, '#cbbfa8')
    }
  // puente de arcos río abajo
  g.layer = L.stone + 1
  for (let i = 0; i < 5; i++) g.box(3.2, 7.6, 2.4, 47, 0.2, -2 - i * 8.6, '#d2c2a2')
  const arco = new THREE.Shape()
  arco.moveTo(-22, 0)
  arco.lineTo(22, 0)
  arco.lineTo(22, 5)
  arco.lineTo(-22, 5)
  for (let i = 0; i < 4; i++) {
    const h = new THREE.Path(),
      x = -13 + i * 8.6
    h.absarc(x, 0.6, 3, 0, Math.PI, false)
    h.lineTo(x - 3, 0.1)
    h.lineTo(x + 3, 0.1)
    arco.holes.push(h)
  }
  g.add(
    new THREE.ExtrudeGeometry(arco, { depth: 3, bevelEnabled: false, curveSegments: 10 }).rotateY(-Math.PI / 2).translate(48.5, 3.4, -19.4),
    '#d2c2a2',
  )
  E.grupo.add(propia(g.build(), solid))
  // agua
  const w = new THREE.PlaneGeometry(190, 40, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, -17)
  const agua = propia(w, materialRio('cauce(vWp.xz)', {}, CAUCE), false)
  agua.renderOrder = 2
  E.grupo.add(agua)
  // arboleda y monte
  const T: THREE.Matrix4[] = [],
    q = new THREE.Quaternion(),
    eje = new V(0, 1, 0),
    pon = (x: number, z: number, s: number, alto: number, i: number) =>
      T.push(new THREE.Matrix4().compose(new V(x, suelo(x, z) - 0.15, z), q.setFromAxisAngle(eje, i * 1.7), new V(s, s * alto, s)))
  for (let i = 0; i < 26; i++) {
    const x = (rnd(i + 11) - 0.5) * 100
    if (x < -3 && x > -41 && i % 3) continue
    pon(x, LEJOS - 3 - rnd(i + 31) * 9, 0.9 + rnd(i) * 0.7, 1.25, i)
  }
  for (let i = 0; i < 70; i++) pon((rnd(i + 200) - 0.5) * 170, -62 - rnd(i + 300) * 44, 0.9 + rnd(i) * 0.6, 1, i)
  for (const [x, z, s] of [
    [-6.6, 3.4, 1.1],
    [6.4, 4.2, 1.2],
    [-13, 2, 1.3],
    [14, 2.6, 1.1],
  ])
    pon(x, z, s, 1.15, x)
  const cercanos = T.splice(T.length - 4)
  for (const [M, geo, som] of [
    [T, flora.far, false],
    [cercanos, flora.near, true],
  ] as const) {
    const m = new THREE.InstancedMesh(geo, flora.mat, M.length)
    M.forEach((k, i) => m.setMatrixAt(i, k))
    m.castShadow = som
    m.receiveShadow = true
    m.computeBoundingSphere()
    E.grupo.add(m)
  }
  // carrizo del remanso y matas de la orilla
  const c = new Geo()
  for (let i = 0; i < 230; i++) {
    const rem = i < 150,
      x = rem ? 8.5 + (rnd(i) - 0.5) * 10 : (rnd(i) - 0.5) * 24,
      z = rem ? -6 - rnd(i + 5) * 7 : CERCA + 0.3 + rnd(i + 5) * 1.6
    if (rem ? Math.hypot((x - 8.5) / 5, (z + 9) / 4) < 0.62 : Math.abs(x) < 1.7) continue
    const h = (rem ? 1.1 : 0.45) + rnd(i + 2) * (rem ? 0.8 : 0.4),
      y0 = rem ? -0.1 : suelo(x, z),
      b = (rnd(i + 3) - 0.5) * 0.3
    c.cyl(0.008, 0.018, h, x, y0 + h / 2, z, ['#8f9a4a', '#a9a45a', '#74853f'][i % 3], 3, 0, b, b * 0.7)
    for (const k of [0.45, 0.7])
      c.add(
        new THREE.ConeGeometry(0.034, h * 0.7, 3).translate(0, h * 0.27, 0).rotateX(0.5 + rnd(i + k) * 0.4),
        ['#97a24f', '#7f8f42'][i % 2],
        new THREE.Matrix4().makeRotationY(i * 2.4 + k * 9).setPosition(x, y0 + h * k, z),
      )
    if (rem && i % 3 === 0) c.cyl(0.02, 0.02, 0.16, x - b * h * 0.35, y0 + h, z + b * h * 0.5, '#6b4a2b', 5, 0, b, b * 0.7)
  }
  const mata = propia(c.build(), flat)
  mata.castShadow = false
  E.grupo.add(mata)
}
/** Pez con lomo, vientre claro, aletas y cola; mira hacia +z. */
function pez(e: number) {
  const q = ESPECIES[e],
    l = q.largo,
    an = e === 3,
    alto = an ? 0.045 : l * (e === 2 ? 0.34 : 0.25),
    s = new THREE.SphereGeometry(0.5, 22, 14),
    p = s.getAttribute('position'),
    g = new Geo(),
    lomo = new THREE.Color(q.color),
    tripa = new THREE.Color(e === 0 ? '#dfe3dc' : e === 3 ? '#b8ac7a' : '#d9c48c'),
    k = new THREE.Color()
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i) * 2,
      f = z < 0 ? 1 - 0.55 * z * z : 1 - 0.12 * z
    p.setXYZ(i, p.getX(i) * alto * 0.62 * f + (an ? Math.sin(z * 4) * 0.05 : 0), p.getY(i) * alto * f, p.getZ(i) * l)
  }
  s.computeVertexNormals()
  g.add(s, '#ffffff')
  for (let i = 0; i < p.count; i++) {
    const h = THREE.MathUtils.smoothstep(p.getY(i) / alto, -0.28, 0.16)
    k.copy(tripa)
      .lerp(lomo, h)
      .multiplyScalar(0.9 + 0.2 * rnd(i * 1.7))
    g.col[i * 3] = k.r
    g.col[i * 3 + 1] = k.g
    g.col[i * 3 + 2] = k.b
  }
  const aleta = (P: [number, number][], m: THREE.Matrix4) => {
    const f = new THREE.ShapeGeometry(new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x * l, y * l))))
    g.add(f, lomo.clone().multiplyScalar(0.8), m)
  }
  const lado = new THREE.Matrix4().makeRotationY(-Math.PI / 2)
  if (!an) {
    // en este plano x es el largo (hacia la cabeza) e y, el alto
    aleta(
      [
        [-0.44, 0],
        [-0.62, 0.15],
        [-0.56, 0],
        [-0.62, -0.15],
      ],
      lado,
    )
    aleta(
      [
        [-0.14, 0.09],
        [-0.1, 0.2],
        [0.1, 0.12],
        [0.13, 0.08],
      ],
      lado,
    )
    aleta(
      [
        [-0.24, -0.08],
        [-0.26, -0.15],
        [-0.14, -0.09],
      ],
      lado,
    )
    for (const r of [-1, 1])
      aleta(
        [
          [0.2, -0.04],
          [0.06, -0.12],
          [0.12, -0.03],
        ],
        new THREE.Matrix4().makeRotationY(-Math.PI / 2 + r * 0.5).setPosition(r * alto * 0.2, 0, 0),
      )
  }
  for (const r of [-1, 1]) {
    g.ball(0.012 + l * 0.012, r * alto * 0.2, alto * 0.12, l * 0.38, '#d9c25a')
    g.ball(0.008 + l * 0.008, r * (alto * 0.2 + 0.006 + l * 0.005), alto * 0.12, l * 0.385, '#101010')
  }
  return g.build()
}
const AYUDA = `Elige cebo y arrastra para apuntar. Toca «Lanzar» y tócalo otra vez cuando la barra llegue a la fuerza que quieras, o mantenlo y suelta. Cae cerca de las sombras, no encima: los peces se asustan.\nCuando el flotador se hunda del todo, clava. En la pelea, mantén «Recoger» sin que la barra llegue al rojo e inclina la caña al lado contrario del pez.\nLas anguilas viven entre las rocas y les gusta la lombriz; las carpas, en el remanso, con pan o maíz; los barbos, en la corriente.`
export async function pescar(g: Game) {
  if (buscado(g)) return
  const P = (g.state.d.pesca ??= nueva())
  if (P.total >= TOPE) {
    g.ui.toast(`Ya has pescado ${TOPE} peces: es el cupo. Deja alguno para los demás`, '', 3600)
    if (P.cesta.length) await vende(g)
    return
  }
  const i = await g.ui.card(
    'Pescar en el Llobregat',
    AYUDA,
    [
      {
        t: 'Empezar a pescar',
        sub: `${P.total} de ${TOPE} peces. ${P.buena ? 'Con caña de carbono' : `Con ${PARA_CANA} consigues una caña mejor`}`,
        main: true,
      },
    ],
    { close: 'Otro día' },
  )
  if (i < 0) return
  let E!: Escenario
  await g.ui.fade(() => {
    E = new Escenario(g, { ayuda: AYUDA, nombre: 'Pesca', musica: 'llobregat', hora: 9.4 })
    rio(E)
  })
  try {
    await jornada(E, P)
  } finally {
    await g.ui.fade(() => E.cierra())
  }
  if (P.cesta.length) await vende(g)
}
async function jornada(E: Escenario, P: Pesca) {
  const { g, M } = E
  // caña que se dobla: un cilindro cuyos anillos se desplazan
  const N = 14,
    LARGO = 3.2,
    vara = new THREE.CylinderGeometry(0.005, 0.016, LARGO, 7, N).translate(0, LARGO / 2, 0),
    base = Float32Array.from(vara.getAttribute('position').array),
    mCana = new THREE.MeshStandardMaterial({ color: P.buena ? '#26323f' : '#8a5c34', roughness: 0.4 }),
    cana = new THREE.Group(),
    gM = new Geo()
  gM.cyl(0.021, 0.024, 0.42, 0, 0.05, 0, P.buena ? '#c9cdd1' : '#3b2a1c', 10)
  gM.cyl(0.045, 0.045, 0.05, 0.05, 0.2, 0, '#555b60', 14, 0, 0, Math.PI / 2)
  gM.box(0.012, 0.09, 0.012, 0.1, 0.23, 0, '#c9cdd1')
  const mVara = propia(vara, mCana)
  mVara.frustumCulled = false
  cana.add(mVara, propia(gM.build(), flat))
  cana.position.set(0, 0.95, 0.3)
  g.me.root.add(cana)
  // flotador, sedal, cesta y ondas
  const gF = new Geo()
  gF.ball(0.06, 0, 0.02, 0, '#e2382c', 1, 1.15, 1, 0, 2)
  gF.ball(0.058, 0, -0.02, 0, '#f3f0e6', 1.01, 1, 1.01, 0, 2)
  gF.cyl(0.007, 0.007, 0.2, 0, 0.14, 0, '#f4b730', 6)
  const flot = propia(gF.build(), flat),
    hiloG = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(48), 3)),
    hilo = new THREE.Line(hiloG, new THREE.LineBasicMaterial({ color: '#f4f7f8', transparent: true, opacity: 0.7 })),
    gB = new Geo()
  for (let i = 0; i < 6; i++) gB.cyl(0.21 + i * 0.008, 0.2 + i * 0.008, 0.05, 0, 0.03 + i * 0.05, 0, i % 2 ? '#b98a4e' : '#a4763d', 16)
  gB.cyl(0.19, 0.19, 0.01, 0, 0.3, 0, '#3a2a18', 16)
  const cesta = propia(gB.build(), flat)
  cesta.position.set(-1.35, suelo(-1.35, 0.9) - 0.02, 0.9)
  hilo.frustumCulled = false
  E.grupo.add(flot, hilo, cesta)
  const formas = ESPECIES.map((_, e) => pez(e)),
    escamas = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.25, side: THREE.DoubleSide }),
    sombra = new THREE.MeshBasicMaterial({ color: '#0d140c', transparent: true, opacity: 0.6, depthWrite: false }),
    llena = (k: Captura, i: number) => {
      const m = new THREE.Mesh(formas[k.e], escamas),
        a = i * 2.4
      m.position.set(Math.cos(a) * 0.07, 0.3 + (i % 10) * 0.018, Math.sin(a) * 0.07)
      m.rotation.set(0.3, a, Math.PI / 2)
      m.scale.setScalar(0.7)
      cesta.add(m)
    }
  P.cesta.slice(-10).forEach(llena)
  // bancos de sombras: delatan dónde hay peces
  const C: [number, number, number][] = [
      [-7.5, -10.5, 3],
      [7.6, -8.6, 2],
      [1, -15, 1],
      [-1.5, -20, 1],
      [2.6, -9.6, 0],
    ],
    peces = Array.from({ length: 15 }, (_, i) => {
      const [cx, cz, e] = C[i % C.length],
        m = new THREE.Mesh(formas[e], sombra)
      m.scale.set(3.2, 0.03, 2.4)
      m.renderOrder = 3
      E.grupo.add(m)
      return { m, cx, cz, x: cx + rnd(i) * 2 - 1, z: cz + rnd(i + 4) * 2 - 1, a: i * 2, v: 0.25 + rnd(i + 8) * 0.3, susto: 0 }
    }),
    ondas = Array.from({ length: 4 }, () => {
      const m = propia(
        new THREE.RingGeometry(0.88, 1, 36).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: '#eef6f7', transparent: true, opacity: 0, depthWrite: false }),
        false,
      )
      m.renderOrder = 4
      m.position.y = 0.02
      E.grupo.add(m)
      return { m, t: 9 }
    }),
    GOTAS = 26,
    gotaG = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(GOTAS * 3).fill(-9), 3)),
    gotas = new THREE.Points(gotaG, new THREE.PointsMaterial({ color: '#eaf5f8', size: 0.055, transparent: true, opacity: 0.9 })),
    vg = Array.from({ length: GOTAS }, () => [0, 0, 0])
  gotas.frustumCulled = false
  E.grupo.add(gotas)
  let turno = 0
  const onda = (x: number, z: number) => {
      const o = ondas[turno++ % ondas.length]
      o.t = 0
      o.m.position.set(x, 0.02, z)
    },
    salpica = (x: number, z: number, v: number) => {
      onda(x, z)
      g.audio.play('splash', v)
      const p = gotaG.getAttribute('position')
      for (let i = 0; i < GOTAS; i++) {
        p.setXYZ(i, x, 0.05, z)
        const a = Math.random() * 6.28,
          r = Math.random() * 1.3 * (0.5 + v)
        vg[i] = [Math.sin(a) * r, (1.4 + Math.random() * 2.2) * (0.5 + v), Math.cos(a) * r]
      }
    }
  const diana = propia(
    new THREE.RingGeometry(0.42, 0.5, 32).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#f4b730', transparent: true, opacity: 0.95, depthWrite: false }),
    false,
  )
  diana.renderOrder = 5
  diana.visible = false
  E.grupo.add(diana)
  // mandos
  const lanzar = E.boton('Lanzar', 'a'),
    cebo = E.opciones(
      'Cebo',
      CEBOS.map(c => c.t),
      0,
    ),
    fuerza = E.medidor(),
    medida = el('div', 'tension'),
    aguja = el('i')
  medida.setAttribute('role', 'meter')
  medida.setAttribute('aria-label', 'Tensión del sedal')
  medida.append(aguja)
  medida.hidden = true
  E.caja.append(medida)
  let dir = 0,
    inclina = 0,
    peleando = false
  E.arrastra(dx => {
    if (peleando) inclina = Math.max(-1, Math.min(1, inclina + dx * 0.012))
    else dir = Math.max(-0.75, Math.min(0.75, dir + dx * 0.0022))
  })
  const cuenta = () => (E.tanteo.innerHTML = `<span>Cesta <b>${P.cesta.length}</b></span><strong>${P.total} de ${TOPE}</strong>`)
  cuenta()
  // estado de la escena
  const S = { fx: 0.3, fz: -1.6, fy: 0, hundido: 0, dobla: 0, arma: 0, vuelo: 1, preso: false, foto: null as THREE.Mesh | null, sube: 0 },
    punta = new V(),
    ojo = new V(),
    mira = new V()
  g.me.root.position.set(0, 0.36, 0.55)
  E.cam.position.set(1.1, 2.4, 4.2)
  E.cam.fov = E.alto ? 58 : 42
  E.foco.set(0, 0.4, -9)
  /** Un fotograma de río; -1 si se quiere salir. */
  const cuadro = async () => {
    const dt = await E.paso()
    if (dt < 0) return -1
    const T = E.t
    waterUniforms.uT.value = T
    for (const q of peces) {
      q.susto = Math.max(0, q.susto - dt)
      q.a += Math.sin(T * 0.6 + q.cx * 3 + q.v * 40) * dt
      const lejos = Math.hypot(q.cx - q.x, q.cz - q.z)
      if (lejos > 1.9 && !q.susto) {
        const o = Math.atan2(q.cx - q.x, q.cz - q.z) - q.a
        q.a += Math.atan2(Math.sin(o), Math.cos(o)) * Math.min(1, dt * 2)
      }
      const v = q.susto ? 2.4 : q.v
      q.x += Math.sin(q.a) * v * dt
      q.z = Math.min(-3.2, q.z + Math.cos(q.a) * v * dt)
      q.m.position.set(q.x, 0.015, q.z)
      q.m.rotation.y = q.a + Math.sin(T * (q.susto ? 16 : 6) + q.v * 30) * 0.12
    }
    for (const o of ondas) {
      o.t += dt
      o.m.scale.setScalar(0.12 + o.t * 0.85)
      ;(o.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.6 - o.t * 0.42)
    }
    const p = gotaG.getAttribute('position')
    for (let i = 0; i < GOTAS; i++) {
      if (p.getY(i) < -1) continue
      vg[i][1] -= 9.8 * dt
      p.setXYZ(i, p.getX(i) + vg[i][0] * dt, p.getY(i) < 0 ? -9 : p.getY(i) + vg[i][1] * dt, p.getZ(i) + vg[i][2] * dt)
    }
    p.needsUpdate = true
    // figura y caña
    const haciaPez = Math.atan2(S.fx, -S.fz)
    g.me.root.rotation.y = Math.PI - (S.preso ? haciaPez * 0.7 : dir)
    g.me.pose = S.foto ? 'idle' : 'fish'
    g.me.update(dt, 0)
    cana.visible = !S.foto
    cana.rotation.set(0.95 - S.arma * 1.35 - S.dobla * 0.35, 0, S.preso ? inclina * 0.75 : 0)
    const q = vara.getAttribute('position')
    for (let i = 0; i < q.count; i++) {
      const h = base[i * 3 + 1] / LARGO,
        k = h * h * S.dobla
      q.setXYZ(i, base[i * 3] - inclina * k * 0.5 * Number(S.preso), base[i * 3 + 1] - k * 0.5, base[i * 3 + 2] + k * 1.15)
    }
    q.needsUpdate = true
    cana.updateWorldMatrix(true, false)
    punta.set(-inclina * S.dobla * 0.5 * Number(S.preso), LARGO - S.dobla * 0.5, S.dobla * 1.15)
    cana.localToWorld(punta)
    // flotador: cuelga, vuela, flota o se hunde
    if (S.vuelo >= 1) S.fy += (-S.hundido + Math.sin(T * 2.3) * 0.015 - S.fy) * Math.min(1, dt * 14)
    const u = Math.min(1, S.vuelo),
      enMano = S.arma > 0 || S.vuelo < 0
    flot.visible = !S.foto
    if (enMano) flot.position.set(punta.x, punta.y - 0.7, punta.z)
    else if (u < 1)
      flot.position.set(
        punta.x + (S.fx - punta.x) * u,
        punta.y * (1 - u) + Math.sin(u * Math.PI) * (1 + Math.abs(S.fz) * 0.12),
        punta.z + (S.fz - punta.z) * u,
      )
    else flot.position.set(S.fx, S.fy, S.fz)
    flot.rotation.z = S.preso ? Math.sin(T * 9) * 0.5 : Math.sin(T * 1.7) * 0.12
    const h = hiloG.getAttribute('position'),
      comba = S.preso ? 0.04 : u < 1 ? 0.2 : 0.55
    for (let i = 0; i < 16; i++) {
      const k = i / 15
      h.setXYZ(
        i,
        punta.x + (flot.position.x - punta.x) * k,
        Math.max(0.01, punta.y + (flot.position.y + 0.12 - punta.y) * k - Math.sin(k * Math.PI) * comba * (enMano ? 0 : 1)),
        punta.z + (flot.position.z - punta.z) * k,
      )
    }
    h.needsUpdate = true
    hilo.visible = !S.foto
    // cámara
    const A = E.alto
    if (S.foto) {
      S.sube = Math.min(1, S.sube + dt * 2)
      S.foto.position.set(0, 1.25 - (1 - S.sube) * 0.6, -0.15)
      S.foto.rotation.set(0, -Math.PI / 2 + Math.sin(T * 1.6) * 0.25, Math.sin(T * 13) * 0.06 * Math.max(0, 1 - (S.sube - 0.5)))
      ojo.set(0.35, 1.5, A ? -2.5 : -1.9)
      mira.set(0, 1.28, 0.2)
    } else {
      const s = S.preso ? haciaPez * 0.7 : dir
      ojo.set((A ? 0.75 : 1.15) * Math.cos(s) - Math.sin(s) * (A ? 4.4 : 3.6), A ? 3.7 : 3.1, 0.6 + (A ? 4.4 : 3.6) * Math.cos(s))
      mira.set(Math.sin(s) * 10 + (S.vuelo >= 1 ? S.fx * 0.25 : 0), 0, -Math.cos(s) * (A ? 8 : 9))
    }
    E.lleva(ojo, mira, 1 - Math.exp(-dt * 5))
    E.cam.fov += ((A ? 58 : 42) - E.cam.fov) * Math.min(1, dt * 4)
    return dt
  }
  const pausa = async (s: number) => {
    for (let t = 0; t < s;) {
      const dt = await cuadro()
      if (dt < 0) return false
      t += dt
    }
    M.lee()
    return true
  }
  const fallo = async (t: string) => {
    E.di(t)
    lanzar.hidden = true
    g.audio.play('fail')
    return pausa(1.3)
  }
  g.expuesto.pesca = {
    S,
    peces,
    get fase() {
      return fase
    },
    get lucha() {
      return lucha
    },
  }
  let fase = 'lance',
    lucha = { tension: 35, metros: 9, floja: 0, lado: 0 }
  try {
    while (P.total < TOPE) {
      // lance
      fase = 'lance'
      peleando = S.preso = false
      medida.hidden = true
      inclina = S.hundido = S.dobla = 0
      S.vuelo = -1
      lanzar.textContent = 'Lanzar'
      lanzar.hidden = cebo.el.hidden = fuerza.el.hidden = false
      E.di('Apunta cerca de las sombras y toca «Lanzar»')
      M.lee()
      let carga = -1,
        fijo = false,
        f = 0,
        subia = 0
      for (;;) {
        const dt = await cuadro()
        if (dt < 0) return
        const k = M.lee()
        dir = Math.max(-0.75, Math.min(0.75, dir + k.x * dt * 0.6))
        if (k.y !== subia) {
          subia = k.y
          if (k.y) cebo.pon(cebo.i - Math.sign(k.y))
        }
        if (carga < 0 && k.pulsa) carga = 0
        else if (carga >= 0) {
          // con un toque corto la barra sigue sola y otro toque lanza; manteniendo, lanza al soltar
          if (fijo ? k.pulsa : !k.a) {
            if (fijo || carga > 0.28) break
            fijo = true
            lanzar.textContent = '¡Ahora!'
          }
          f = vaiven((carga += dt))
        }
        S.arma = carga < 0 ? 0 : 0.35 + f * 0.65
        fuerza.pon(f)
        const r = 4 + f * 19
        diana.visible = carga >= 0
        diana.position.set(Math.sin(dir) * r, 0.03, -Math.cos(dir) * r)
        ;(diana.material as THREE.MeshBasicMaterial).color.set(
          ['#f4f7f8', '#7fd08e', '#f4b730'][zonaEn(diana.position.x, diana.position.z)],
        )
        if (carga >= 0)
          E.di(`Caería en ${['la corriente', 'el remanso', 'las rocas'][zonaEn(diana.position.x, diana.position.z)]}, a ${Math.round(r)} m`)
      }
      fuerza.marca(f)
      fuerza.pon(0)
      diana.visible = false
      cebo.el.hidden = fuerza.el.hidden = true
      lanzar.hidden = true
      E.di('')
      fase = 'vuelo'
      const r = 4 + f * 19,
        desvio = (Math.random() - 0.5) * (P.buena ? 0.05 : 0.1)
      S.fx = Math.sin(dir + desvio) * r
      S.fz = Math.max(LEJOS + 3, -Math.cos(dir + desvio) * r)
      S.arma = 0
      S.vuelo = 0
      g.audio.play('reel')
      while (S.vuelo < 1) {
        const dt = await cuadro()
        if (dt < 0) return
        S.vuelo += dt / (0.55 + r * 0.03)
      }
      S.fy = -0.15
      salpica(S.fx, S.fz, 0.45)
      const zona = zonaEn(S.fx, S.fz),
        cerca = Math.min(...peces.map(q => Math.hypot(q.x - S.fx, q.z - S.fz)))
      if (cerca < 0.55) {
        for (const q of peces)
          if (Math.hypot(q.x - S.fx, q.z - S.fz) < 2.5) {
            q.a = Math.atan2(q.x - S.fx, q.z - S.fz)
            q.susto = 1.4
          }
        E.di('Has caído encima: se han asustado. Volverán')
      } else
        E.di(cerca < 3 ? 'Buen sitio. Clava cuando el flotador se hunda del todo' : 'Aquí hay poco movimiento. Puedes esperar o recoger')
      // espera: la corriente se lleva el flotador
      fase = 'espera'
      lanzar.textContent = 'Clavar'
      lanzar.hidden = false
      let espera = (cerca < 0.55 ? 6 : cerca < 3 ? 2 : 6) + Math.random() * 4.5,
        toque = 0,
        pronto = false
      M.lee()
      while (espera > 0) {
        const dt = await cuadro()
        if (dt < 0) return
        espera -= dt
        toque -= dt
        S.fx += dt * [0.22, 0.03, 0.06][zona]
        if (toque < 0 && espera < 2.4 && Math.random() < dt * 2) {
          toque = 0.22
          S.hundido = 0.07
          onda(S.fx, S.fz)
        } else if (toque < 0) S.hundido = 0
        if (M.lee().pulsa) {
          pronto = true
          break
        }
      }
      if (pronto) {
        if (!(await fallo('Demasiado pronto: no había picado'))) return
        continue
      }
      // picada
      fase = 'pica'
      const c = sorteaEn(Math.random, P.buena, cebo.i, zona),
        q = ESPECIES[c.e]
      S.hundido = 0.34
      salpica(S.fx, S.fz, 0.6)
      navigator.vibrate?.(90)
      E.di('¡Pica! Clava ahora')
      let t = P.buena ? 1.7 : 1.25,
        clava = false
      M.lee()
      while (t > 0 && !clava) {
        const dt = await cuadro()
        if (dt < 0) return
        t -= dt
        clava = M.lee().pulsa
      }
      if (!clava) {
        S.hundido = 0
        if (!(await fallo('Se ha comido el cebo'))) return
        continue
      }
      // pelea
      fase = 'pelea'
      peleando = S.preso = true
      lanzar.textContent = 'Recoger'
      medida.hidden = false
      S.hundido = 0.12
      lucha = { tension: 35, metros: Math.hypot(S.fx, S.fz), floja: 0, lado: Math.random() < 0.5 ? -1 : 1 }
      let res: ReturnType<typeof pelea> = 'sigue',
        ang = Math.atan2(S.fx, -S.fz),
        cambio = 1.6,
        carrete = 0,
        lado = lucha.lado,
        chapoteo = 0
      while (res === 'sigue') {
        const dt = await cuadro()
        if (dt < 0) return
        const k = M.lee()
        if (k.x) inclina = Math.max(-1, Math.min(1, inclina + k.x * dt * 3.2))
        cambio -= dt
        if (cambio < 0) {
          cambio = 1.5 + Math.random() * 2.2
          lucha.lado = -lucha.lado
          salpica(S.fx, S.fz, 0.3)
        }
        lado += (lucha.lado - lado) * Math.min(1, dt * 3)
        const bruto = Math.max(0, Math.sin(E.t * 1.7 + c.kg * 9) * 0.7 + Math.sin(E.t * 4.3) * 0.4),
          tira = Math.min(1.3, contra(bruto, lado, inclina))
        res = pelea(lucha, dt, k.a, tira, q.fuerza, P.buena)
        ang += (lado * 0.16 * q.fuerza + inclina * 0.1) * dt * (1.2 - Math.min(1, Math.abs(ang)) * Math.sign(lado * ang))
        ang = Math.max(-0.85, Math.min(0.85, ang))
        S.fx = Math.sin(ang) * (lucha.metros + 0.9)
        S.fz = -Math.cos(ang) * (lucha.metros + 0.9)
        S.dobla += (0.12 + Math.min(1, lucha.tension / 100) * 0.95 - S.dobla) * Math.min(1, dt * 7)
        aguja.style.width = Math.min(100, lucha.tension) + '%'
        medida.className = 'tension' + (lucha.tension > 78 ? ' alta' : lucha.tension < 12 ? ' baja' : '')
        if ((carrete -= dt) < 0 && k.a) {
          carrete = 0.3
          g.audio.play('ratchet', 0.25)
        }
        if ((chapoteo -= dt) < 0) {
          chapoteo = 0.45
          onda(S.fx, S.fz)
        }
        E.di(
          lucha.tension > 78
            ? 'Va a romperse: suelta'
            : lucha.tension < 12
              ? 'Sedal flojo: recoge'
              : inclina * lucha.lado > -0.25
                ? `Huye a la ${lucha.lado > 0 ? 'derecha' : 'izquierda'}: arrastra la caña a la ${lucha.lado > 0 ? 'izquierda' : 'derecha'}`
                : `Bien. A ${lucha.metros.toFixed(1).replace('.', ',')} m`,
        )
      }
      peleando = S.preso = false
      medida.hidden = true
      if (res !== 'fuera') {
        S.dobla = S.hundido = 0
        if (!(await fallo(res === 'rompe' ? 'Se ha roto el sedal' : 'Se ha soltado del anzuelo'))) return
        continue
      }
      // fuera del agua: se mira y se decide
      fase = 'captura'
      salpica(S.fx, S.fz, 0.5)
      const kilos = c.kg.toFixed(2).replace('.', ','),
        d = g.state.d,
        clave = `pez-${q.id}`,
        mejor = c.kg * 1000 > (d.record?.[clave] ?? 0)
      S.foto = new THREE.Mesh(formas[c.e], escamas)
      S.foto.scale.setScalar(talla(c) / (q.largo * 100))
      S.foto.castShadow = true
      S.sube = 0
      E.grupo.add(S.foto)
      lanzar.hidden = true
      g.audio.play('win')
      E.di(`${q.nombre}: ${kilos} kg y ${talla(c)} cm${mejor ? '. Tu récord' : ''}`)
      if (mejor) (d.record ??= {})[clave] = Math.round(c.kg * 1000)
      if (!(await pausa(2.2))) return
      const o = await g.ui.card(
        `${q.nombre} de ${kilos} kg`,
        `Mide ${talla(c)} cm.${mejor ? ' Es la mayor que has pescado de su especie.' : ''}`,
        [{ t: 'Devolverla al río', sub: 'No cuenta para el cupo' }],
        { close: `A la cesta (${eur(valor([c]))})` },
      )
      S.foto.removeFromParent()
      S.foto = null
      S.dobla = S.hundido = 0
      g.state.emit({ type: 'fish' })
      if (!o) {
        salpica(0.6, -2.2, 0.4)
        E.di('Se ha ido nadando')
      } else {
        const r = guarda(P, c)
        llena(c, P.cesta.length - 1)
        cuenta()
        if (r.cana) {
          mCana.color.set('#26323f')
          await g.ui.card(
            'Caña de carbono',
            'Cinco peces: el club te regala una caña más ligera. Aguanta más tensión, afina el lance y da más tiempo para clavar.',
            [],
            {
              close: 'Estrenarla',
            },
          )
        }
        if (r.fin) {
          await g.ui.card(
            'Cupo completo',
            `Has pescado ${TOPE} peces, el máximo permitido. El club te nombra socio de honor y te da 100 €.`,
            [],
            {
              close: 'Gracias',
            },
          )
          g.state.earn(100)
        }
      }
      g.save()
      M.lee()
    }
  } finally {
    cana.removeFromParent()
    hiloG.dispose()
    gotaG.dispose()
    vara.dispose()
    for (const f of formas) f.dispose()
    delete g.expuesto.pesca
  }
}
/** Qué hacer con la cesta: dinero o comida. */
export async function vende(g: Game) {
  const P = g.state.d.pesca!,
    L = P.cesta,
    kilos = L.reduce((s, c) => s + c.kg, 0),
    v = valor(L),
    n = Math.min(6, Math.max(1, Math.round(kilos)))
  const i = await g.ui.card(
    'Tu cesta',
    `${L.length} ${L.length === 1 ? 'pez' : 'peces'}, ${kilos.toFixed(2).replace('.', ',')} kg.`,
    [
      { t: 'Entregarla al club de pesca', price: eur(v), main: true },
      { t: 'Quedártela para comer', sub: `${n} ${n === 1 ? 'ración' : 'raciones'} de pescado a la mochila` },
    ],
    { close: 'Guardarla para luego' },
  )
  if (i < 0) return
  if (i) {
    g.state.add('peixriu', n)
    g.ui.toast('Pescado, a la mochila', 'good')
  } else {
    g.state.earn(v)
    g.audio.play('coin')
    g.ui.toast(`+${eur(v)}`, 'good')
  }
  P.cesta = []
  g.save()
}
