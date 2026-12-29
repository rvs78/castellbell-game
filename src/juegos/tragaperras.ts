/** Tragaperras «Triple 7» en 3D: tambores que giran, retención, avances y bandeja. El dinero es del juego. */
import * as THREE from 'three'
import type { Game } from '../game'
import { el, eur } from '../ui/ui'
import { flat, Geo } from '../world/geo'
import { L, SMOOTH, solid } from '../world/surface'
import { rnd } from '../world/map'
import { buscado, Escenario, propia } from './escenario'
import { FIGURAS, Maquina, N, TAMBORES, type Figura } from './tragaReglas'

const R = 0.2,
  PASO = (Math.PI * 2) / N,
  ANCHO = 0.13,
  Y = 1.2,
  X = [-0.14, 0, 0.14]
/** Dibuja una figura centrada en (x, y) con radio `r`. */
function figura(c: CanvasRenderingContext2D, f: Figura, x: number, y: number, r: number) {
  c.save()
  c.translate(x, y)
  c.scale(r / 50, r / 50)
  c.lineJoin = c.lineCap = 'round'
  c.lineWidth = 4
  c.strokeStyle = '#2a1512'
  const forma = (color: string, d: string) => {
      const p = new Path2D(d)
      c.fillStyle = color
      c.fill(p)
      c.stroke(p)
    },
    brillo = (d: string) => {
      c.fillStyle = 'rgba(255,255,255,.65)'
      c.fill(new Path2D(d))
    }
  if (f === 'cereza') {
    c.strokeStyle = '#3d6b2a'
    c.lineWidth = 6
    c.stroke(new Path2D('M-18 8 Q-10 -28 14 -40 M20 12 Q24 -18 14 -40'))
    c.lineWidth = 4
    c.strokeStyle = '#2a1512'
    forma('#4f8f35', 'M14 -40 Q34 -52 46 -34 Q28 -26 14 -40Z')
    forma('#d2202c', 'M-20 4 a20 20 0 1 0 .1 0Z')
    forma('#d2202c', 'M22 8 a20 20 0 1 0 .1 0Z')
    brillo('M-29 14 a6 5 0 1 0 .1 0Z M13 18 a6 5 0 1 0 .1 0Z')
  } else if (f === 'limon') {
    forma('#f6d32d', 'M-46 4 Q-40 -4 -32 -14 Q-6 -38 24 -20 Q34 -14 46 -10 Q44 2 34 14 Q10 38 -22 22 Q-32 14 -46 4Z')
    brillo('M-20 -10 Q-6 -24 12 -20 Q-6 -12 -14 0Z')
  } else if (f === 'campana') {
    forma('#a86b12', 'M0 26 a10 10 0 1 0 .1 0Z')
    forma('#f2b632', 'M0 -44 Q8 -44 8 -35 Q28 -28 28 0 Q28 16 40 28 L-40 28 Q-28 16 -28 0 Q-28 -28 -8 -35 Q-8 -44 0 -44Z')
    brillo('M-14 -24 Q-20 -14 -20 4 L-12 4 Q-12 -14 -6 -24Z')
  } else if (f === 'estrella') {
    let d = ''
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2,
        q = i % 2 ? 20 : 46
      d += `${i ? 'L' : 'M'}${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q + 3).toFixed(1)}`
    }
    forma('#2f7bd0', d + 'Z')
    brillo('M0 -32 L5 -14 L-6 -14Z')
  } else if (f === 'bar') {
    forma('#1c2f6e', 'M-46 -20 H46 V20 H-46Z')
    c.fillStyle = '#fff'
    c.font = "400 30px 'Bowlby One', sans-serif"
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('BAR', 0, 2, 82)
  } else {
    forma('#d2202c', 'M-32 -42 H34 V-26 Q8 4 4 42 H-20 Q-16 8 10 -22 H-20 V-12 H-32Z')
    brillo('M-26 -37 H26 V-33 H-26Z')
  }
  c.restore()
}
const lienzo = (w: number, h: number, f: (c: CanvasRenderingContext2D) => void) => {
  const q = document.createElement('canvas')
  q.width = w
  q.height = h
  f(q.getContext('2d')!)
  const t = new THREE.CanvasTexture(q)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}
/** Tambor: la figura `k` queda de frente con un giro de `(k + 0,5) · PASO`. */
function tambor() {
  const S = N * 4,
    pos: number[] = [],
    nor: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  for (let i = 0; i <= S; i++) {
    const a = (i / S) * Math.PI * 2
    for (const s of [-1, 1]) {
      pos.push((s * ANCHO) / 2, Math.sin(a) * R, Math.cos(a) * R)
      nor.push(0, Math.sin(a), Math.cos(a))
      uv.push((s + 1) / 2, i / S)
    }
    if (i) {
      const o = i * 2
      idx.push(o - 2, o - 1, o, o - 1, o + 1, o)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}
/** Mueble de la máquina, con el hueco de los tambores en la cara delantera. */
function mueble(color: string) {
  const g = new Geo()
  g.layer = SMOOTH
  g.box(0.66, 0.92, 0.5, 0, 0.46, -0.27, '#1b1e24')
  g.box(0.66, 1.1, 0.08, 0, 1.45, -0.5, color)
  for (const s of [-1, 1]) {
    g.box(0.05, 1.12, 0.5, s * 0.335, 1.44, -0.25, color)
    g.box(0.1, 0.27, 0.05, s * 0.265, Y, -0.025, '#23272f')
    g.box(0.018, 1.06, 0.03, s * 0.335, 1.44, 0.012, '#d8dde1')
  }
  g.box(0.62, 0.05, 0.05, 0, Y + 0.13, -0.025, '#23272f')
  g.box(0.62, 0.14, 0.05, 0, Y - 0.17, -0.025, '#23272f')
  g.box(0.62, 0.4, 0.04, 0, 1.55, -0.03, '#14161b')
  g.box(0.74, 0.25, 0.56, 0, 1.92, -0.22, color)
  g.box(0.76, 0.03, 0.58, 0, 1.79, -0.22, '#d8dde1')
  g.box(0.76, 0.03, 0.58, 0, 2.05, -0.22, '#d8dde1')
  // cerco de la ventana
  for (const s of [-1, 1]) {
    g.box(0.46, 0.014, 0.02, 0, Y + s * 0.112, 0.004, '#e0b04a')
    g.box(0.014, 0.236, 0.02, s * 0.223, Y, 0.004, '#e0b04a')
    g.box(0.012, 0.224, 0.02, s * 0.07, Y, -0.012, '#23272f')
  }
  // mesa de botones, ranura y bandeja
  g.box(0.68, 0.05, 0.26, 0, 0.99, 0.09, '#2a2f38', 0, 0, 0.16)
  g.box(0.68, 0.1, 0.03, 0, 0.93, 0.21, color)
  g.box(0.05, 0.09, 0.02, 0.27, 1.07, 0.006, '#c9ced1')
  g.box(0.006, 0.05, 0.022, 0.27, 1.075, 0.008, '#101010')
  g.box(0.5, 0.02, 0.2, 0, 0.5, 0.1, '#9aa1a7')
  g.box(0.5, 0.09, 0.02, 0, 0.54, 0.2, '#c9ced1')
  for (const s of [-1, 1]) g.box(0.02, 0.09, 0.2, s * 0.25, 0.54, 0.1, '#c9ced1')
  g.box(0.3, 0.12, 0.02, 0, 0.63, -0.008, '#0d0f12')
  g.layer = 0
  return g
}
/** Rincón del bar: pared, zócalo, estante con botellas, taburete y otra máquina apagada. */
function rincon(E: Escenario) {
  const g = mueble('#1d3f8f'),
    m = propia(g.build(), solid)
  m.position.set(-0.98, 0, -0.02)
  const b = new Geo()
  b.layer = L.panot + 1
  b.box(9, 0.1, 7, 0, -0.05, 1.5, '#b98e66')
  b.layer = L.plaster + 1
  b.box(9, 3.4, 0.1, 0, 1.7, -0.62, '#d9b98c')
  b.layer = L.wood + 1
  b.box(9, 1.05, 0.05, 0, 0.52, -0.56, '#7a4a2b')
  b.box(9, 0.06, 0.09, 0, 1.07, -0.54, '#5e3720')
  for (const y of [1.5, 1.95]) b.box(1.5, 0.04, 0.24, 1.35, y, -0.44, '#7a4a2b')
  b.box(2.2, 0.06, 0.6, 1.95, 1.08, 0.35, '#6d4127')
  b.box(2.1, 1.05, 0.5, 1.95, 0.52, 0.35, '#8a5633')
  b.layer = SMOOTH
  for (let i = 0; i < 18; i++) {
    const x = 0.7 + (i % 9) * 0.155,
      y = i < 9 ? 1.52 : 1.97,
      c = ['#2f5a34', '#8a5a22', '#d8d3bd', '#7c1f24', '#3b6a86'][Math.floor(rnd(i) * 5)],
      h = 0.2 + rnd(i + 4) * 0.06
    b.cyl(0.033, 0.035, h, x, y + h / 2, -0.43, c, 10)
    b.cyl(0.012, 0.024, 0.08, x, y + h + 0.04, -0.43, c, 8)
  }
  b.cyl(0.17, 0.17, 0.05, 0.75, 0.74, 0.62, '#a5342e', 18)
  b.cyl(0.025, 0.025, 0.7, 0.75, 0.36, 0.62, '#c9ced1', 10)
  b.cyl(0.18, 0.2, 0.03, 0.75, 0.015, 0.62, '#c9ced1', 18)
  // cuadro de la pared
  b.box(0.62, 0.46, 0.03, -1.85, 1.75, -0.55, '#5e3720')
  b.layer = 0
  b.box(0.54, 0.38, 0.032, -1.85, 1.75, -0.548, '#88a9b5')
  b.box(0.54, 0.12, 0.034, -1.85, 1.62, -0.548, '#7d8f52')
  E.grupo.add(m, propia(b.build(), solid))
}
const AYUDA = `Tres figuras iguales en la línea central dan premio; dos cerezas devuelven la apuesta. A veces la máquina deja retener tambores para la tirada siguiente o regala avances, que bajan un tambor una figura.\nEl dinero es del juego y, a la larga, la máquina siempre gana: de cada 100 € devuelve menos de 95.`
export async function tragaperras(g: Game) {
  if (buscado(g)) return
  const s = g.state,
    i = await g.ui.card('Triple 7', AYUDA, [{ t: 'Jugar', sub: `Tienes ${eur(s.d.money)}`, main: true }], { close: 'Dejarlo' })
  if (i < 0) return
  let E!: Escenario
  await g.ui.fade(() => {
    E = new Escenario(g, { ayuda: AYUDA, nombre: 'Tragaperras Triple 7', musica: 'ascensor', hora: 17 })
    rincon(E)
  })
  try {
    await juega(E)
  } finally {
    await g.ui.fade(() => E.cierra())
    g.save()
  }
}
async function juega(E: Escenario) {
  const { g, M } = E,
    s = g.state,
    calma = matchMedia('(prefers-reduced-motion:reduce)').matches,
    A = E.alto,
    m = new Maquina(),
    apuestas = [1, 2, 5]
  g.me.root.visible = false
  E.centro.set(0, 1, 0)
  await document.fonts?.load("400 30px 'Bowlby One'")
  E.grupo.add(propia(mueble('#b3262e').build(), solid))
  const luz = new THREE.PointLight('#ffdca8', 5, 6, 1.6)
  luz.position.set(0.3, 2.3, 1.7)
  E.grupo.add(luz)
  // tambores
  const gT = tambor(),
    texturas: THREE.Texture[] = [],
    tex = (w: number, h: number, f: (c: CanvasRenderingContext2D) => void) => {
      const t = lienzo(w, h, f)
      texturas.push(t)
      return t
    },
    rodillo = TAMBORES.map((T, i) => {
      const t = tex(208, 2048, c => {
          c.fillStyle = '#fbf6e6'
          c.fillRect(0, 0, 208, 2048)
          T.forEach((f, k) => {
            const y = 2048 - (k + 0.5) * 128
            c.fillStyle = 'rgba(120,90,50,.16)'
            c.fillRect(0, y - 65, 208, 2)
            figura(c, f, 104, y, 52)
          })
        }),
        o = new THREE.Mesh(
          gT,
          new THREE.MeshStandardMaterial({ map: t, roughness: 0.42, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.32 }),
        )
      o.position.set(X[i], Y, -R - 0.025)
      E.grupo.add(o)
      return o
    })
  // cristales iluminados: rótulo y tabla de premios
  const panel = (w: number, h: number, x: number, y: number, z: number, t: THREE.Texture) => {
    const o = propia(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }), false)
    o.position.set(x, y, z)
    E.grupo.add(o)
    return o
  }
  panel(
    0.68,
    0.2,
    0,
    1.92,
    0.062,
    tex(1024, 301, c => {
      const f = c.createLinearGradient(0, 0, 0, 301)
      f.addColorStop(0, '#ffd45a')
      f.addColorStop(1, '#f29a1f')
      c.fillStyle = f
      c.fillRect(0, 0, 1024, 301)
      c.font = "400 150px 'Bowlby One', sans-serif"
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.lineWidth = 22
      c.lineJoin = 'round'
      c.strokeStyle = '#7d1218'
      c.strokeText('Triple 7', 512, 158)
      c.fillStyle = '#fff8e6'
      c.fillText('Triple 7', 512, 158)
    }),
  )
  panel(
    0.6,
    0.385,
    0,
    1.55,
    -0.006,
    tex(1024, 657, c => {
      const f = c.createLinearGradient(0, 0, 0, 657)
      f.addColorStop(0, '#24468f')
      f.addColorStop(1, '#152a5e')
      c.fillStyle = f
      c.fillRect(0, 0, 1024, 657)
      c.textBaseline = 'middle'
      FIGURAS.forEach((q, i) => {
        const x = i % 2 ? 530 : 22,
          y = 82 + Math.floor(i / 2) * 158
        c.fillStyle = 'rgba(255,255,255,.93)'
        c.beginPath()
        c.roundRect(x, y - 66, 272, 132, 14)
        c.fill()
        for (let k = 0; k < 3; k++) figura(c, q.id, x + 50 + k * 86, y, 38)
        c.fillStyle = '#ffd45a'
        c.font = "400 74px 'Bowlby One', sans-serif"
        c.textAlign = 'left'
        c.fillText(String(q.paga), x + 292, y + 4)
      })
      c.fillStyle = 'rgba(255,255,255,.93)'
      c.beginPath()
      c.roundRect(22, 510, 186, 122, 14)
      c.fill()
      for (const k of [0, 1]) figura(c, 'cereza', 72 + k * 86, 571, 38)
      c.fillStyle = '#ffd45a'
      c.fillText('1', 230, 575)
      c.fillStyle = '#fff'
      c.font = '600 42px Barlow, sans-serif'
      c.fillText('veces la apuesta', 530, 575)
    }),
  )
  // línea de premio y destello
  const linea = propia(new THREE.PlaneGeometry(0.43, 0.004), new THREE.MeshBasicMaterial({ color: '#d2202c' }), false),
    marco = propia(
      new THREE.PlaneGeometry(0.43, PASO * R),
      new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0, depthWrite: false }),
      false,
    )
  linea.position.set(0, Y, -0.004)
  linea.visible = false
  marco.position.set(0, Y, -0.006)
  // flechas a los lados de la línea central
  const gF = new Geo()
  for (const q of [-1, 1])
    gF.add(
      new THREE.ConeGeometry(0.016, 0.03, 3),
      '#ffcf3f',
      new THREE.Matrix4().makeRotationZ((q * Math.PI) / 2).setPosition(q * 0.244, Y, 0.012),
    )
  E.grupo.add(linea, marco, propia(gF.build(), flat, false))
  // bombillas del marco y botones físicos
  const B: [number, number][] = []
  for (let i = 0; i <= 12; i++) B.push([-0.3 + i * 0.05, 1.352], [-0.3 + i * 0.05, 1.752])
  for (let i = 1; i < 8; i++) B.push([-0.31, 1.352 + i * 0.05], [0.31, 1.352 + i * 0.05])
  const bombillas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0085, 10, 8), new THREE.MeshBasicMaterial(), B.length),
    mt = new THREE.Matrix4(),
    k = new THREE.Color()
  bombillas.userData.propia = true
  B.forEach(([x, y], i) => bombillas.setMatrixAt(i, mt.makeTranslation(x, y, 0)))
  const teclas = [...X, 0.27].map((x, i) => {
    const o = propia(
      new THREE.CylinderGeometry(i > 2 ? 0.032 : 0.026, i > 2 ? 0.034 : 0.028, 0.022, 20),
      new THREE.MeshStandardMaterial({
        color: i > 2 ? '#d2202c' : '#f4b730',
        emissive: i > 2 ? '#d2202c' : '#f4b730',
        emissiveIntensity: 0,
        roughness: 0.4,
      }),
    )
    o.position.set(x * 0.95, 1.018, 0.1)
    o.rotation.x = 0.16
    E.grupo.add(o)
    return o
  })
  // monedas que caen en la bandeja
  const MAX = 26,
    monedas = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.003, 14),
      new THREE.MeshStandardMaterial({ color: '#e0b74f', metalness: 0.85, roughness: 0.3 }),
      MAX,
    ),
    C = Array.from({ length: MAX }, () => ({ p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), a: 0, w: 0, t: -1 })),
    q4 = new THREE.Quaternion(),
    eje = new THREE.Vector3(1, 0, 0.3).normalize(),
    uno = new THREE.Vector3(1, 1, 1)
  monedas.userData.propia = true
  monedas.frustumCulled = false
  E.grupo.add(bombillas, monedas)
  const caen = (n: number) => {
    for (let i = 0; i < MAX; i++) C[i].t = i < n ? i * 0.07 : -1
    for (let i = n; i < MAX; i++) C[i].p.y = -9
  }
  // mandos
  const tirar = E.boton('Tirar', 'a'),
    apuesta = E.opciones(
      'Apuesta',
      apuestas.map(n => eur(n)),
      0,
    ),
    tres = el('div', 'tres'),
    ayuda = X.map((_, i) => {
      const b = el('button')
      b.onclick = () => toca(i)
      tres.append(b)
      return b
    })
  tres.hidden = true
  E.caja.append(tres)
  let jugado = 0,
    ganado = 0,
    fiesta = 0,
    libre = true,
    avanza = -1
  const saldo = () =>
      (E.tanteo.innerHTML = `<span>Tienes <b>${eur(s.d.money)}</b></span><span>Jugado ${eur(jugado)}. Ganado ${eur(ganado)}</span>`),
    toca = (i: number) => {
      if (!libre) return
      if (m.avances) avanza = i
      else if (m.ofrece) {
        // no se pueden retener los tres
        if (!m.retiene[i] && m.retiene.filter(Boolean).length === 2) return
        m.retiene[i] = !m.retiene[i]
        g.audio.play('click')
        ayudas()
      }
    },
    ayudas = () => {
      tres.hidden = !(m.avances || m.ofrece)
      ayuda.forEach((b, i) => {
        b.textContent = m.avances ? 'Bajar' : m.retiene[i] ? 'Retenido' : 'Retener'
        b.setAttribute('aria-label', `${b.textContent}: tambor ${i + 1}`)
        if (m.avances) b.removeAttribute('aria-pressed')
        else b.setAttribute('aria-pressed', String(m.retiene[i]))
      })
    }
  saldo()
  /** Giro mostrado de cada tambor y animación en curso. */
  const giro = m.pos.map(p => (p + 0.5) * PASO),
    anima = giro.map(a => ({ de: a, a, t: 1, T: 1 })),
    ojo = new THREE.Vector3(0, A ? 1.5 : 1.5, A ? 1.8 : 1.75),
    mira = new THREE.Vector3(0, A ? 1.42 : 1.52, 0)
  E.cam.fov = A ? 50 : 44
  E.cam.position.set(0.25, 1.6, 2.3)
  E.foco.copy(mira)
  const cuadro = async () => {
    const dt = await E.paso()
    if (dt < 0) return -1
    anima.forEach((q, i) => {
      const antes = q.t
      q.t += dt
      const p = Math.min(1, q.t / q.T),
        // frena y rebota un poco contra el trinquete
        f = 1 - (1 - p) ** 2.6,
        b = q.t > q.T && q.T > 0.3 ? 0.07 * Math.sin((q.t - q.T) * 26) * Math.exp(-(q.t - q.T) * 11) : 0
      giro[i] = q.de + (q.a - q.de) * f + b
      rodillo[i].rotation.x = giro[i]
      if (antes < q.T && q.t >= q.T) g.audio.play('cambio')
    })
    fiesta = Math.max(0, fiesta - dt)
    const F = Math.floor(E.t * (fiesta ? 9 : 2.5))
    B.forEach((_, i) => bombillas.setColorAt(i, k.set((i + F) % (fiesta ? 2 : 4) ? '#5a3a14' : fiesta ? '#fff3b0' : '#ffcf5a')))
    bombillas.instanceColor!.needsUpdate = true
    ;(marco.material as THREE.MeshBasicMaterial).opacity = fiesta ? 0.22 + 0.2 * Math.sin(E.t * 14) : 0
    teclas.forEach((o, i) => {
      const on = i > 2 ? libre : libre && (m.avances > 0 || (m.ofrece && (m.retiene[i] || Math.sin(E.t * 9) > 0)))
      ;(o.material as THREE.MeshStandardMaterial).emissiveIntensity = on ? 0.9 : 0.05
    })
    C.forEach((c, i) => {
      if (c.t >= 0 && (c.t -= dt) < 0) {
        c.p.set((rnd(i + E.t) - 0.5) * 0.16, 0.64, 0.01)
        c.v.set((rnd(i * 3 + E.t) - 0.5) * 0.5, 0, 0.3 + rnd(i * 7) * 0.35)
        c.w = 12
        if (i % 3 === 0) g.audio.play('coin', 0.5)
      } else if (c.t < 0 && c.p.y > -1) {
        c.v.y -= 9.8 * dt
        c.p.addScaledVector(c.v, dt)
        c.a += c.w * dt
        const suelo = 0.514 + Math.floor(i / 9) * 0.004
        if (c.p.y < suelo) {
          c.p.y = suelo
          c.v.set(c.v.x * 0.5, c.v.y < -0.5 ? -c.v.y * 0.3 : 0, c.v.z * 0.5)
          if (!c.v.y) c.a = c.w = 0
        }
        c.p.x = Math.max(-0.22, Math.min(0.22, c.p.x))
        c.p.z = Math.max(0.02, Math.min(0.175, c.p.z))
      }
      monedas.setMatrixAt(i, mt.compose(c.p, q4.setFromAxisAngle(eje, c.a), uno))
    })
    monedas.instanceMatrix.needsUpdate = true
    E.lleva(ojo, mira, 1 - Math.exp(-dt * 3))
    return dt
  }
  /** Mueve cada tambor hasta su figura y espera a que paren. */
  const para = async (vueltas: number[], T: number[]) => {
    libre = false
    anima.forEach((q, i) => {
      const meta = (m.pos[i] + 0.5) * PASO,
        falta = (((meta - giro[i]) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
      if (falta < 0.02 && !vueltas[i]) return
      Object.assign(q, { de: giro[i], a: giro[i] + falta + vueltas[i] * 2 * Math.PI, t: 0, T: calma ? 0.12 : T[i] })
    })
    while (anima.some(q => q.t < q.T + 0.12)) if ((await cuadro()) < 0) return false
    libre = true
    M.lee()
    return true
  }
  const cobra = (v: number) => {
    s.earn(v)
    ganado += v
    fiesta = 1.2 + Math.min(3, v / 25)
    caen(Math.min(MAX, v))
    g.audio.play(v >= 20 ? 'win' : 'coin')
    const L = m.linea,
      f = L[0] === L[1] && L[1] === L[2] ? FIGURAS.find(q => q.id === L[0])! : null
    E.di(f ? `¡Tres ${f.t}! Ganas ${eur(v)}` : `Dos cerezas: recuperas ${eur(v)}`)
  }
  g.expuesto.tragaperras = m
  E.di('Elige apuesta y pulsa «Tirar»')
  try {
    for (;;) {
      if ((await cuadro()) < 0) return
      const n = apuestas[apuesta.i],
        pobre = s.d.money < n
      ;(tirar as HTMLButtonElement).disabled = pobre
      if (avanza >= 0) {
        const i = avanza
        avanza = -1
        const v = m.avanza(i)
        if (!(await para([0, 0, 0], [0.32, 0.32, 0.32]))) return
        if (v) cobra(v)
        else E.di(m.avances ? `Te ${m.avances === 1 ? 'queda 1 avance' : `quedan ${m.avances} avances`}` : 'Sin suerte con los avances')
        ayudas()
        saldo()
        continue
      }
      if (!M.lee().pulsa) continue
      if (pobre) {
        E.di(s.d.money < 1 ? 'Te has quedado sin dinero. Hora de dejarlo' : 'No te llega para esa apuesta')
        continue
      }
      m.apuesta = n
      s.pay(n)
      jugado += n
      const quieto = m.ofrece ? [...m.retiene] : [false, false, false],
        v = m.tira()
      fiesta = 0
      caen(0)
      tres.hidden = true
      ;(tirar as HTMLButtonElement).disabled = true
      E.di('')
      saldo()
      g.audio.play('reel')
      if (
        !(await para(
          quieto.map((q, i) => (q ? 0 : 3 + i)),
          [1.1, 1.65, 2.2],
        ))
      ) {
        // quien sale a media tirada también cobra
        if (v) cobra(v)
        return
      }
      if (v) cobra(v)
      else
        E.di(
          m.avances
            ? `¡${m.avances === 1 ? 'Un avance' : `${m.avances} avances`}! Baja el tambor que quieras`
            : m.ofrece
              ? 'Puedes retener uno o dos tambores'
              : 'Nada esta vez',
        )
      s.emit({ type: 'slot' })
      ayudas()
      saldo()
    }
  } finally {
    g.me.root.visible = true
    gT.dispose()
    for (const t of texturas) t.dispose()
    luz.dispose()
    delete g.expuesto.tragaperras
  }
}
