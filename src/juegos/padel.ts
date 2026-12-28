/** Partido de pádel contra un rival del juego. */
import * as THREE from 'three'
import type { Game } from '../game'
import { el, eur, $ } from '../ui/ui'
import { Geo, flat } from '../world/geo'
import { human } from '../player/people'
import { rnd } from '../world/map'
import { PADEL } from '../places/ajustes'
import { mandos, reloj } from './marco'
import { ALCANCE, ANCHO, cita, golpe, LARGO, Marcador, vuela, type Bola, type Lado } from './padelReglas'

const PRECIO = 4,
  PREMIO = 20,
  RIVAL = 'Laia'
function pala(c: string) {
  const g = new Geo()
  g.cyl(0.018, 0.018, 0.16, 0, 0, 0.04, '#22262b', 8, 0, Math.PI / 2)
  g.cyl(0.125, 0.125, 0.035, 0, 0, 0.26, c, 18)
  g.cyl(0.105, 0.105, 0.04, 0, 0, 0.26, '#20262c', 18)
  const m = new THREE.Mesh(g.build(), flat)
  m.userData.arma = true
  m.castShadow = true
  return m
}
export async function partido(g: Game) {
  const d = g.state.d,
    i = await g.ui.card(
      'Pistes de pàdel',
      `${RIVAL} busca rival. Gana quien llega antes a tres juegos, con punto de oro.\nMuévete, golpea cuando la bola esté cerca y dirige el tiro con la palanca. El globo la manda alta y al fondo.${d.record?.padel ? `\nPartidos ganados: ${d.record.padel}.` : ''}`,
      [{ t: 'Alquilar la pista y jugar', sub: `Si ganas, ${eur(PREMIO)}`, price: eur(PRECIO), main: true, off: d.money < PRECIO }],
      { close: 'Otro día' },
    )
  if (i < 0) return
  g.state.pay(PRECIO)
  const { x: X, y: Y, z: Z } = PADEL,
    S = Y + 0.05,
    M = mandos(),
    cuadro = reloj(),
    K = (g.marcador = new Marcador()),
    hud = $('#hud')
  g.mode = 'busy'
  hud.classList.add('pescando', 'jugando')
  let n = 71
  const rival = human('adult', () => rnd((n += 1.7))),
    mia = pala('#c22f2b'),
    suya = pala('#f4b730'),
    bola = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 12, 8),
      new THREE.MeshStandardMaterial({ color: '#d8f04a', emissive: '#7d8f14', emissiveIntensity: 0.5, roughness: 0.8 }),
    ),
    sombra = new THREE.Mesh(
      new THREE.CircleGeometry(0.12, 16).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#0a1420', transparent: true, opacity: 0.45, depthWrite: false }),
    ),
    aro = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 0.6, 28).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#f4b730', transparent: true, opacity: 0.85, depthWrite: false }),
    )
  g.me.hold(mia)
  rival.hold(suya)
  g.scene.add(rival.root, bola, sombra, aro)
  // mandos: palanca a la izquierda, golpe y globo a la derecha
  const caja = el('div', 'padel'),
    tanteo = el('div', 'tanteo'),
    voz = el('p'),
    zona = el('div', 'zona'),
    b1 = el('button', 'accion'),
    b2 = el('button', 'accion b'),
    sal = el('button', 'sec'),
    base = el('i'),
    pomo = el('b')
  tanteo.setAttribute('role', 'status')
  b1.textContent = 'Golpe'
  b2.textContent = 'Globo'
  sal.textContent = 'Salir'
  sal.onclick = () => M.sal()
  base.append(pomo)
  zona.append(base)
  caja.append(tanteo, voz, zona, b2, b1, sal)
  document.body.append(caja)
  M.une(b1, 'a')
  M.une(b2, 'b')
  let dedo = -1,
    ox = 0,
    oy = 0
  zona.addEventListener('pointerdown', e => {
    e.preventDefault()
    if (dedo >= 0) return
    dedo = e.pointerId
    ox = e.clientX
    oy = e.clientY
    try {
      zona.setPointerCapture(dedo)
    } catch {
      /* sin captura */
    }
    base.style.left = ox + 'px'
    base.style.top = oy + 'px'
    base.classList.add('on')
  })
  zona.addEventListener('pointermove', e => {
    if (e.pointerId !== dedo) return
    const x = e.clientX - ox,
      y = e.clientY - oy,
      l = Math.max(48, Math.hypot(x, y))
    M.palanca.x = x / l
    M.palanca.y = -y / l
    pomo.style.transform = `translate(${(x / l) * 34}px,${(y / l) * 34}px)`
  })
  const fin = (e: PointerEvent) => {
    if (e.pointerId === dedo) {
      dedo = -1
      M.palanca.x = M.palanca.y = 0
      pomo.style.transform = ''
      base.classList.remove('on')
    }
  }
  zona.addEventListener('pointerup', fin)
  zona.addEventListener('pointercancel', fin)
  const pinta = () => {
      tanteo.innerHTML = `<span>Tú <b>${K.juegos[0]}</b></span><strong>${K.texto}</strong><span><b>${K.juegos[1]}</b> ${RIVAL}</span>`
    },
    di = (t: string) => {
      voz.textContent = t
    }
  const yo = { x: -7, z: 1.5, v: 0, swing: 0, brazo: 0 },
    el2 = { x: 7, z: -1.5, v: 0, brazo: 0, falla: false },
    b: Bola = { x: -7, y: 1, z: 1.5, vx: 0, vy: 0, vz: 0, de: -1, botes: 0 }
  let globo = false
  const ojo = new THREE.Vector3(),
    mirada = new THREE.Vector3()
  const ruido = (v = 0.5) => g.audio.play('boules', v)
  const dibuja = (dt: number) => {
    yo.brazo -= dt
    el2.brazo -= dt
    g.x = X + yo.x
    g.z = Z + yo.z
    g.y = S
    g.yaw += Math.atan2(Math.sin(Math.PI / 2 - g.yaw), Math.cos(Math.PI / 2 - g.yaw)) * Math.min(1, dt * 10)
    g.speed = yo.v
    g.me.pose = yo.brazo > 0 ? 'golpea' : yo.v > 0.4 ? 'walk' : 'idle'
    rival.root.position.set(X + el2.x, S, Z + el2.z)
    rival.root.rotation.y = -Math.PI / 2
    rival.pose = el2.brazo > 0 ? 'golpea' : el2.v > 0.4 ? 'walk' : 'idle'
    rival.update(dt, el2.v)
    bola.position.set(X + b.x, S + b.y, Z + b.z)
    sombra.position.set(X + b.x, S + 0.03, Z + b.z)
    sombra.scale.setScalar(1 + b.y * 0.35)
    const alta = innerHeight > innerWidth,
      D = alta ? 13 : 8.5
    ojo.set(X + Math.min(-LARGO - 1, yo.x * 0.5 - 5) - D * 0.55, S + (alta ? 9 : 6.2), Z + yo.z * 0.55)
    mirada.set(X + (alta ? 0 : 1.5), S + 0.2, Z + yo.z * 0.3)
    g.fija = [ojo, mirada]
  }
  const anda = (q: { x: number; z: number; v: number }, x: number, z: number, vel: number, dt: number) => {
    const dx = x - q.x,
      dz = z - q.z,
      l = Math.hypot(dx, dz),
      p = Math.min(l, vel * dt)
    if (l > 0.02) {
      q.x += (dx / l) * p
      q.z += (dz / l) * p
    }
    q.v = l > 0.1 ? vel : 0
  }
  const espera = async (s: number) => {
    while (s > 0 && !M.fuera) {
      const dt = await cuadro()
      s -= dt
      yo.v = el2.v = 0
      dibuja(dt)
    }
    M.lee()
  }
  try {
    pinta()
    while (!K.gana && !M.fuera) {
      // saque
      const z = (K.p[0] + K.p[1]) % 2 ? -1 : 1,
        s = K.saca
      yo.x = s < 0 ? -8.2 : -7
      yo.z = z * 2.2
      el2.x = s > 0 ? 8.2 : 7
      el2.z = -z * 2.2
      b.x = s < 0 ? yo.x + 0.5 : el2.x - 0.5
      b.z = s < 0 ? yo.z : el2.z
      b.y = 0.9
      b.botes = 0
      aro.visible = false
      yo.swing = 0
      if (s < 0) {
        di('Tu saque: pulsa Golpe')
        for (;;) {
          const dt = await cuadro(),
            m = M.lee()
          yo.v = el2.v = 0
          dibuja(dt)
          if (m.pulsa || m.pulsaB || M.fuera) break
        }
      } else {
        di(`Saca ${RIVAL}`)
        await espera(1.1)
      }
      if (M.fuera) break
      golpe(b, s, -s * (3.6 + Math.random() * 2), -z * (1 + Math.random() * 2) * (s < 0 ? 1 : -1), 1.02)
      ;(s < 0 ? yo : el2).brazo = 0.35
      ruido()
      di('')
      let gana: Lado | 0 = 0
      el2.falla = Math.random() < 0.1
      while (!gana && !M.fuera) {
        const dt = await cuadro(),
          m = M.lee()
        for (let t = dt; t > 0 && !gana; t -= 1 / 120) {
          const c = b.botes
          gana = vuela(b, Math.min(t, 1 / 120))
          if (b.botes > c) ruido(0.25)
        }
        if (gana) break
        // jugador: con la palanca suelta, se coloca solo a medio gas
        const l = Math.hypot(m.x, m.y),
          C = cita(b, -1, yo.x, yo.z, 5.4)
        if (l > 0.15) {
          const v = 5.6 * Math.min(1, l)
          yo.x = Math.max(-LARGO + 0.5, Math.min(-0.7, yo.x + (m.y * v * dt) / Math.max(1, l)))
          yo.z = Math.max(-ANCHO + 0.4, Math.min(ANCHO - 0.4, yo.z + (m.x * v * dt) / Math.max(1, l)))
          yo.v = v
        } else if (C) anda(yo, C.x - 0.4, C.z, 3.4, dt)
        else anda(yo, -6.6, 0, 1.6, dt)
        aro.visible = !!C
        if (C) {
          aro.position.set(X + C.x, S + 0.035, Z + C.z)
          aro.scale.setScalar(1 + Math.max(0, C.t) * 0.8)
        }
        if (m.pulsa || m.pulsaB) {
          yo.swing = 0.34
          yo.brazo = 0.35
          globo = m.pulsaB
        }
        yo.swing -= dt
        if (yo.swing > 0 && b.de === 1 && b.x < 0 && b.y < 2.5 && Math.hypot(b.x - yo.x, b.z - yo.z) < ALCANCE) {
          const zt = Math.abs(m.x) > 0.2 ? m.x * 3.9 : -Math.sign(el2.z || 1) * (1.4 + Math.random() * 2),
            remate = !globo && b.y > 1.7
          golpe(
            b,
            -1,
            globo ? 8.4 : remate ? 5.5 : 6.4 + Math.random() * 1.6,
            Math.max(-4.3, Math.min(4.3, zt + (Math.random() - 0.5) * 0.8)),
            globo ? 1.95 : remate ? 0.62 : 0.98,
          )
          yo.swing = 0
          ruido(0.7)
          navigator.vibrate?.(20)
          el2.falla = Math.random() < (remate ? 0.4 : 0.13)
        }
        // rival
        const R = cita(b, 1, el2.x, el2.z, 4.3)
        if (R) anda(el2, R.x + 0.4, R.z, el2.falla ? 2.9 : 4.3, dt)
        else anda(el2, 6.4, -yo.z * 0.25, 2.2, dt)
        if (R && R.t < 0.05 && b.de === -1 && b.x > 0 && b.y < 2.2 && Math.hypot(b.x - el2.x, b.z - el2.z) < 1.5) {
          const lob = Math.random() < 0.16
          golpe(
            b,
            1,
            -(lob ? 8.4 : 5.6 + Math.random() * 2.6),
            Math.max(-4.2, Math.min(4.2, -Math.sign(yo.z || 1) * Math.random() * 3.4 + (Math.random() - 0.5) * 1.5)),
            lob ? 1.9 : 1.08,
          )
          if (Math.random() < 0.07) b.vy *= 0.55
          el2.brazo = 0.35
          ruido()
        }
        dibuja(dt)
      }
      if (M.fuera) break
      aro.visible = false
      const juego = K.punto(gana as Lado),
        mio = gana < 0
      pinta()
      g.audio.play(mio ? 'coin' : 'fail')
      di(juego ? (mio ? '¡Juego para ti!' : `Juego para ${RIVAL}`) : mio ? '¡Punto tuyo!' : `Punto de ${RIVAL}`)
      await espera(1.2)
    }
  } finally {
    M.suelta()
    caja.remove()
    g.fija = null
    g.marcador = null
    g.me.hold(null)
    rival.root.removeFromParent()
    for (const m of [bola, sombra, aro, mia, suya]) {
      m.removeFromParent()
      m.geometry.dispose()
    }
    hud.classList.remove('pescando', 'jugando')
    g.speed = 0
    g.me.pose = 'idle'
    g.x = X
    g.z = Z + 5.9
    g.y = g.map.ground(g.x, g.z, S + 1)
    g.mode = 'walk'
    g.input.take('action')
  }
  if (!K.gana) {
    g.ui.toast('Partido abandonado')
    return
  }
  const gana = K.gana < 0
  if (gana) {
    g.state.earn(PREMIO)
    const R = (d.record ??= {})
    R.padel = (R.padel ?? 0) + 1
    g.audio.play('win')
    g.fire.burst(g.x, g.y + 3, g.z, 40, 5)
  }
  g.state.emit({ type: 'padel' })
  g.save()
  await g.ui.card(
    gana ? '¡Partido ganado!' : `Gana ${RIVAL}`,
    `${K.juegos[0]} a ${K.juegos[1]} en juegos.\n${gana ? `Te llevas ${eur(PREMIO)}.` : 'Te ofrece la revancha cuando quieras.'}`,
    [],
    { close: 'Seguir' },
  )
}
