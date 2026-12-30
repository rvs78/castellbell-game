/** Pádel por parejas en pista propia. Las reglas y los rivales están en `padelPartido.ts`. */
import * as THREE from 'three'
import type { Game } from '../game'
import { obra } from '../places/padel'
import { human, type Figure } from '../player/people'
import { eur } from '../ui/ui'
import { flora } from '../world/arboles'
import { flat, Geo } from '../world/geo'
import { rnd } from '../world/map'
import { L, solid } from '../world/surface'
import { buscado, Escenario, propia } from './escenario'
import { NIVELES, NOMBRES, Partido } from './padelPartido'

const PRECIO = 4,
  V = THREE.Vector3
function pala(c: string) {
  const g = new Geo()
  g.cyl(0.018, 0.018, 0.16, 0, 0, 0.04, '#22262b', 8, 0, Math.PI / 2)
  g.cyl(0.125, 0.125, 0.035, 0, 0, 0.26, c, 18)
  g.cyl(0.105, 0.105, 0.04, 0, 0, 0.26, '#20262c', 18)
  const m = propia(g.build(), flat)
  m.userData.arma = true
  return m
}
/** Zona deportiva: pista, gradas, caseta, valla y arboleda. */
function club(E: Escenario) {
  E.grupo.add(obra(undefined, true))
  const g = new Geo()
  g.layer = L.grass + 1
  g.add(new THREE.PlaneGeometry(220, 180, 1, 1).rotateX(-Math.PI / 2).translate(0, -0.3, 0), '#93a864')
  g.layer = L.concrete + 1
  g.box(46, 0.3, 34, 4, -0.4, 0, '#c4bfb2')
  // gradas a la izquierda
  for (let i = 0; i < 3; i++) g.box(17, 0.42, 0.95, 0, -0.04 + i * 0.42, -8.2 - i * 0.95, ['#bdb7a9', '#c6c0b2', '#cdc7ba'][i])
  g.box(17, 2.2, 0.2, 0, 0.8, -11.1, '#d9d3c4')
  // caseta con porche al fondo
  g.layer = L.plaster + 1
  g.box(5, 3.2, 11, 21, 1.35, -3, '#ece4d3')
  g.layer = L.roof + 1
  g.box(6.6, 0.18, 12, 20.4, 3.1, -3, '#b96f4c', 0, 0, 0, 0.08)
  g.layer = 0
  for (const z of [-7, -3.6, 0.6]) g.box(0.08, 1.1, 1.5, 18.48, 1.5, z, '#33474f')
  g.box(0.08, 2.2, 1.05, 18.48, 0.9, -1.5, '#2d5d8c')
  // valla perimetral
  for (let i = -9; i <= 9; i++) {
    g.cyl(0.04, 0.04, 2.4, 25.5, 1, i * 2.4, '#7b858a', 6)
    if (i > -9) g.cyl(0.04, 0.04, 2.4, i * 2.4 + 4, 1, 14.5, '#7b858a', 6)
  }
  for (const y of [0.4, 1.3, 2.1]) {
    g.box(0.03, 0.03, 43.2, 25.5, y, 0, '#8d979b')
    g.box(43.2, 0.03, 0.03, 4, y, 14.5, '#8d979b')
  }
  // banco de descanso con botellas y toalla
  g.layer = L.wood + 1
  g.box(1.8, 0.06, 0.4, -4, 0.42, 7.2, '#a8713f')
  g.layer = 0
  for (const x of [-4.7, -3.3]) g.box(0.06, 0.6, 0.36, x, 0.1, 7.2, '#33393c')
  for (const [x, k] of [
    [-4.4, '#4a90c2'],
    [-4.2, '#d9dfe2'],
  ] as const)
    g.cyl(0.035, 0.035, 0.24, x, 0.57, 7.2, k, 10)
  g.box(0.42, 0.05, 0.3, -3.6, 0.48, 7.2, '#c22f2b')
  // montes al fondo
  g.layer = L.grass + 1
  for (let i = 0; i < 9; i++) {
    const h = 9 + rnd(i) * 13
    g.ball(1, 88 + rnd(i + 5) * 18, -4, -78 + i * 19, ['#6f8650', '#7b9058', '#667d4c'][i % 3], 24, h, 17, 0, 3)
  }
  E.grupo.add(propia(g.build(), solid))
  const T = Array.from({ length: 44 }, (_, i) => {
      const fondo = i % 2,
        x = fondo ? 29 + rnd(i) * 20 : -24 + rnd(i) * 56,
        z = fondo ? (rnd(i + 30) - 0.5) * 80 : (i % 4 ? -1 : 1) * (17 + rnd(i + 30) * 16),
        s = 0.95 + rnd(i + 60) * 0.6
      return new THREE.Matrix4().compose(
        new V(x, -0.4, z),
        new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), i * 1.7),
        new V(s, s * 1.15, s),
      )
    }),
    m = new THREE.InstancedMesh(flora.far, flora.mat, T.length)
  T.forEach((k, i) => m.setMatrixAt(i, k))
  m.computeBoundingSphere()
  E.grupo.add(m)
}
const AYUDA = `Con ${NOMBRES[1]} de pareja, contra ${NOMBRES[2]} y ${NOMBRES[3]}. A dos juegos, con punto de oro.\nPulsa «Golpe» cuando la bola llegue al aro. La palanca te mueve y dirige el tiro; hacia atrás, dejada. En la red voleas y, si llega alta, rematas. El globo aleja a los rivales de la red.\nEl saque va al cuadro cruzado, con dos intentos. Tras botar, la bola puede tocar el cristal.`
export async function partido(g: Game) {
  if (buscado(g)) return
  const d = g.state.d,
    i = await g.ui.card(
      'Pistes de pàdel',
      `${AYUDA}${d.record?.padel ? `\nPartidos ganados: ${d.record.padel}.` : ''}`,
      [
        ...NIVELES.map((n, i) => ({
          t: n.t,
          sub: `${n.sub}. Premio: ${eur(n.premio).replace(' ', '\u00a0')}`,
          price: eur(PRECIO),
          main: !i,
          off: d.money < PRECIO,
        })),
        { t: 'Peloteo de práctica', sub: 'Sin marcador ni alquiler' },
      ],
      { close: 'Otro día' },
    )
  if (i < 0) return
  const practica = i === NIVELES.length,
    n = NIVELES[practica ? 0 : i]
  if (!practica) g.state.pay(PRECIO)
  let E!: Escenario
  const P = new Partido(n, practica)
  await g.ui.fade(() => {
    E = new Escenario(g, { ayuda: AYUDA, nombre: 'Pádel', musica: 'bauma', hora: 17.6 })
    club(E)
  })
  try {
    await juega(E, P)
  } finally {
    await g.ui.fade(() => E.cierra())
  }
  if (practica) return
  const K = P.K
  if (!K.gana) {
    g.ui.toast('Partido abandonado')
    return
  }
  const gana = K.gana < 0
  if (gana) {
    g.state.earn(n.premio)
    const R = (d.record ??= {})
    R.padel = (R.padel ?? 0) + 1
    g.audio.play('win')
    g.fire.burst(g.x, g.y + 3, g.z, 40, 5)
  }
  g.state.emit({ type: 'padel' })
  g.save()
  await g.ui.card(
    gana ? '¡Partido ganado!' : `Ganan ${NOMBRES[2]} y ${NOMBRES[3]}`,
    `${K.juegos[0]} a ${K.juegos[1]} en juegos. Peloteo más largo: ${P.mejor} golpes.\n${gana ? `Te llevas ${eur(n.premio)}.` : 'Os ofrecen la revancha cuando queráis.'}`,
    [],
    { close: 'Seguir' },
  )
}
async function juega(E: Escenario, P: Partido) {
  const { g, M } = E,
    A = E.alto
  E.centro.set(0, 0, 0)
  E.palanca()
  const golpe = E.boton('Golpe', 'a'),
    globo = E.boton('Globo', 'b', 'accion b'),
    fuerza = E.medidor()
  // figuras: tu pareja, los rivales y el público
  let semilla = 71
  const azar = () => rnd((semilla += 1.7)),
    otros = [1, 2, 3].map(() => human('adult', azar)),
    palas = ['#c22f2b', '#c22f2b', '#f4b730', '#f4b730'].map(pala),
    publico: Figure[] = [
      [-5.5, 0],
      [-4.4, 0],
      [-0.6, 1],
      [2.3, 0],
      [3.3, 1],
      [6.2, 0],
    ].map(([x, f], i) => {
      const a = human(i === 3 ? 'kid' : 'adult', azar)
      a.root.position.set(x, 0.17 + f * 0.42, -8.2 - f * 0.95)
      a.pose = i % 3 === 1 ? 'talk' : 'idle'
      return a
    })
  g.me.hold(palas[0])
  otros.forEach((o, i) => o.hold(palas[i + 1]))
  for (const o of [...otros, ...publico]) E.grupo.add(o.root)
  const disco = (geo: THREE.BufferGeometry, color: string, opacity: number, o = 0) => {
      const m = propia(
        geo.rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
        false,
      )
      m.renderOrder = 3 + o
      E.grupo.add(m)
      return m
    },
    bola = propia(
      new THREE.SphereGeometry(0.075, 14, 10),
      new THREE.MeshStandardMaterial({ color: '#d8f04a', emissive: '#7d8f14', emissiveIntensity: 0.55, roughness: 0.8 }),
    ),
    sombra = disco(new THREE.CircleGeometry(0.12, 18), '#0a1420', 0.45),
    aro = disco(new THREE.RingGeometry(0.5, 0.6, 32), '#f4b730', 0.9, 1),
    mira = disco(new THREE.RingGeometry(0.28, 0.38, 28), '#ffffff', 0.9, 1),
    // estela: se lee mejor hacia dónde va la bola
    N = 12,
    eG = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)),
    estela = new THREE.Line(eG, new THREE.LineBasicMaterial({ color: '#eaf78c', transparent: true, opacity: 0.55 }))
  estela.frustumCulled = false
  E.grupo.add(bola, estela)
  const ojo = new V(),
    a = new V(),
    b = P.b
  let marca = '',
    yaw = Math.PI / 2
  const camara = () => {
    const y = P.J[0]
    ojo.set(Math.min(-11, y.x * 0.4 - 7) - (A ? 6.6 : 3.4), A ? 9.2 : 6, y.z * 0.5)
    a.set(A ? -1 : 0.5, 0, y.z * 0.28)
  }
  camara()
  E.cam.fov = A ? 56 : 46
  E.cam.position.copy(ojo)
  E.foco.copy(a)
  g.expuesto.padel = P
  try {
    for (;;) {
      const dt = await E.paso()
      if (dt < 0 || P.fase === 'fin') return
      const m = M.lee()
      P.paso(dt, m)
      E.di(P.aviso)
      const t = P.practica
        ? `<span>Peloteo <b>${P.golpes}</b></span><strong>Mejor ${P.mejor}</strong>`
        : `<span>Vosotros <b>${P.K.juegos[0]}</b></span><strong>${P.K.texto}</strong><span><b>${P.K.juegos[1]}</b> Rivales</span>`
      if (t !== marca) E.tanteo.innerHTML = marca = t
      for (const q of P.pasa) {
        if (q === 'mio' || q === 'suyo') g.audio.play(q === 'mio' ? 'coin' : 'fail')
        else g.audio.play('boules', q === 'bote' ? 0.22 : q === 'remate' ? 0.9 : 0.5)
        if (q === 'remate') navigator.vibrate?.(25)
      }
      P.pasa.length = 0
      const saco = P.fase === 'saque' && !P.quien
      golpe.textContent = saco ? 'Sacar' : 'Golpe'
      globo.hidden = saco
      fuerza.el.hidden = !saco
      fuerza.pon(P.carga < 0 ? 0 : P.f)
      mira.visible = saco && P.carga >= 0
      if (mira.visible) {
        const x = 2.6 + P.f * 5.6
        mira.position.set(x, 0.075, Math.max(-4.7, Math.min(4.7, -P.banda * 2.4 + m.x * 2.2)))
        ;(mira.material as THREE.MeshBasicMaterial).color.set(x > 6.7 ? '#ff5a43' : '#ffffff')
      }
      // figuras
      P.J.forEach((q, i) => {
        const o = i ? otros[i - 1] : g.me,
          r = o.root
        r.position.set(q.x, 0.05, q.z)
        // miran a la bola sin darle nunca la espalda a la red
        const v = Math.atan2(b.x - q.x, b.z - q.z),
          f = (q.lado < 0 ? 1 : -1) * (Math.PI / 2),
          w = f + Math.max(-0.7, Math.min(0.7, Math.atan2(Math.sin(v - f), Math.cos(v - f))))
        if (i) r.rotation.y += (w - r.rotation.y) * Math.min(1, dt * 8)
        else r.rotation.y = yaw += (w - yaw) * Math.min(1, dt * 8)
        o.pose = q.brazo > 0 ? 'golpea' : q.v > 0.4 ? 'walk' : 'idle'
        o.update(dt, q.v)
      })
      publico.forEach((o, i) => {
        o.root.rotation.y = Math.atan2(b.x * 0.7 - o.root.position.x, 8) * (0.8 + i * 0.03)
        o.update(dt, 0)
      })
      bola.position.set(b.x, 0.05 + b.y, b.z)
      sombra.position.set(b.x, 0.07, b.z)
      sombra.scale.setScalar(1 + b.y * 0.35)
      aro.visible = !!P.aro
      if (P.aro) {
        aro.position.set(P.aro.x, 0.075, P.aro.z)
        aro.scale.setScalar(1 + Math.max(0, P.aro.t) * 0.8)
        ;(aro.material as THREE.MeshBasicMaterial).color.set(P.aro.t < 0.25 ? '#7fd08e' : '#f4b730')
      }
      const p = eG.getAttribute('position') as THREE.BufferAttribute
      if (P.fase !== 'vuelo') for (let i = 0; i < N; i++) p.setXYZ(i, bola.position.x, bola.position.y, bola.position.z)
      else {
        ;(p.array as Float32Array).copyWithin(3, 0, (N - 1) * 3)
        p.setXYZ(0, bola.position.x, bola.position.y, bola.position.z)
      }
      p.needsUpdate = true
      camara()
      E.lleva(ojo, a, 1 - Math.exp(-dt * 4))
    }
  } finally {
    g.me.hold(null)
    for (const o of [...otros, ...publico]) o.dispose()
    for (const p of palas) p.geometry.dispose()
    eG.dispose()
    delete g.expuesto.padel
  }
}
