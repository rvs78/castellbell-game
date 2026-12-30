/** Baile de la fiesta mayor: pasos en cuatro direcciones al ritmo de la música, en una plaza nocturna propia. */
import * as THREE from 'three'
import type { Game } from '../game'
import { human, type Figure } from '../player/people'
import { el, eur } from '../ui/ui'
import { flora } from '../world/arboles'
import { flat, Geo } from '../world/geo'
import { rnd } from '../world/map'
import { L, METAL, SMOOTH, solid } from '../world/surface'
import { Baile, desfase, encaja, ENTRADA, NIVELES } from './baileReglas'
import { casas } from './decorado'
import { buscado, Escenario, propia } from './escenario'

const V = THREE.Vector3,
  COLOR = ['#ff5a5a', '#4fa3ff', '#ffd23f', '#5fd28a'],
  NOMBRE = ['Izquierda', 'Abajo', 'Arriba', 'Derecha'],
  TECLAS: Record<string, number> = {
    ArrowLeft: 0,
    KeyA: 0,
    ArrowDown: 1,
    KeyS: 1,
    ArrowUp: 2,
    KeyW: 2,
    ArrowRight: 3,
    KeyD: 3,
  },
  /** Segundos que tarda una flecha en bajar. */ BAJA = 1.7
/** Plaza de noche: escenario con grupo, guirnaldas, casas con luz y gente bailando. */
function plaza(E: Escenario) {
  const g = new Geo(),
    luz = new Geo()
  g.layer = L.panot + 1
  g.box(60, 0.1, 50, 0, -0.05, -4, '#c9bfae')
  casas(g, -25, -17, 10, (x, y, z) => luz.box(0.86, 1.4, 0.02, x, y, z, rnd(x + y) > 0.5 ? '#ffd58a' : '#ffbf66'))
  // tarima con telón, altavoces y focos
  g.layer = L.wood + 1
  g.box(8.4, 0.9, 4, 0, 0.45, -9.6, '#7d5636')
  g.layer = SMOOTH
  g.box(8.4, 3.6, 0.1, 0, 2.7, -11.5, '#5b1f4a')
  for (let i = 0; i < 9; i++) g.cyl(0.14, 0.14, 3.6, -4 + i, 2.7, -11.42, i % 2 ? '#6d2759' : '#4c183e', 8)
  g.layer = METAL
  for (const s of [-1, 1]) {
    g.box(0.12, 4.9, 0.12, s * 4.3, 2.45, -7.8, '#8d979b')
    g.box(0.12, 4.9, 0.12, s * 4.3, 2.45, -11.4, '#8d979b')
  }
  g.box(8.8, 0.14, 0.14, 0, 4.9, -7.8, '#8d979b')
  g.layer = SMOOTH
  for (const s of [-1, 1])
    for (let k = 0; k < 2; k++) {
      g.box(0.85, 0.95, 0.7, s * 4.95, 0.5 + k, -7.9, '#17191d')
      g.cyl(0.3, 0.3, 0.04, s * 4.95, 0.5 + k, -7.53, '#33373d', 18, 0, Math.PI / 2)
      g.cyl(0.1, 0.1, 0.06, s * 4.95, 0.5 + k, -7.52, '#0b0c0e', 12, 0, Math.PI / 2)
    }
  for (let i = 0; i < 6; i++) {
    g.cyl(0.13, 0.1, 0.26, -3.5 + i * 1.4, 4.72, -7.7, '#22252a', 10, 0, 0.7)
    luz.ball(0.1, -3.5 + i * 1.4, 4.62, -7.58, COLOR[i % 4], 1, 1, 0.5)
  }
  // batería y teclado
  g.cyl(0.34, 0.34, 0.4, 1.9, 1.25, -10.4, '#b3262e', 18, 0, Math.PI / 2)
  for (const [x, y] of [
    [1.45, 1.62],
    [2.35, 1.62],
  ])
    g.cyl(0.2, 0.2, 0.2, x, y, -10.2, '#c9ced1', 16)
  g.cyl(0.26, 0.26, 0.015, 1.25, 2.1, -10.4, '#d9b24a', 18, 0, 0.15)
  g.cyl(0.26, 0.26, 0.015, 2.6, 2.15, -10.4, '#d9b24a', 18, 0, 0.15)
  g.box(1.25, 0.1, 0.36, -2.1, 1.78, -9.1, '#1c1f24')
  g.box(1.15, 0.012, 0.16, -2.1, 1.836, -9.0, '#f4f6f6')
  for (const s of [-1, 1]) g.box(0.05, 0.9, 0.05, -2.1 + s * 0.45, 1.33, -9.1, '#33373d')
  g.cyl(0.015, 0.015, 1.5, 0, 1.65, -8.4, '#33373d', 8)
  g.ball(0.055, 0, 2.43, -8.4, '#22252a')
  // postes y guirnaldas
  g.layer = METAL
  const P = [
    [-7.5, -8.5],
    [7.5, -8.5],
    [7.5, 5],
    [-7.5, 5],
  ]
  for (const [x, z] of P) g.cyl(0.05, 0.07, 5.2, x, 2.6, z, '#3a4146', 8)
  E.grupo.add(propia(g.build(), solid), propia(luz.build(), new THREE.MeshBasicMaterial({ vertexColors: true }), false))
  const B: THREE.Vector3[] = [],
    cable: number[] = [],
    tramo = (a: number[], b: number[]) => {
      let q: THREE.Vector3 | null = null
      for (let i = 0; i <= 14; i++) {
        const k = i / 14,
          v = new V(a[0] + (b[0] - a[0]) * k, 5.1 - Math.sin(k * Math.PI) * 0.85, a[1] + (b[1] - a[1]) * k)
        B.push(v)
        if (q) cable.push(q.x, q.y + 0.07, q.z, v.x, v.y + 0.07, v.z)
        q = v
      }
    }
  tramo(P[0], P[1])
  tramo(P[0], P[2])
  tramo(P[1], P[3])
  tramo(P[0], P[3])
  tramo(P[1], P[2])
  const hilo = new THREE.LineSegments(
      new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(cable, 3)),
      new THREE.LineBasicMaterial({ color: '#15171a' }),
    ),
    bom = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial(), B.length),
    m = new THREE.Matrix4(),
    c = new THREE.Color()
  B.forEach((v, i) => {
    bom.setMatrixAt(i, m.makeTranslation(v.x, v.y, v.z))
    bom.setColorAt(i, c.set(['#ffe2a0', '#ff8a6b', '#8fd0ff', '#ffe2a0', '#a4e8a8'][i % 5]))
  })
  hilo.userData.propia = bom.userData.propia = true
  bom.computeBoundingSphere()
  E.grupo.add(hilo, bom)
  const T = [
      [-9.5, -12, 1.1],
      [9.6, -12.4, 1.2],
      [-11, -2, 1.1],
      [11.2, -3, 1],
    ],
    arb = new THREE.InstancedMesh(flora.near, flora.mat, T.length)
  T.forEach(([x, z, s], i) =>
    arb.setMatrixAt(i, m.compose(new V(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), i * 1.7), new V(s, s, s))),
  )
  E.grupo.add(arb)
}
/** Flecha hacia la izquierda, girada según la dirección, centrada en (x, y). */
function flecha(c: CanvasRenderingContext2D, d: number, x: number, y: number, r: number, color: string, borde: string) {
  c.save()
  c.translate(x, y)
  c.rotate([0, -Math.PI / 2, Math.PI / 2, Math.PI][d])
  c.scale(r / 50, r / 50)
  c.beginPath()
  for (const [i, [px, py]] of [
    [-44, 0],
    [2, -42],
    [16, -28],
    [2, -13],
    [42, -13],
    [42, 13],
    [2, 13],
    [16, 28],
    [2, 42],
  ].entries())
    if (i) c.lineTo(px, py)
    else c.moveTo(px, py)
  c.closePath()
  c.lineJoin = 'round'
  c.lineWidth = 9
  c.strokeStyle = borde
  c.stroke()
  c.fillStyle = color
  c.fill()
  c.restore()
}
const AYUDA = `Las flechas bajan al ritmo de la música. Pulsa cada dirección justo cuando llegue a su silueta: cuanto más exacto, más puntos. Los pasos dobles se marcan con dos dedos.\nCon teclado, usa las flechas.`
export async function baile(g: Game) {
  if (buscado(g)) return
  const d = g.state.d,
    i = await g.ui.card(
      'Baile de fiesta mayor',
      `${AYUDA}${d.record?.baile ? `\nTu mejor baile: ${d.record.baile} %.` : ''}`,
      NIVELES.map((n, i) => ({ t: n.t, sub: `${n.sub}. Hasta ${eur(n.premio).replace(' ', '\u00a0')} de propina`, main: !i })),
      { close: 'Mejor en la barra' },
    )
  if (i < 0) return
  const n = NIVELES[i]
  let E!: Escenario,
    b: Baile | null = null
  await g.ui.fade(() => {
    E = new Escenario(g, { ayuda: AYUDA, nombre: 'Baile', musica: n.estilo, hora: 22.4 })
    E.volumen = 0.75
    plaza(E)
  })
  try {
    b = await danza(E, n)
  } finally {
    await g.ui.fade(() => E.cierra())
  }
  if (!b) {
    g.ui.toast('Te retiras a la barra')
    return
  }
  const pct = Math.round(b.nota * 100),
    p = b.estrellas ? Math.max(2, Math.round(n.premio * b.nota)) : 0,
    R = (d.record ??= {}),
    mejor = pct > (R.baile ?? 0),
    c = b.cuenta
  if (mejor) R.baile = pct
  if (p) g.state.earn(p)
  g.audio.play(b.estrellas > 1 ? 'win' : b.estrellas ? 'coin' : 'fail')
  g.state.emit({ type: 'dance' })
  g.save()
  await g.ui.card(
    ['Mejor en la barra', 'Has bailado con gracia', '¡Muy buen baile!', '¡La plaza entera aplaude!'][b.estrellas],
    `Precisión del ${pct} %${mejor ? ', tu mejor marca' : ''}. Racha de ${b.mejor} pasos.\nPerfectos: ${c.perfecto}. Bien: ${c.bien}. Justos: ${c.justo}. Fallados: ${c.falla}.${p ? `\nTe invitan: +${eur(p)}.` : ''}`,
    [],
    { close: 'Seguir' },
  )
}
async function danza(E: Escenario, n: (typeof NIVELES)[number]): Promise<Baile | null> {
  const { g, M } = E,
    A = E.alto,
    { corchea } = g.audio.compas(n.estilo),
    b = new Baile(n, corchea)
  E.centro.set(0, 0, -2)
  // luces de la fiesta
  const luces = [
    [-3, 4.2, -5, '#ffb070'],
    [3, 4.2, -1, '#ffd9a0'],
    [0, 3.6, 2.6, '#ffe6c0'],
  ].map(([x, y, z, c]) => {
    const l = new THREE.PointLight(c as string, 26, 16, 1.5)
    l.position.set(x as number, y as number, z as number)
    E.grupo.add(l)
    return l
  })
  let semilla = 31
  const azar = () => rnd((semilla += 1.3)),
    gente: Figure[] = [
      [-2.1, -1.6],
      [2.2, -1.9],
      [-3.7, -3.4],
      [0.7, -4],
      [3.9, -3.9],
      [-1.4, -5.3],
      [2.6, -5.7],
      [-4.9, -0.9],
      [5, -1.1],
    ].map(([x, z], i) => {
      const a = human('adult', azar)
      a.root.position.set(x, 0, z)
      a.root.rotation.y = Math.sin(i * 2.3) * 0.9
      a.pose = 'dance'
      return a
    }),
    grupo = [
      [0, -8.8],
      [-2.1, -9.75],
      [1.9, -10.95],
    ].map(([x, z], i) => {
      const a = human('adult', azar)
      a.root.position.set(x, 0.9, z)
      a.pose = i ? 'dance' : 'talk'
      return a
    })
  for (const a of [...gente, ...grupo]) E.grupo.add(a.root)
  // chispas del suelo al acertar
  const pista = [0, 1, 2, 3].map(d => {
    const m = propia(
      new THREE.CircleGeometry(0.34, 28).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: COLOR[d], transparent: true, opacity: 0.25, depthWrite: false }),
      false,
    )
    m.position.set([-0.75, 0, 0, 0.75][d], 0.012, [0, 0.75, -0.75, 0][d])
    m.renderOrder = 2
    E.grupo.add(m)
    return m
  })
  // carriles y botones
  const lienzo = el('canvas') as HTMLCanvasElement,
    c = lienzo.getContext('2d')!,
    fila = el('div', 'pasos'),
    ahora: number[] = [],
    pulsa = (d: number) => ahora.push(d),
    bs = COLOR.map((k, d) => {
      const q = el('button')
      q.setAttribute('aria-label', NOMBRE[d])
      q.style.setProperty('--c', k)
      q.innerHTML = `<svg viewBox="-50 -50 100 100" aria-hidden="true"><path transform="rotate(${[0, -90, 90, 180][d]})" d="M-44 0L2-42 16-28 2-13H42V13H2L16 28 2 42Z"/></svg>`
      q.addEventListener('pointerdown', e => {
        e.preventDefault()
        pulsa(d)
      })
      q.addEventListener('contextmenu', e => e.preventDefault())
      fila.append(q)
      return q
    }),
    tecla = (e: KeyboardEvent) => {
      if (!e.repeat && e.code in TECLAS) pulsa(TECLAS[e.code])
    }
  lienzo.className = 'carriles'
  lienzo.setAttribute('aria-hidden', 'true')
  E.caja.prepend(lienzo)
  E.caja.append(fila)
  addEventListener('keydown', tecla)
  const destello = [0, 0, 0, 0],
    paso = new V(),
    meta = new V(),
    ojo = new V(),
    mira = new V()
  let s = 0,
    antesS = 0,
    oido = -9,
    juicio = '',
    tj = 9,
    colorJ = '#fff',
    giro = 0,
    salto = 0,
    marca = '',
    cw = 0,
    ch = 0
  E.cam.fov = A ? 50 : 42
  E.cam.position.set(1.6, 2.6, 7)
  E.foco.set(0, 1, -2)
  g.expuesto.baile = {
    b,
    pulsa,
    get s() {
      return s
    },
    /** Segundos de error respecto a la música. */ get error() {
      const { ahora } = g.audio.compas(n.estilo)
      return ahora === null ? null : desfase(s, ahora, corchea * 8)
    },
  }
  try {
    for (;;) {
      const dt = await E.paso()
      if (dt < 0) return null
      // el reloj es el de la música; sin sonido, el de los fotogramas
      const { ahora: T } = g.audio.compas(n.estilo),
        antes = s
      s += dt
      if (T !== null) {
        // al empezar y tras una pausa la música ha seguido sola: se vuelve atrás hasta el mismo punto del compás
        if (T - oido > 0.4) s = encaja(s, T, corchea * 8)
        else {
          const d = desfase(s, T, corchea * 8)
          s = Math.max(antes, s + d * (Math.abs(d) < 0.12 ? 0.12 : 1))
        }
        oido = T
      }
      for (const d of ahora) {
        const k = b.pisa(d, s)
        destello[d] = 1
        tj = 0
        if (k) {
          juicio = { perfecto: '¡Perfecto!', bien: 'Bien', justo: 'Justo' }[k]
          colorJ = { perfecto: '#ffe27a', bien: '#a9f0c0', justo: '#dfe8ee' }[k]
          ;(pista[d].material as THREE.MeshBasicMaterial).opacity = 0.95
          meta.set([-0.42, 0, 0, 0.42][d], 0, [0, 0.42, -0.42, 0][d])
          salto = k === 'perfecto' ? 1 : 0.5
          if (b.combo % 12 === 0) {
            giro += Math.PI * 2
            g.audio.play('coin', 0.5)
          }
        } else {
          juicio = 'A destiempo'
          colorJ = '#ffb3a8'
        }
      }
      ahora.length = 0
      M.lee()
      if (b.pasa(s)) {
        juicio = 'Se te ha ido'
        colorJ = '#ffb3a8'
        tj = 0
      }
      const negra = Math.floor(s / (corchea * 2)),
        fase = (s / (corchea * 2)) % 1,
        queda = ENTRADA / 2 - negra
      E.di(queda > 0 && queda <= 4 ? String(queda) : queda > 4 ? 'Prepárate' : '')
      const t = `<span>Racha <b>${b.combo}</b></span><strong>${b.puntos}</strong><span>${Math.max(0, Math.round((s / b.dura) * 100))} %</span>`
      if (t !== marca) E.tanteo.innerHTML = marca = t
      // figuras: el gesto de baile sigue el compás
      const ds = (Math.max(0, s - antesS) * Math.PI) / (corchea * 2) / 7.5
      antesS = s
      meta.multiplyScalar(Math.exp(-dt * 5))
      paso.lerp(meta, 1 - Math.exp(-dt * 16))
      salto *= Math.exp(-dt * 7)
      giro *= Math.exp(-dt * 5)
      g.me.root.position.set(paso.x, Math.abs(Math.sin(fase * Math.PI)) * 0.03 + salto * 0.12, paso.z)
      g.me.root.rotation.y = giro + Math.sin(s * 1.1) * 0.12
      g.me.pose = 'dance'
      g.me.update(ds, 0)
      gente.forEach((a, i) => {
        a.root.position.y = Math.abs(Math.sin((fase + (i % 2) * 0.5) * Math.PI)) * 0.04
        a.update(ds, 0)
      })
      for (const a of grupo) a.update(ds, 0)
      luces.forEach((l, i) => {
        l.intensity = 20 + 14 * (1 - fase) * Number((negra + i) % 2 === 0)
        if (i < 2) l.color.set(COLOR[(negra + i) % 4]).lerp(new THREE.Color('#ffe0b0'), 0.55)
      })
      for (const m of pista) {
        const q = m.material as THREE.MeshBasicMaterial
        q.opacity += (0.22 - q.opacity) * Math.min(1, dt * 5)
      }
      ojo.set(Math.sin(s * 0.22) * 0.8 + (A ? 0 : 1.4), A ? 2.5 : 1.9, A ? 6.4 : 5)
      mira.set(A ? 0 : 1.4, A ? 0.35 : 0.95, -1)
      E.lleva(ojo, mira, 1 - Math.exp(-dt * 2.5))
      // carriles
      const w = lienzo.clientWidth,
        h = lienzo.clientHeight,
        z = Math.min(2, devicePixelRatio)
      if (w * z !== cw || h * z !== ch) {
        lienzo.width = cw = w * z
        lienzo.height = ch = h * z
      }
      c.setTransform(z, 0, 0, z, 0, 0)
      c.clearRect(0, 0, w, h)
      const an = w / 4,
        R = an * 0.34,
        y0 = h - an * 0.5
      for (let d = 0; d < 4; d++) {
        const x = (d + 0.5) * an
        destello[d] *= Math.exp(-dt * 9)
        c.fillStyle = d % 2 ? 'rgba(10,16,40,.42)' : 'rgba(10,16,40,.54)'
        c.fillRect(d * an, 0, an, h)
        if (destello[d] > 0.03) {
          c.globalAlpha = destello[d] * 0.5
          c.fillStyle = COLOR[d]
          c.fillRect(d * an, 0, an, h)
          c.globalAlpha = 1
        }
        flecha(c, d, x, y0, R * (1 + 0.07 * (1 - fase)), 'rgba(255,255,255,.16)', 'rgba(255,255,255,.85)')
      }
      for (const q of b.notas) {
        const f = (q.t * corchea - s) / BAJA
        if (q.e === 1 || f > 1.05 || f < -0.12) continue
        c.globalAlpha = q.e < 0 ? 0.3 : Math.min(1, (1.05 - f) * 6)
        flecha(c, q.d, (q.d + 0.5) * an, y0 - f * y0, R, COLOR[q.d], q.t % 2 ? '#ffffff' : '#0d1638')
        c.globalAlpha = 1
      }
      tj += dt
      if (tj < 0.7) {
        c.globalAlpha = Math.min(1, (0.7 - tj) * 4)
        c.font = "400 21px 'Bowlby One', sans-serif"
        c.textAlign = 'center'
        c.lineWidth = 5
        c.lineJoin = 'round'
        c.strokeStyle = '#0d1638'
        const y = y0 - an - tj * 26
        c.strokeText(juicio, w / 2, y)
        c.fillStyle = colorJ
        c.fillText(juicio, w / 2, y)
        c.globalAlpha = 1
      }
      if (s > b.dura) return b
    }
  } finally {
    removeEventListener('keydown', tecla)
    for (const q of bs) q.remove()
    for (const a of [...gente, ...grupo]) a.dispose()
    for (const l of luces) l.dispose()
    delete g.expuesto.baile
  }
}
