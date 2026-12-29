/** Petanca a siete puntos en una pista propia: dirección, altura y fuerza, con bolas que ruedan y chocan. */
import * as THREE from 'three'
import type { Game } from '../game'
import { human, type Figure } from '../player/people'
import { flora } from '../world/detail'
import { Geo, smooth } from '../world/geo'
import { rnd } from '../world/map'
import { L, METAL, solid } from '../world/surface'
import { el } from '../ui/ui'
import { buscado, Escenario, propia } from './escenario'
import {
  ALTURAS,
  ANCHO,
  type Bola,
  BOLAS,
  FONDO,
  lejos,
  Mano,
  META,
  NIVELES,
  piensa,
  rapidez,
  relieve,
  type Tiro,
  traza,
} from './petancaReglas'

const RIVAL = 'Manel',
  V = THREE.Vector3
/** Plaza con plátanos: pista de tierra, travesaños, bancos y casas al fondo. */
function plaza(E: Escenario) {
  const g = new Geo(),
    W = ANCHO / 2
  g.layer = L.gravel + 1
  // la tierra de la pista sigue el mismo relieve que notan las bolas
  const p = new THREE.PlaneGeometry(ANCHO, 15.2, 24, 80).rotateX(-Math.PI / 2).translate(0, 0, -5.9),
    a = p.getAttribute('position')
  for (let i = 0; i < a.count; i++) a.setY(i, relieve(a.getX(i), a.getZ(i)))
  p.computeVertexNormals()
  g.add(p, '#e3c795')
  g.box(60, 0.1, 60, 0, -0.075, -8, '#c9b48c')
  g.layer = L.paver + 1
  g.box(60, 0.12, 9, 0, -0.06, -24, '#b9b2a4')
  g.layer = L.deck + 1
  for (const s of [-1, 1]) g.box(0.1, 0.17, 15.4, s * (W + 0.05), 0.06, -5.9, '#8a6a48')
  g.box(ANCHO + 0.2, 0.17, 0.1, 0, 0.06, FONDO - 0.35, '#8a6a48')
  g.box(ANCHO + 0.2, 0.17, 0.1, 0, 0.06, 1.75, '#8a6a48')
  // bancos
  for (const [x, z, r] of [
    [-4.3, -4, Math.PI / 2],
    [-4.3, -8.6, Math.PI / 2],
    [4.4, -6.4, -Math.PI / 2],
    [4.4, -11, -Math.PI / 2],
  ]) {
    const c = Math.cos(r),
      s = Math.sin(r)
    g.layer = L.deck + 1
    for (let i = 0; i < 3; i++) g.box(1.7, 0.04, 0.12, x + s * (i * 0.14 - 0.14), 0.45, z + c * (i * 0.14 - 0.14), '#9a7348', r)
    for (let i = 0; i < 2; i++) g.box(1.7, 0.1, 0.035, x - s * 0.24, 0.64 + i * 0.16, z - c * 0.24, '#9a7348', r, 0, -0.12)
    g.layer = METAL
    for (const k of [-0.65, 0.65]) {
      g.box(0.05, 0.05, 0.46, x + c * k - s * 0.02, 0.41, z - s * k - c * 0.02, '#33393c', r)
      for (const [q, h] of [
        [0.17, 0.42],
        [-0.21, 0.9],
      ])
        g.box(0.05, h, 0.05, x + c * k + s * q, h / 2 - 0.02, z - s * k + c * q, '#33393c', r)
    }
  }
  // casas del fondo, con sus huecos
  let x = -24
  for (let i = 0; i < 9; i++) {
    const w = 4.6 + rnd(i) * 2.4,
      h = 6.2 + Math.floor(rnd(i + 3) * 3) * 2.7,
      z = -29 - rnd(i + 8) * 0.7,
      cx = x + w / 2
    g.layer = [L.plaster, L.plaster, L.brick, L.stone][Math.floor(rnd(i + 5) * 4)] + 1
    g.box(w, h, 5, cx, h / 2, z - 2.5, ['#e8d8bd', '#efe9dc', '#d9b38c', '#e2c9a6', '#cfd2cc'][i % 5])
    g.layer = L.roof + 1
    g.box(w + 0.3, 0.16, 5.8, cx, h + 0.35, z - 2.3, '#b96f4c', 0, 0, 0.13)
    for (let y = 3.9; y < h - 1; y += 2.7)
      for (const k of [-0.25, 0.25]) {
        g.layer = L.persiana + 1
        g.box(0.95, 1.5, 0.05, cx + k * w, y, z + 0.02, ['#4d6b55', '#7a5a3c', '#8d959a'][i % 3])
        g.layer = L.concrete + 1
        g.box(1.15, 0.08, 0.2, cx + k * w, y - 0.8, z + 0.08, '#cfc6b6')
      }
    g.layer = L.wood + 1
    g.box(1.05, 2.15, 0.06, cx - w * 0.2, 1.08, z + 0.02, ['#6b4a2f', '#3f5a4a', '#574036'][i % 3])
    x += w + 0.02
  }
  // farolas
  g.layer = METAL
  for (const [X, Z] of [
    [-5.6, -1],
    [5.7, -9.2],
  ]) {
    g.cyl(0.045, 0.07, 3.6, X, 1.8, Z, '#2f3a38', 10)
    g.cyl(0.2, 0.13, 0.34, X, 3.76, Z, '#e9e4cf', 8)
    g.cyl(0.05, 0.25, 0.14, X, 3.99, Z, '#2f3a38', 8)
  }
  const suelo = propia(g.build(), solid)
  E.grupo.add(suelo)
  // plátanos a los lados: la sombra cae en la pista
  const T: [number, number, number][] = [
      [-6.2, -5.6, 1],
      [-6.4, -12.4, 1.1],
      [6.4, -3.4, 1.05],
      [6.3, -13, 0.95],
      [-9, -18, 1.2],
      [0.5, -20, 1],
      [9.4, -19, 1.15],
      [12, -8, 1.1],
      [-12.5, -9, 1.1],
    ],
    arb = new THREE.InstancedMesh(flora.near, flora.mat, T.length)
  T.forEach(([X, Z, s], i) =>
    arb.setMatrixAt(
      i,
      new THREE.Matrix4().compose(new V(X, -0.1, Z), new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), i * 1.7), new V(s, s, s)),
    ),
  )
  arb.castShadow = true
  arb.receiveShadow = true
  E.grupo.add(arb)
}
export async function petanca(g: Game) {
  if (buscado(g)) return
  const d = g.state.d,
    ganadas = d.record?.petanca ?? 0,
    i = await g.ui.card(
      'Petanca',
      `${RIVAL} busca rival para una partida a ${META} puntos. Cada uno tiene ${BOLAS} bolas y gana la mano quien deja la suya más cerca del boliche.\nArrastra para apuntar, elige la altura y mantén «Lanzar» hasta la fuerza que quieras. Una bola alta se clava; una rodada corre mucho más. También puedes golpear la bola del rival.\nTira siempre quien tiene su mejor bola más lejos.${ganadas ? `\nPartidas ganadas: ${ganadas}.` : ''}`,
      [
        ...NIVELES.map((n, k) => ({ t: `Nivel ${n.t.toLowerCase()}`, sub: n.sub, price: `${n.premio} €`, main: k === 0 })),
        { t: 'Practicar a solas', sub: 'Bolas sin límite y se ve dónde caerá' },
      ],
      { close: 'Otro día' },
    )
  if (i < 0) return
  let fin: { yo: number; el: number; manos: number } | null = null
  let E!: Escenario
  await g.ui.fade(() => {
    E = new Escenario(g, { nombre: 'Petanca', musica: 'ascensor', hora: 16.6 })
    plaza(E)
  })
  try {
    fin = await partida(E, i < NIVELES.length ? i : -1)
  } finally {
    await g.ui.fade(() => E.cierra())
  }
  if (!fin || (i >= NIVELES.length && !fin.manos)) return
  if (fin.manos) g.state.emit({ type: 'petanca' })
  const gano = fin.yo >= META
  if (gano) {
    g.state.earn(NIVELES[i].premio)
    ;(d.record ??= {}).petanca = ganadas + 1
  }
  if (i < NIVELES.length && (gano || fin.el >= META)) {
    g.audio.play(gano ? 'win' : 'fail')
    await g.ui.card(
      gano ? '¡Partida para ti!' : `Gana ${RIVAL}`,
      `${fin.yo} a ${fin.el} en ${fin.manos} ${fin.manos === 1 ? 'mano' : 'manos'}.\n${gano ? `Te llevas los ${NIVELES[i].premio} € de la apuesta.` : 'Dice que otro día te deja ganar.'}`,
      [],
      { close: 'Seguir' },
    )
  }
  g.save()
}
async function partida(E: Escenario, nivel: number) {
  const { g, M } = E,
    practica = nivel < 0,
    pts: [number, number] = [0, 0],
    X = { yo: pts[0], el: pts[1], manos: 0 }
  // figuras
  const rival = practica ? null : human('gardener', Math.random),
    publico: Figure[] = []
  if (rival) E.grupo.add(rival.root)
  for (const [x, z, r, p] of [
    [-2.9, -5.6, 1.6, 'talk'],
    [-3.1, -6.6, 1.35, 'idle'],
    [3, -8.6, -1.5, 'idle'],
  ] as const) {
    const a = human('adult', Math.random)
    a.root.position.set(x, 0, z)
    a.root.rotation.y = r
    a.pose = p
    publico.push(a)
    E.grupo.add(a.root)
  }
  // bolas: las tuyas, de acero claro; las del rival, bronce con estrías
  const acero = new THREE.MeshStandardMaterial({ color: '#c9d0d6', metalness: 0.9, roughness: 0.24 }),
    bronce = new THREE.MeshStandardMaterial({ color: '#8d5a30', metalness: 0.85, roughness: 0.34 }),
    madera = new THREE.MeshStandardMaterial({ color: '#ff7a1a', roughness: 0.55 }),
    esfera = new THREE.SphereGeometry(1, 24, 16),
    aro = new THREE.TorusGeometry(1, 0.035, 5, 32),
    mallas = new Map<Bola, THREE.Object3D>(),
    malla = (b: Bola) => {
      const o = new THREE.Group(),
        m = new THREE.Mesh(esfera, b.de < 0 ? madera : b.de ? bronce : acero)
      m.castShadow = m.receiveShadow = true
      o.add(m)
      if (b.de >= 0)
        for (const k of b.de ? [-0.35, 0, 0.35] : [0]) {
          const a = new THREE.Mesh(aro, b.de ? acero : bronce)
          a.position.y = k
          a.scale.setScalar(Math.sqrt(1 - k * k) * 0.99)
          a.rotation.x = Math.PI / 2
          o.add(a)
        }
      o.scale.setScalar(b.r)
      E.grupo.add(o)
      mallas.set(b, o)
      return o
    }
  const gC = new Geo()
  gC.add(new THREE.TorusGeometry(0.42, 0.018, 6, 36).rotateX(Math.PI / 2), '#d8352c', new THREE.Matrix4().setPosition(0, 0.02, 0.25))
  E.grupo.add(propia(gC.build(), smooth))
  // guía: flecha en el suelo, arco previsto y marca de caída
  const plano = (c: string, o: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false }),
    gF = new Geo()
  gF.box(0.05, 0.002, 2, 0, 0.022, -1.4, '#ffffff')
  gF.add(
    new THREE.CircleGeometry(0.13, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2),
    '#ffffff',
    new THREE.Matrix4().setPosition(0, 0.023, -2.45),
  )
  const flecha = propia(gF.build(), plano('#ffffff', 0.7), false),
    arcoG = new THREE.BufferGeometry(),
    arco = new THREE.Points(arcoG, new THREE.PointsMaterial({ color: '#ffffff', size: 0.1, transparent: true, opacity: 0.85 })),
    marca = propia(new THREE.RingGeometry(0.13, 0.18, 28).rotateX(-Math.PI / 2), plano('#f4b730', 0.95), false),
    halo = propia(new THREE.RingGeometry(0.15, 0.19, 32).rotateX(-Math.PI / 2), plano('#ff7a1a', 0.9), false)
  arco.frustumCulled = false
  // señal flotante sobre el boliche: de lejos mide lo que un garbanzo
  const senal = propia(new THREE.ConeGeometry(0.07, 0.15, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ff7a1a' }), false)
  E.grupo.add(flecha, arco, marca, halo, senal)

  // mandos: altura a la izquierda, fuerza y lanzar a la derecha; arrastrar por la pista apunta
  const alturas = el('div', 'alturas'),
    fuerza = el('div', 'fuerza'),
    lleno = el('i'),
    ultima = el('b'),
    vista = el('button', 'accion b'),
    lanzar = E.boton('Lanzar', 'a'),
    zona = el('div', 'zona')
  let alt = 1,
    dir = 0,
    f = 0,
    carga = -1,
    cerca = false,
    mide = false
  alturas.setAttribute('role', 'group')
  alturas.setAttribute('aria-label', 'Altura del tiro')
  const B = ALTURAS.map((q, k) => {
      const b = el('button')
      b.textContent = q.t
      b.onclick = () => pon(k)
      alturas.append(b)
      return b
    }),
    pon = (k: number) => {
      alt = k
      B.forEach((b, j) => b.setAttribute('aria-pressed', String(j === k)))
    }
  pon(1)
  vista.textContent = 'Ver cerca'
  vista.onclick = () => (cerca = !cerca)
  fuerza.append(lleno, ultima)
  ultima.hidden = true
  E.caja.prepend(zona)
  E.caja.append(alturas, vista, fuerza)
  let dedo = -1,
    ax = 0
  zona.addEventListener('pointerdown', e => {
    dedo = e.pointerId
    ax = e.clientX
    try {
      zona.setPointerCapture(dedo)
    } catch {
      /* sin captura */
    }
  })
  zona.addEventListener('pointermove', e => {
    if (e.pointerId !== dedo) return
    dir = Math.max(-0.3, Math.min(0.3, dir + (e.clientX - ax) * 0.0009))
    ax = e.clientX
  })
  for (const n of ['pointerup', 'pointercancel'] as const) zona.addEventListener(n, () => (dedo = -1))
  // las flechas arriba y abajo cambian la altura
  let subia = 0

  const quedan = (n: number, c: string) => `<i class="${c}"></i>`.repeat(n)
  let m!: Mano
  const pinta = () => {
      E.tanteo.innerHTML = practica
        ? '<strong>Práctica</strong>'
        : `<span>Tú ${quedan(m.quedan[0], 'ac')} <b>${pts[0]}</b></span><strong>a ${META}</strong><span><b>${pts[1]}</b> ${quedan(m.quedan[1], 'br')} ${RIVAL}</span>`
    },
    suena = (r: string, q: number) => {
      if (r === 'choque') g.audio.play('boules', 0.35 + q * 0.65)
      else if (r === 'bote') g.audio.play('step', 0.5 + q)
    }
  const ojo = new V(),
    mira = new V()
  const sitio = { yo: new V(0, 0, 0.45), el: new V(-1.6, 0, 1.1) }
  const anda = (o: { root: THREE.Object3D; pose: Figure['pose'] }, a: THREE.Vector3, dt: number, quieto: Figure['pose']) => {
    const p = o.root.position,
      l = Math.hypot(a.x - p.x, a.z - p.z)
    if (l > 0.06) {
      const s = Math.min(l, dt * 1.7)
      p.x += ((a.x - p.x) / l) * s
      p.z += ((a.z - p.z) / l) * s
      o.root.rotation.y = Math.atan2(a.x - p.x, a.z - p.z)
      o.pose = 'walk'
      return 1.7
    }
    o.root.rotation.y = quieto === 'throw' ? Math.PI - dir : Math.PI
    o.pose = quieto
    return 0
  }
  /** Brazo del tirador: atrás al cargar, adelante al soltar. */
  let brazo = -0.35,
    tira: 0 | 1 = 0,
    vuelo: Bola | null = null,
    tv = 0
  const cuadro = async () => {
    const dt = await E.paso()
    if (dt < 0) return -1
    m.paso(dt, suena)
    const turnoMio = tira === 0
    let s = anda(g.me, turnoMio ? sitio.yo : new V(1.7, 0, 1.2), dt, turnoMio ? 'throw' : 'idle')
    g.me.tension = brazo
    g.me.update(dt, s)
    if (rival) {
      s = anda(rival, turnoMio ? sitio.el : sitio.yo, dt, turnoMio ? 'idle' : 'throw')
      rival.rig.tension = brazo
      rival.update(dt, s)
    }
    for (const a of publico) a.update(dt, 0)
    for (const b of m.todas) {
      const o = mallas.get(b) ?? malla(b),
        v = Math.hypot(b.vx, b.vz)
      o.position.set(b.x, b.y, b.z)
      if (v > 0.01) o.rotateOnWorldAxis(new V(b.vz / v, 0, -b.vx / v), (v * dt) / b.r)
      // fuera del terreno, nula: se aparta
      if (!b.viva && b.de >= 0) o.position.y = 0.02 + b.r
    }
    const J = m.boliche
    halo.position.set(J.x, relieve(J.x, J.z) + 0.012, J.z)
    senal.position.set(J.x, 0.42 + Math.sin(E.t * 3) * 0.04, J.z)
    senal.rotation.y = E.t
    senal.visible = J.viva && !cerca && !mide && !vuelo
    // cámara: detrás de quien tira, siguiendo la bola o encima del boliche
    if (vuelo) tv += dt
    const P = E.alto
    if (cerca || mide || (vuelo && tv > 0.35)) {
      const q = vuelo && !mide && !cerca && lejos(vuelo, J) > 3 ? vuelo : J
      ojo.set(q.x * 0.7 + 0.25, mide || cerca ? 2.1 : 1.5, q.z + (P ? 2.7 : 2.3))
      mira.set(q.x, 0, q.z - 0.15)
      E.lleva(ojo, mira, 1 - Math.exp(-dt * 4.5))
    } else {
      ojo.set(Math.sin(-dir) * 2 + (P ? 0.7 : 1), 1.95, P ? 3.4 : 2.7)
      mira.set(J.x * 0.35 + Math.sin(dir) * 6, 0.15, -6.4)
      E.lleva(ojo, mira, 1 - Math.exp(-dt * 6))
    }
    E.cam.fov += ((P ? 52 : 36) - E.cam.fov) * Math.min(1, dt * 5)
    return dt
  }
  const espera = async (s: number) => {
    for (let t = 0; t < s;) {
      const dt = await cuadro()
      if (dt < 0) return false
      t += dt
    }
    return true
  }
  const asienta = async () => {
    let t = 0
    do {
      const dt = await cuadro()
      if (dt < 0) return false
      t += dt
    } while (!m.quieto && t < 12)
    return espera(0.55)
  }
  const nueva = (sale: 0 | 1) => {
    for (const o of mallas.values()) o.removeFromParent()
    mallas.clear()
    m = new Mano(sale, (Math.random() - 0.5) * 2.2, -(6.4 + Math.random() * 3.4))
    g.expuesto.petanca = { m, pts, apunta: (q: Partial<{ dir: number; alt: number }>) => ((dir = q.dir ?? dir), pon(q.alt ?? alt)) }
    pinta()
  }
  const guia = (on: boolean) => (flecha.visible = arco.visible = marca.visible = on)
  const cm = (x: number) => (x < 1 ? `${Math.round(x * 100)} cm` : `${x.toFixed(1).replace('.', ',')} m`)
  E.cam.position.set(0.75, 1.78, 3.4)
  E.cam.fov = E.alto ? 52 : 36
  E.foco.set(0, 0.15, -6.4)
  g.me.root.position.copy(sitio.yo)
  g.me.root.rotation.y = Math.PI
  rival?.root.position.copy(sitio.el)
  try {
    let sale: 0 | 1 = 0
    for (;;) {
      nueva(sale)
      // cada mano empieza con el boliche ya lanzado y una mirada de cerca
      mide = true
      guia(false)
      lanzar.hidden = alturas.hidden = fuerza.hidden = true
      E.di(
        practica ? 'Boliche en juego' : `Mano ${X.manos + 1}. ${sale ? `Empieza ${RIVAL}` : 'Empiezas tú'}. Boliche a ${cm(-m.boliche.z)}`,
      )
      if (!(await espera(1.5))) return X
      mide = false
      for (let q = m.turno; q !== null; q = m.turno) {
        tira = q
        vuelo = null
        tv = 0
        brazo = -0.35
        pinta()
        const g0 = m.gana
        if (q === 0) {
          E.di(
            g0 === null
              ? 'Te toca: apunta y mantén «Lanzar»'
              : g0
                ? `Gana ${RIVAL}, a ${cm(m.distancias(1)[0])} del boliche. Te toca`
                : `Tu mejor bola está a ${cm(m.distancias(0)[0])}. Te toca`,
          )
          lanzar.hidden = alturas.hidden = fuerza.hidden = false
          guia(true)
          carga = -1
          M.lee()
          for (;;) {
            const dt = await cuadro()
            if (dt < 0) return X
            const k = M.lee()
            dir = Math.max(-0.3, Math.min(0.3, dir + k.x * dt * 0.16))
            if (k.y !== subia) {
              subia = k.y
              if (k.y) pon(Math.max(0, Math.min(2, alt + Math.sign(k.y))))
            }
            if (k.pulsaB) cerca = !cerca
            vista.textContent = cerca ? 'Ver la pista' : 'Ver cerca'
            if (carga < 0 && k.pulsa) {
              carga = 0
              cerca = false
            } else if (carga >= 0) {
              if (!k.a) break
              carga += dt
              // sube y baja: hay que soltar en el momento justo
              const c = (carga * 0.62) % 2
              f = c > 1 ? 2 - c : c
            }
            brazo = carga < 0 ? -0.35 : 0.15 + f * 0.75
            lleno.style.height = `${(carga < 0 ? 0 : f) * 100}%`
            const t: Tiro = { dir, alto: ALTURAS[alt].a, v: rapidez(carga < 0 ? 0.35 : f) },
              r = traza(t)
            flecha.rotation.y = -dir
            flecha.position.x = 0.12
            arcoG.setAttribute('position', new THREE.Float32BufferAttribute(r.puntos.flat(), 3))
            // la caída se ve siempre que cargas; dónde se para, solo en la práctica
            const u = practica ? r.fin : r.bote
            marca.visible = arco.visible = carga >= 0
            marca.position.set(u[0], relieve(u[0], u[1]) + 0.014, u[1])
          }
          ultima.hidden = false
          ultima.style.bottom = `${f * 100}%`
          brazo = -1.5
          E.di('')
          guia(false)
          lanzar.hidden = alturas.hidden = fuerza.hidden = true
          vuelo = m.tira(0, { dir, alto: ALTURAS[alt].a, v: rapidez(f) })
          if (practica) m.quedan[0] = BOLAS
          carga = -1
          lleno.style.height = '0'
        } else {
          E.di(`Turno de ${RIVAL}`)
          if (!(await espera(1.2))) return X
          const t = piensa(m, nivel)
          if (t.quita) E.di(`${RIVAL} va a por tu bola`)
          brazo = 0.6
          if (!(await espera(0.6))) return X
          brazo = -1.5
          vuelo = m.tira(1, t)
        }
        pinta()
        if (!(await asienta())) return X
        const b = vuelo
        if (!m.boliche.viva) break
        E.di(b.viva ? `A ${cm(lejos(b, m.boliche))} del boliche` : 'Nula: ha salido de la pista')
        if (!(await espera(0.9))) return X
        if (practica && m.bolas.length >= 6) {
          const v = m.bolas.shift()!
          mallas.get(v)?.removeFromParent()
          mallas.delete(v)
        }
      }
      if (practica) continue
      const [a, b] = m.tanteo
      X.manos++
      pts[0] = X.yo = Math.min(META, pts[0] + a)
      pts[1] = X.el = Math.min(META, pts[1] + b)
      if (a || b) sale = a ? 0 : 1
      vuelo = null
      mide = true
      pinta()
      E.di(
        !m.boliche.viva
          ? 'El boliche ha salido: mano nula'
          : a
            ? `¡${a} ${a > 1 ? 'puntos' : 'punto'} para ti!`
            : b
              ? `${b} ${b > 1 ? 'puntos' : 'punto'} para ${RIVAL}`
              : 'Mano nula',
      )
      g.audio.play(a ? 'coin' : 'knock', 0.7)
      if (!(await espera(2.8))) return X
      mide = false
      if (pts[0] >= META || pts[1] >= META) return X
    }
  } finally {
    rival?.dispose()
    for (const a of publico) a.dispose()
    g.me.tension = 0
    esfera.dispose()
    aro.dispose()
    for (const q of [acero, bronce, madera]) q.dispose()
    delete g.expuesto.petanca
  }
}
