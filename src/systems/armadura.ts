/** Armadura escondida en un garaje: rayos, explosiones, vuelo corto, impulso e inmunidad. Rompe la valla del límite y abre el final secreto. */
import * as THREE from 'three'
import type { Game } from '../game'
import type { Modulo } from './registro'
import type { Vehicle } from '../vehicles/vehicle'
import { chapa } from '../vehicles/cars'
import { HUESOS, brillo, pieza } from '../player/coraza'
import { Geo, flat } from '../world/geo'
import { GLASS, L, METAL, solid } from '../world/surface'
import { espanta, trazo } from './arsenal'
import { motorista, personas, salta, tumba } from './golpes'
import { pantallaFinal } from '../ui/final'
import { el, $ } from '../ui/ui'

/** Fachada del garaje: centro, normal hacia la calle y medidas. Posición confirmada por el autor. */
export const GARAJE = { edificio: 60, x: -153.9, z: -68.95, nx: 0.15, nz: 0.989, ancho: 4.6, fondo: 5 }
export const ALCANCE = 70,
  RADIO = 4.6,
  TECHO = 45,
  GASTO = 1 / 7,
  CARGA = 1 / 4
/** Energía de vuelo tras un paso: baja en el aire con el botón pulsado y se recupera en el suelo. */
export const energia = (e: number, dt: number, vuela: boolean, suelo: boolean) =>
  Math.max(0, Math.min(1, e + (vuela ? -GASTO : suelo ? CARGA : 0) * dt))
let sitio: { y: number; persiana: THREE.Mesh; traje: THREE.Group; abre: number } | null = null,
  mandos: HTMLElement | null = null,
  medidor: HTMLMeterElement,
  vuela = false,
  turbo = false,
  dispara = false,
  espera = 0,
  carga = 1,
  restos: { v: Vehicle; t: number }[] = [],
  ondas: { m: THREE.Mesh; t: number }[] = [],
  llamas: THREE.Mesh | null = null,
  fin = 0,
  avisado = 0
const quemado = new THREE.MeshStandardMaterial({ color: '#23211f', roughness: 0.95 }),
  bola = new THREE.SphereGeometry(1, 16, 12)
const P = (u: number, v: number): [number, number] => [GARAJE.x + GARAJE.nz * u + GARAJE.nx * v, GARAJE.z - GARAJE.nx * u + GARAJE.nz * v]
function monta(g: Game) {
  const G = new Geo(),
    a = Math.atan2(GARAJE.nx, GARAJE.nz),
    y = Math.max(...[-2, 0, 2].map(u => g.map.terrain(...P(u, 0.4)))),
    W = GARAJE.ancho / 2,
    F = GARAJE.fondo,
    C = '#d9cdb8',
    caja = (l: number, w: number, h: number, d: number, u: number, v: number, yy: number, c: string, rx = 0, rz = 0) => {
      G.layer = l
      const [x, z] = P(u, v)
      G.box(w, h, d, x, y + yy, z, c, a, 0, rx, rz)
    },
    YE = L.plaster + 1,
    HO = L.concrete + 1,
    MA = L.wood + 1
  // muros, dintel, cubierta y suelo; el hueco queda abierto de verdad
  caja(YE, 0.2, 4, F, -W + 0.1, -F / 2, 1.6, C)
  caja(YE, 0.2, 4, F, W - 0.1, -F / 2, 1.6, C)
  caja(YE, GARAJE.ancho, 4, 0.2, 0, -F + 0.1, 1.6, '#b9ae9c')
  caja(YE, 3.1, 0.85, 0.24, -0.55, -0.12, 3.17, C)
  caja(YE, 0.26, 2.75, 0.24, 1.13, -0.12, 1.37, C)
  caja(YE, 0.2, 2.75, 0.24, 2.2, -0.12, 1.37, C)
  caja(YE, 1.3, 0.22, 0.24, 1.65, -0.12, 2.2, C)
  caja(YE, 1.3, 0.7, 0.24, 1.65, -0.12, 3.25, C)
  caja(HO, GARAJE.ancho + 0.16, 0.16, F + 0.16, 0, -F / 2, 3.66, '#a9a49a')
  caja(HO, GARAJE.ancho, 0.5, F, 0, -F / 2, -0.24, '#8d8a84')
  caja(YE, 0.12, 3.4, F - 0.3, 1.05, -F / 2 - 0.1, 1.6, '#aca291')
  // puerta metálica gris y ventana de pavés
  caja(METAL, 0.92, 2.08, 0.07, 1.71, -0.1, 1.04, '#7f868a')
  caja(METAL, 0.8, 0.03, 0.02, 1.71, -0.055, 1.35, '#6d7478')
  caja(METAL, 0.04, 0.16, 0.05, 1.36, -0.04, 1.02, '#2b2f33')
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) caja(GLASS, 0.215, 0.24, 0.1, 1.35 + i * 0.235, -0.1, 2.45 + j * 0.27, '#a9c4c3')
  // guías, tambor, tablones y un estante
  for (const u of [-2.08, 0.97]) caja(METAL, 0.07, 2.75, 0.1, u, -0.3, 1.37, '#777d80')
  caja(METAL, 3, 0.34, 0.34, -0.55, -0.45, 2.72, '#6b7073')
  for (let i = 0; i < 6; i++)
    caja(MA, 0.17, 2.3, 0.035, -1.95 + i * 0.06, -3.9 + i * 0.1, 1.15, ['#a87b4c', '#8f6539', '#b98d5b'][i % 3], 0.12, 0.05)
  caja(MA, 1.5, 0.04, 0.4, 0.2, -4.6, 1.5, '#8f6539')
  for (let i = 0; i < 4; i++) caja(METAL, 0.2, 0.24, 0.2, -0.35 + i * 0.36, -4.6, 1.64, ['#b3402f', '#3d6a8c', '#d3a02a', '#5d6266'][i])
  const grupo = new THREE.Group(),
    m = new THREE.Mesh(G.build(), solid)
  m.castShadow = m.receiveShadow = true
  grupo.add(m)
  const S = new Geo()
  S.layer = METAL
  for (let i = 0; i < 25; i++) {
    S.box(2.98, 0.1, 0.035, 0, -0.055 - i * 0.105, 0, i % 2 ? '#9ca2a4' : '#8e9497', 0, 0, 0.16)
  }
  S.box(3, 0.07, 0.06, 0, -2.66, 0, '#5d6366')
  const persiana = new THREE.Mesh(S.build(), solid)
  persiana.position.set(P(-0.55, -0.3)[0], y + 2.72, P(-0.55, -0.3)[1])
  persiana.rotation.y = a
  persiana.scale.y = 0.52
  persiana.castShadow = true
  grupo.add(persiana)
  // maniquí con el traje, con luz propia
  const traje = new THREE.Group()
  for (const [h, [yy, x]] of Object.entries(HUESOS)) {
    const [q, b] = pieza(h)
    for (const [geo, mt] of [
      [q, chapa],
      [b, brillo],
    ] as const)
      if (geo) {
        const o = new THREE.Mesh(geo, mt)
        o.position.set(x, yy, 0)
        traje.add(o)
      }
  }
  const T = P(-0.55, -2.3)
  traje.position.set(T[0], y + 0.12, T[1])
  traje.rotation.y = a
  const B = new Geo()
  B.cyl(0.5, 0.55, 0.12, 0, -0.06, 0, '#2b2f33', 24)
  B.cyl(0.035, 0.035, 1.1, 0, 0.5, -0.16, '#50565a', 8)
  traje.add(new THREE.Mesh(B.build(), flat))
  const luz = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 0.6, 32).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#ffc247', toneMapped: false }),
  )
  luz.position.y = 0.02
  traje.add(luz)
  grupo.add(traje)
  g.scene.add(grupo)
  grupo.name = 'garaje'
  g.life.despeja(...P(0, 2), 7)
  sitio = { y, persiana, traje, abre: 0 }
  g.expuesto.garaje = { ...GARAJE, grupo }
}
/** Se pone o se quita el traje. */
export function viste(g: Game, on: boolean) {
  const d = g.state.d
  g.inmune = on
  g.brio = 0
  vuela = turbo = dispara = false
  g.me.coraza(on)
  if (sitio) sitio.traje.visible = !on
  $('#hud').classList.toggle('blindado', on)
  mandos?.remove()
  mandos = null
  g.input.corre = on
  if (llamas) llamas.visible = false
  if (!on) {
    g.ui.toast('La armadura vuelve al garaje')
    g.save()
    return
  }
  d.armadura = true
  d.mano = null
  carga = 1
  mandos = el('div', 'traje')
  const boton = (c: string, t: string, on: () => void, off = () => {}) => {
    const b = el('button', c)
    b.textContent = t
    g.input.hold(b, on, off)
    mandos!.append(b)
  }
  boton(
    'rayo',
    'Rayo',
    () => {
      dispara = true
    },
    () => {
      dispara = false
    },
  )
  boton(
    'vuela',
    'Volar',
    () => {
      vuela = true
    },
    () => {
      vuela = false
    },
  )
  boton(
    'turbo',
    'Turbo',
    () => {
      turbo = true
    },
    () => {
      turbo = false
    },
  )
  const q = el('button', 'quita')
  q.textContent = 'Quitar'
  q.onclick = () => {
    if (g.y > g.map.ground(g.x, g.z, g.y) + 0.6) {
      g.ui.toast('Primero, aterriza')
      return
    }
    viste(g, false)
  }
  medidor = document.createElement('meter')
  medidor.max = 1
  medidor.value = 1
  medidor.setAttribute('aria-label', 'Energía de vuelo')
  mandos.append(q, medidor)
  $('#hud').append(mandos)
  g.save()
}
/** Deja un vehículo inservible: chapa quemada, piezas por el suelo y nadie herido dentro. */
function destroza(g: Game, v: Vehicle, dx: number, dz: number) {
  const l = g.life
  if (l.linea.includes(v) || restos.some(r => r.v === v)) return
  if (v.jinete || l.cars.find(c => c.v === v)?.rider) motorista(g, v, { dir: [dx, dz], v: 6 })
  l.release(v)
  l.cops = l.cops.filter(c => c.v !== v)
  if (!l.parked.includes(v)) {
    g.extras = g.extras.filter(q => q !== v)
    l.parked.push(v)
  }
  v.conduce(-1)
  v.activate(false)
  v.v = 0
  v.health = 0
  for (const [x, z] of [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ])
    v.hunde(v.x + x, v.z + z * 2, 9)
  v.ex = dx * 6
  v.ez = dz * 6
  v.giro = (Math.random() - 0.5) * 5
  v.root.traverse(o => {
    if (o instanceof THREE.Mesh) o.material = quemado
  })
  salta(g, v.x, v.y + 0.8, v.z, 14, v.color, 6)
  restos.push({ v, t: 60 })
  g.state.addWanted(1)
}
export function explota(g: Game, x: number, y: number, z: number) {
  g.chispa.burst(x, y + 0.4, z, 70, 9, '#ffb347')
  g.fire.burst(x, y + 0.6, z, 26, 6, '#ff7a2e')
  g.audio.play('disparo', 1)
  g.audio.play('crash', 0.8)
  navigator.vibrate?.(50)
  const m = new THREE.Mesh(
    bola,
    new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }),
  )
  m.position.set(x, y + 0.5, z)
  g.scene.add(m)
  ondas.push({ m, t: 0 })
  for (const v of [...g.life.all(), ...g.extras]) {
    const dx = v.x - x,
      dz = v.z - z,
      d = Math.hypot(dx, dz) || 1
    if (v !== g.car && v !== g.mine && v !== g.dos && d < RADIO + v.m.len * 0.25 && Math.abs(v.y - y) < 4) destroza(g, v, dx / d, dz / d)
  }
  for (const p of personas(g)) {
    const dx = p.x - x,
      dz = p.z - z,
      d = Math.hypot(dx, dz) || 1
    if (d < RADIO && Math.abs(p.y - y) < 4) {
      tumba(g, p, (dx / d) * 6, (dz / d) * 6, d < 2)
      g.state.addWanted(1)
    }
  }
  for (const r of g.map.sueltos(x, z, 2.6, y)) {
    g.ext.arrasa(r, y)
    salta(g, x, y + 0.5, z, 6, '#8d9396', 5)
  }
  espanta(g, 40)
  if (g.limits.toca(x, z, 5)) rompe(g, x, z)
}
function rompe(g: Game, x: number, z: number) {
  if (fin > 0) return
  g.limits.rompe(x, z, 9)
  salta(g, x, g.map.terrain(x, z) + 1, z, 20, '#b9bec2', 7)
  g.audio.play('crash', 1)
  fin = 1.6
}
function rayo(g: Game) {
  const s = Math.sin(g.camYaw),
    c = Math.cos(g.camYaw),
    oy = g.y + 1.45,
    blanco = [...g.life.all(), ...g.extras]
      .filter(v => v !== g.mine && v !== g.dos && !g.life.linea.includes(v) && !restos.some(r => r.v === v))
      .map(v => {
        const dx = v.x - g.x,
          dz = v.z - g.z,
          d = Math.hypot(dx, dz)
        return { v, d, k: (dx * s + dz * c) / (d || 1) }
      })
      .filter(q => q.d < ALCANCE && q.d > 2 && q.k > 0.985)
      .sort((a, b) => a.d - b.d)[0]
  let dx = s,
    dz = c,
    dy = -Math.sin(g.camPitch - 0.16)
  if (blanco) {
    const v = blanco.v
    dx = (v.x - g.x) / blanco.d
    dz = (v.z - g.z) / blanco.d
    dy = (v.y + 0.6 - oy) / blanco.d
  }
  g.yaw = Math.atan2(dx, dz)
  let r = 1.5
  const T = blanco ? blanco.d - 1 : ALCANCE
  for (; r < T; r += 0.45) {
    const x = g.x + dx * r,
      z = g.z + dz * r,
      y = oy + dy * r
    if (g.map.terrain(x, z) > y || g.map.blocked(x, z, 0.05, y) || g.limits.toca(x, z, 0.4)) break
  }
  const X = g.x + dx * r,
    Y = Math.max(g.map.terrain(g.x + dx * r, g.z + dz * r), oy + dy * r),
    Z = g.z + dz * r
  for (const e of [-1, 1])
    trazo(
      g,
      new THREE.Vector3(g.x + dx * 0.5 + dz * e * 0.24, g.y + 1.2, g.z + dz * 0.5 - dx * e * 0.24),
      new THREE.Vector3(X, Y + 0.3, Z),
      '#ffcf5a',
      0.13,
    )
  g.gesto = { pose: 'apunta', hasta: g.time + 0.4 }
  explota(g, X, Y, Z)
}
export const armadura: Modulo = {
  calle(g, pon) {
    if (!sitio || g.inmune || fin) return
    const [x, z] = P(-0.55, 0.6)
    if (Math.hypot(g.x - x, g.z - z) > 1.9) return
    if (sitio.abre < 1)
      pon('Levantar la persiana', 8, () => {
        sitio!.abre = 1
        g.audio.play('ratchet')
      })
    else if (sitio.persiana.scale.y < 0.2)
      pon('Mirar la armadura', 8, async () => {
        const i = await g.ui.card(
          g.state.d.armadura ? 'La armadura' : 'Esto no es un coche viejo',
          'Detrás de los tablones hay una armadura, con la luz encendida. Nadie sabe quién la dejó aquí.\nLanza rayos, vuela unos metros, corre como un coche y nada le hace daño. Los edificios aguantan; lo demás, no.',
          [{ t: 'Ponerse la armadura', main: true }],
          { close: 'Dejarla' },
        )
        if (!i) viste(g, true)
      })
  },
  update(g, dt) {
    if (sitio) sitio.traje.visible = !g.inmune && Math.hypot(GARAJE.x - g.x, GARAJE.z - g.z) < 60
    if (!sitio) {
      if (g.time < 1 || g.mode === 'home') return
      monta(g)
    }
    const q = sitio!,
      k = q.abre ? 0.1 : 0.52
    q.persiana.scale.y += (k - q.persiana.scale.y) * Math.min(1, dt * 2.2)
    for (const o of ondas) {
      o.t += dt
      o.m.scale.setScalar(0.6 + o.t * 11)
      ;(o.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 - o.t * 2.6)
    }
    for (const o of ondas.filter(o => o.t > 0.35)) {
      o.m.removeFromParent()
      ;(o.m.material as THREE.Material).dispose()
    }
    ondas = ondas.filter(o => o.t <= 0.35)
    for (const r of restos) {
      r.t -= dt
      if (r.t < 57 && r.t > 0 && Math.random() < dt * 3 && Math.hypot(r.v.x - g.x, r.v.z - g.z) < 50)
        g.chispa.burst(r.v.x, r.v.y + 1, r.v.z, 2, 1.2, '#ff8b3d')
      if (r.t <= 0) {
        g.life.parked = g.life.parked.filter(v => v !== r.v)
        r.v.root.removeFromParent()
      }
    }
    restos = restos.filter(r => r.t > 0)
    if (fin > 0 && (fin -= dt) <= 0) {
      fin = 0
      const s = g.state
      s.d.truco = true
      vuela = turbo = dispara = false
      void pantallaFinal(g, true).then(() => {
        const p = g.map.place('lacova'),
          t = g.free(p.x + p.nx * 5, p.z + p.nz * 5)
        g.x = t[0]
        g.z = t[1]
        g.y = g.map.ground(t[0], t[1], 1e4)
        g.vy = 0
        g.save()
      })
    }
    if (!g.inmune) return
    if (g.mode === 'drive' || g.room) {
      if (mandos) mandos.hidden = true
      g.brio = 0
      return
    }
    mandos!.hidden = false
    const K = g.input.keys,
      sube = (vuela || K.has('KeyF')) && carga > 0 && g.mode === 'walk' && !g.swim,
      corre = turbo || K.has('KeyT'),
      suelo = g.map.ground(g.x, g.z, g.y),
      alto = g.y - suelo
    carga = energia(carga, dt, sube, !g.air)
    medidor.value = carga
    g.brio = corre ? 3.4 : 2.2
    g.input.corre = true
    g.input.take('use')
    if (sube) {
      g.air = true
      g.vy = alto > TECHO ? 0 : Math.min(8, Math.max(g.vy, 0) + 46 * dt)
    } else if (g.air && g.vy < -7) g.vy = -7
    // sobre un tejado se queda de pie en vez de caer dentro
    if (g.air && !sube && g.vy <= 0 && g.map.blocked(g.x, g.z, 0.2, g.y - 0.5) && !g.map.blocked(g.x, g.z, 0.2, g.y + 0.35)) {
      g.vy = 19 * dt
      carga = energia(carga, dt, false, true)
    }
    if (!llamas) {
      const G = new Geo()
      for (const e of [-1, 1])
        G.add(new THREE.ConeGeometry(0.055, 0.6, 10).rotateX(Math.PI), '#ffcf5a', new THREE.Matrix4().setPosition(e * 0.13, 0.82, -0.24))
      llamas = new THREE.Mesh(G.build(), brillo)
    }
    if (llamas.parent !== g.me.root) g.me.root.add(llamas)
    llamas.visible = sube
    if (sube) {
      llamas.scale.y = 1 + Math.sin(g.time * 50) * 0.2
      if (Math.random() < dt * 14) g.chispa.burst(g.x, g.y + 0.5, g.z, 2, 2, '#ffcf5a')
    }
    if ((espera -= dt) <= 0 && (dispara || K.has('KeyR')) && g.mode === 'walk' && !g.ui.open && !fin) {
      espera = 0.34
      rayo(g)
    }
    if (g.mode === 'walk' && g.speed > 7) {
      const s = Math.sin(g.yaw),
        c = Math.cos(g.yaw)
      for (const v of [...g.life.all(), ...g.extras])
        if (
          v !== g.mine &&
          v !== g.dos &&
          Math.abs(v.y - g.y) < 1.5 &&
          Math.hypot(v.x - g.x - s, v.z - g.z - c) < v.m.len * 0.5 &&
          !restos.some(r => r.v === v) &&
          !g.life.linea.includes(v)
        ) {
          explota(g, v.x, v.y, v.z)
          break
        }
      for (const r of g.map.sueltos(g.x + s * 0.8, g.z + c * 0.8, 0.7, g.y)) {
        g.ext.arrasa(r, g.y)
        salta(g, g.x + s, g.y + 0.6, g.z + c, 8, '#8d9396', 6)
        g.audio.play('crash', 0.5)
      }
    }
    if (g.mode === 'walk' && !fin && g.limits.toca(g.x, g.z, 1.6)) rompe(g, g.x, g.z)
    if (g.time > avisado && !g.state.d.truco && !g.map.inside(g.x, g.z, 70) && !fin) {
      avisado = g.time + 90
      g.ui.toast('Esa valla no parece tan fuerte…')
    }
  },
}
