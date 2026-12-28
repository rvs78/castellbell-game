/** Pesca en el río: peces a la vista, picada, tensión del sedal y cesta. Se carga al empezar a pescar. */
import * as THREE from 'three'
import type { Game } from '../game'
import { el, eur, $ } from '../ui/ui'
import { Geo, flat } from '../world/geo'
import { ESPECIES, guarda, nueva, pelea, sortea, TOPE, valor, PARA_CANA, type Captura } from './pescar'

const cuerpo = (e: number) => {
  const q = ESPECIES[e],
    g = new Geo(),
    l = q.largo,
    a = e === 3 ? 0.045 : l * 0.17
  g.ball(l / 2, 0, 0, 0, q.color, (a / l) * 1.5, (a / l) * 2.2, 1, 0, 2)
  g.ball(l * 0.42, 0, -a * 0.5, 0.01, '#d8d2b8', (a / l) * 1.3, (a / l) * 1.5, 0.98, 0, 1)
  g.box(0.008, a * 2, l * 0.2, 0, 0, -l * 0.55, q.color, 0, 0, 0.3)
  g.box(0.006, a * 1.1, l * 0.2, 0, a * 0.95, -0.02, q.color, 0, 0, -0.3)
  for (const s of [-1, 1]) g.ball(0.011, s * a * 0.55, a * 0.2, l * 0.36, '#141414')
  return g.build()
}
const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.1 }),
  MOJADO = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, transparent: true, opacity: 0.82 })
export async function pescar(g: Game) {
  const d = g.state.d,
    P = (d.pesca ??= nueva())
  if (P.total >= TOPE) {
    g.ui.toast(`Ya has pescado ${TOPE} peces: es el cupo. Deja alguno para los demás`, '', 3600)
    if (P.cesta.length) await vende(g)
    return
  }
  const s = Math.sin(g.yaw),
    c = Math.cos(g.yaw),
    nivel = g.map.waterLevelAt(g.x, g.z)!,
    agua = (x: number, z: number) => g.map.classAt(x, z) === 4 && g.map.terrain(x, z) < nivel - 0.12
  let lejos = 6
  for (let r = 4; r < 13; r += 0.5)
    if (agua(g.x + s * r, g.z + c * r)) {
      lejos = r + 2.2
      break
    }
  const X = g.x + s * lejos,
    Z = g.z + c * lejos,
    grupo = new THREE.Group(),
    sucio: THREE.BufferGeometry[] = [],
    malla = (q: THREE.BufferGeometry, m: THREE.Material = flat) => {
      sucio.push(q)
      const o = new THREE.Mesh(q, m)
      grupo.add(o)
      return o
    }
  g.scene.add(grupo)
  g.mode = 'busy'
  g.me.pose = 'fish'
  g.camYaw = g.yaw + 0.32
  g.camPitch = 0.34
  $('#hud').classList.add('pescando')
  // caña, sedal, flotador y cesta
  const buena = () => P.buena,
    vara = new Geo()
  vara.cyl(0.006, 0.02, 3, 0, 1.75, 1.35, buena() ? '#26323f' : '#7a5230', 6, 0, 0.95)
  vara.cyl(0.022, 0.022, 0.34, 0, 0.93, 0.22, buena() ? '#c9cdd1' : '#3b2a1c', 8, 0, 0.95)
  vara.cyl(0.04, 0.04, 0.05, 0, 0.98, 0.34, buena() ? '#c22f2b' : '#555b60', 10, 0, 0, Math.PI / 2)
  const vg = vara.build()
  sucio.push(vg)
  const cana = new THREE.Mesh(vg, flat)
  g.me.root.add(cana)
  const fg = new Geo()
  fg.ball(0.07, 0, 0, 0, '#d9362b', 1, 1, 1, 0, 2)
  fg.ball(0.068, 0, -0.012, 0, '#f3f0e6', 1.01, 0.85, 1.01, 0, 2)
  fg.cyl(0.009, 0.009, 0.13, 0, 0.1, 0, '#d9362b', 6)
  const flot = malla(fg.build()),
    hilo = new THREE.Line(
      new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(30), 3)),
      new THREE.LineBasicMaterial({ color: '#eef3f5', transparent: true, opacity: 0.75 }),
    )
  hilo.frustumCulled = false
  grupo.add(hilo)
  const kg = new Geo()
  for (let i = 0; i < 5; i++) kg.cyl(0.2 + i * 0.008, 0.195 + i * 0.008, 0.055, 0, 0.03 + i * 0.055, 0, i % 2 ? '#b98a4e' : '#a4763d', 14)
  kg.cyl(0.18, 0.18, 0.01, 0, 0.283, 0, '#3a2a18', 14)
  const cesta = malla(kg.build()),
    qx = g.x + c * 0.95 - s * 0.1,
    qz = g.z - s * 0.95 - c * 0.1
  cesta.position.set(qx, g.map.ground(qx, qz, g.y + 1), qz)
  cesta.castShadow = true
  const formas = ESPECIES.map((_, i) => {
      const q = cuerpo(i)
      sucio.push(q)
      return q
    }),
    llena = (k: Captura, i: number) => {
      const m = new THREE.Mesh(formas[k.e], MAT),
        a = i * 2.4
      m.position.set(Math.cos(a) * 0.07, 0.27 + (i % 12) * 0.018, Math.sin(a) * 0.07)
      m.rotation.set(0.25, a, Math.PI / 2)
      m.scale.setScalar(0.75)
      cesta.add(m)
    }
  P.cesta.slice(-12).forEach(llena)
  // peces: se ven justo bajo la superficie
  const peces = Array.from({ length: 7 }, (_, i) => {
    const e = i % 3 === 2 ? 2 : i % 2,
      m = new THREE.Mesh(formas[e], MOJADO),
      a = i * 0.9
    m.renderOrder = 3
    grupo.add(m)
    return { m, e, x: X + Math.sin(a) * (1 + i * 0.3), z: Z + Math.cos(a) * (1 + i * 0.3), a: i * 2, v: 0.35 + i * 0.05, fase: i * 1.7 }
  })
  const aro = new THREE.Mesh(
    new THREE.RingGeometry(0.86, 1, 28).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#eaf4f6', transparent: true, opacity: 0, depthWrite: false }),
  )
  aro.renderOrder = 4
  grupo.add(aro)
  sucio.push(aro.geometry)
  let onda = 9
  const salpica = (x: number, z: number, v = 0.4) => {
    onda = 0
    aro.position.set(x, nivel + 0.02, z)
    g.audio.play('splash', v)
    g.chispa.burst(x, nivel + 0.1, z, 9, 2.2, '#dff1f7')
  }
  // panel
  const caja = el('div', 'pesca'),
    txt = el('p'),
    medida = el('div', 'tension'),
    aguja = el('i'),
    info = el('span'),
    b1 = el('button', 'big'),
    b2 = el('button', 'sec')
  medida.setAttribute('role', 'meter')
  medida.setAttribute('aria-label', 'Tensión del sedal')
  medida.append(aguja)
  txt.setAttribute('role', 'status')
  b2.textContent = 'Recoger e irse'
  caja.append(txt, medida, info, b1, b2)
  document.body.append(caja)
  let apretado = false,
    pulsa = false,
    fin = false
  const baja = (e: Event) => {
      e.preventDefault()
      apretado = pulsa = true
    },
    sube = () => {
      apretado = false
    },
    tecla = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        fin = true
        return
      }
      if (!['KeyE', 'Space', 'Enter'].includes(e.code)) return
      e.preventDefault()
      if (e.type === 'keydown') {
        if (!e.repeat) pulsa = true
        apretado = true
      } else apretado = false
    }
  b1.addEventListener('pointerdown', baja)
  addEventListener('pointerup', sube)
  addEventListener('pointercancel', sube)
  addEventListener('keydown', tecla)
  addEventListener('keyup', tecla)
  b2.onclick = () => {
    fin = true
  }
  let fx = X,
    fz = Z,
    hundido = 0,
    vuelo = 1,
    antes = performance.now(),
    T = 0,
    pez: Captura | null = null,
    preso: (typeof peces)[0] | null = null
  const punta = new THREE.Vector3(),
    cuadro = () =>
      new Promise<number>(r =>
        requestAnimationFrame(n => {
          const dt = Math.min(0.05, (n - antes) / 1000)
          antes = n
          r(dt)
        }),
      )
  const paso = (dt: number) => {
    T += dt
    onda += dt
    aro.scale.setScalar(0.15 + onda * 0.9)
    ;(aro.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.6 - onda * 0.5)
    for (const q of peces) {
      if (q === preso) {
        q.x += (fx - q.x) * Math.min(1, dt * 6)
        q.z += (fz - q.z) * Math.min(1, dt * 6)
        q.a = Math.atan2(q.x - g.x, q.z - g.z) + Math.sin(T * 7) * 0.5
      } else {
        q.a += Math.sin(T * 0.5 + q.fase) * dt * 0.9
        let nx = q.x + Math.sin(q.a) * q.v * dt,
          nz = q.z + Math.cos(q.a) * q.v * dt
        if (Math.hypot(nx - X, nz - Z) > 3.4 || !agua(nx, nz)) {
          q.a += (Math.atan2(X - q.x, Z - q.z) - q.a) * Math.min(1, dt * 3)
          nx = q.x + (X - q.x) * dt * 0.1
          nz = q.z + (Z - q.z) * dt * 0.1
        }
        q.x = nx
        q.z = nz
      }
      q.m.position.set(q.x, nivel + 0.01 + Math.sin(T * 1.3 + q.fase) * 0.02, q.z)
      q.m.rotation.set(0, q.a + Math.sin(T * 6 + q.fase) * 0.12, 0)
    }
    const u = Math.min(1, vuelo)
    cana.updateWorldMatrix(true, false)
    punta.set(0, 1.75 + Math.cos(0.95) * 1.5, 1.35 + Math.sin(0.95) * 1.5)
    g.me.root.localToWorld(punta)
    flot.position.set(
      punta.x + (fx - punta.x) * u,
      punta.y + (nivel - punta.y) * u + Math.sin(u * Math.PI) * 1.6 + (u >= 1 ? Math.sin(T * 2.2) * 0.02 - hundido : 0),
      punta.z + (fz - punta.z) * u,
    )
    const p = hilo.geometry.attributes.position as THREE.BufferAttribute,
      comba = preso ? 0.05 : 0.5
    for (let i = 0; i < 10; i++) {
      const k = i / 9
      p.setXYZ(
        i,
        punta.x + (flot.position.x - punta.x) * k,
        punta.y + (flot.position.y + 0.1 - punta.y) * k - Math.sin(k * Math.PI) * comba,
        punta.z + (flot.position.z - punta.z) * k,
      )
    }
    p.needsUpdate = true
    g.me.pose = 'fish'
  }
  const di = (t: string, boton: string | null, activo = false) => {
    if (txt.textContent !== t) txt.textContent = t
    if (boton !== null && b1.textContent !== boton) b1.textContent = boton
    b1.hidden = boton === null
    medida.hidden = !activo
  }
  const cuenta = () => {
    info.textContent = `Cesta: ${P.cesta.length}. Total: ${P.total} de ${TOPE}. ${P.buena ? 'Caña de carbono' : `Caña vieja: con ${PARA_CANA} peces consigues otra mejor`}`
  }
  cuenta()
  try {
    while (!fin && P.total < TOPE) {
      // lance
      preso = null
      hundido = 0
      vuelo = 0
      pulsa = false
      di('Mira dónde nadan los peces y lanza cerca', 'Lanzar')
      while (!pulsa && !fin) paso(await cuadro())
      if (fin) break
      pulsa = false
      const a = peces[Math.floor(Math.random() * peces.length)]
      fx = a.x + (Math.random() - 0.5) * 1.4
      fz = a.z + (Math.random() - 0.5) * 1.4
      g.audio.play('reel')
      while (vuelo < 1) {
        const dt = await cuadro()
        vuelo += dt / 0.8
        paso(dt)
      }
      pulsa = false
      salpica(fx, fz)
      // espera: el flotador tiembla antes de hundirse
      let espera = 2.2 + Math.random() * 4.5,
        toque = 0
      di('Espera. Clava cuando el flotador se hunda del todo', 'Clavar')
      pez = sortea(Math.random, P.buena)
      let pronto = false
      while (espera > 0 && !fin) {
        const dt = await cuadro()
        espera -= dt
        toque -= dt
        if (toque < 0 && espera < 2 && Math.random() < dt * 2) {
          toque = 0.25
          hundido = 0.05
          onda = 0
          aro.position.set(fx, nivel + 0.02, fz)
        } else if (toque < 0) hundido = 0
        if (pulsa) {
          pronto = true
          break
        }
        paso(dt)
      }
      if (fin) break
      if (pronto) {
        di('Demasiado pronto: se ha asustado', null)
        g.audio.play('fail')
        await pausa(900)
        continue
      }
      hundido = 0.2
      salpica(fx, fz, 0.6)
      navigator.vibrate?.(90)
      di('¡Pica! Clava ahora', 'Clavar')
      let t = P.buena ? 1.7 : 1.2
      pulsa = false
      while (t > 0 && !pulsa && !fin) {
        const dt = await cuadro()
        t -= dt
        paso(dt)
      }
      if (fin) break
      if (!pulsa) {
        di('Se ha comido el cebo', null)
        g.audio.play('fail')
        await pausa(900)
        continue
      }
      // pelea
      const q = ESPECIES[pez.e],
        lucha = { tension: 35, metros: Math.hypot(fx - g.x, fz - g.z) + 1, floja: 0 },
        x0 = fx,
        z0 = fz,
        m0 = lucha.metros
      preso = peces.find(k => k.e === pez!.e) ?? peces[0]
      if (preso.e !== pez.e) preso.m.geometry = formas[pez.e]
      let r: ReturnType<typeof pelea> = 'sigue',
        carrete = 0
      apretado = false
      hundido = 0.12
      while (r === 'sigue' && !fin) {
        const dt = await cuadro(),
          tira = Math.max(0, Math.sin(T * 1.7 + pez.kg * 9) * 0.7 + Math.sin(T * 4.3) * 0.4)
        r = pelea(lucha, dt, apretado, tira, q.fuerza, P.buena)
        const k = Math.max(0, Math.min(1.15, lucha.metros / m0))
        fx = g.x + s * 1.4 + (x0 - g.x - s * 1.4) * k + Math.cos(T * 1.4) * 0.4 * c
        fz = g.z + c * 1.4 + (z0 - g.z - c * 1.4) * k - Math.cos(T * 1.4) * 0.4 * s
        aguja.style.width = Math.min(100, lucha.tension) + '%'
        medida.className = 'tension' + (lucha.tension > 78 ? ' alta' : lucha.tension < 12 ? ' baja' : '')
        if ((carrete -= dt) < 0 && apretado) {
          carrete = 0.28
          g.audio.play('ratchet', 0.3)
        }
        if (tira > 0.85 && onda > 0.8) salpica(fx, fz, 0.25)
        di(
          lucha.tension > 78
            ? 'Va a romperse: suelta'
            : lucha.tension < 12
              ? 'Sedal flojo: recoge'
              : `A ${lucha.metros.toFixed(1).replace('.', ',')} m. Mantén pulsado para recoger`,
          'Recoger',
          true,
        )
        paso(dt)
      }
      if (fin) break
      if (r !== 'fuera') {
        di(r === 'rompe' ? 'Se ha roto el sedal' : 'Se ha soltado del anzuelo', null)
        g.audio.play('fail')
        await pausa(1100)
        continue
      }
      const o = guarda(P, pez)
      preso.x = X
      preso.z = Z
      preso = null
      llena(pez, P.cesta.length - 1)
      salpica(fx, fz, 0.5)
      g.audio.play('win')
      g.state.emit({ type: 'fish' })
      cuenta()
      g.save()
      di(`${q.nombre} de ${pez.kg.toFixed(2).replace('.', ',')} kg, a la cesta`, null)
      await pausa(1300)
      if (o.cana) {
        g.ui.toast('Cinco peces: el club te regala una caña de carbono. Queda en tu mochila', 'good', 4800)
        g.fire.burst(g.x, g.y + 2.4, g.z, 30, 4)
      }
      if (o.fin) {
        await g.ui.card(
          'Cupo completo',
          `Has pescado ${TOPE} peces, el máximo permitido. El club te nombra socio de honor y te da 100 €.`,
          [],
          { close: 'Gracias' },
        )
        g.state.earn(100)
      }
    }
  } finally {
    removeEventListener('pointerup', sube)
    removeEventListener('pointercancel', sube)
    removeEventListener('keydown', tecla)
    removeEventListener('keyup', tecla)
    caja.remove()
    cana.removeFromParent()
    grupo.removeFromParent()
    hilo.geometry.dispose()
    for (const q of sucio) q.dispose()
    $('#hud').classList.remove('pescando')
    g.me.pose = 'idle'
    g.mode = 'walk'
    g.input.take('action')
  }
  if (P.cesta.length) await vende(g)
  async function pausa(ms: number) {
    pulsa = false
    for (let t = ms / 1000; t > 0;) {
      const dt = await cuadro()
      t -= dt
      paso(dt)
    }
    pulsa = false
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
