/** Helicóptero: modelo, vuelo y aterrizaje. */
import * as THREE from 'three'
import type { Game } from '../game'
import { el, $ } from '../ui/ui'
import { Geo } from '../world/geo'
import { GLASS, METAL, SMOOTH, solid } from '../world/surface'
import { ayuda, mandos, reloj } from './marco'
import { palanca } from './palanca'

const TECHO = 150,
  VEL = 30
export interface Heli {
  grupo: THREE.Group
  rotor: THREE.Object3D
  cola: THREE.Object3D
  gira: number
}
export function modelo(): Heli {
  const G = new Geo(),
    C = '#b3262e',
    B = '#f2efe6',
    grupo = new THREE.Group(),
    pieza = (q: Geo, m: THREE.Material = solid) => {
      const o = new THREE.Mesh(q.build(), m)
      o.castShadow = true
      return o
    },
    el3 = (g: Geo, l: number, c: string, rx: number, ry: number, rz: number, x: number, y: number, z: number, n = 2) => {
      g.layer = l
      g.add(new THREE.SphereGeometry(1, 12 * n, 8 * n).scale(rx, ry, rz), c, new THREE.Matrix4().makeTranslation(x, y, z))
      g.layer = 0
    },
    tubo = (a: number[], b: number[], r0: number, r1: number, c: string, l = METAL) => {
      const A = new THREE.Vector3(...(a as [number, number, number])),
        D = new THREE.Vector3(...(b as [number, number, number])).sub(A)
      G.layer = l
      G.add(
        new THREE.CylinderGeometry(r1, r0, D.length(), 14),
        c,
        new THREE.Matrix4().compose(
          A.clone().addScaledVector(D, 0.5),
          new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.clone().normalize()),
          new THREE.Vector3(1, 1, 1),
        ),
      )
      G.layer = 0
    }
  el3(G, SMOOTH, C, 0.95, 0.82, 1.55, 0, 1.45, -0.35)
  el3(G, SMOOTH, B, 0.9, 0.5, 1.5, 0, 1.12, -0.2)
  el3(G, SMOOTH, C, 0.5, 0.36, 0.95, 0, 2.25, -0.6)
  tubo([0, 1.75, -1.4], [0, 2.05, -5.6], 0.36, 0.15, C, SMOOTH)
  G.layer = SMOOTH
  G.box(0.08, 1.35, 0.75, 0, 2.6, -5.75, C, 0, 0, -0.35)
  G.box(0.07, 0.6, 0.5, 0, 1.75, -5.7, B, 0, 0, 0.3)
  G.box(1.7, 0.06, 0.4, 0, 2, -4.6, B)
  G.layer = 0
  tubo([0, 2.4, -0.35], [0, 3, -0.35], 0.07, 0.06, '#5b6065')
  for (const s of [-1, 1]) {
    tubo([s * 1, 0.1, 1.35], [s * 1, 0.1, -1.7], 0.05, 0.05, '#2b2f33')
    tubo([s * 1, 0.1, 1.35], [s * 1, 0.32, 1.75], 0.05, 0.04, '#2b2f33')
    for (const z of [0.75, -1.05]) tubo([s * 1, 0.1, z], [s * 0.5, 0.8, z], 0.04, 0.04, '#2b2f33')
    G.box(0.02, 0.5, 0.9, s * 0.945, 1.35, -0.6, B)
  }
  // asientos y panel
  for (const s of [-1, 1]) {
    G.box(0.5, 0.12, 0.5, s * 0.34, 1.05, 0.1, '#22262b')
    G.box(0.5, 0.65, 0.1, s * 0.34, 1.4, -0.17, '#22262b')
  }
  G.box(1.1, 0.3, 0.2, 0, 1.15, 0.85, '#1b1e22')
  el3(G, METAL, '#ff5b4a', 0.06, 0.06, 0.06, 0, 3.35, -5.95, 1)
  const V = new Geo()
  el3(V, GLASS, '#8fb4c0', 0.93, 0.8, 1.35, 0, 1.52, 0.28)
  const vidrio = pieza(
    V,
    new THREE.MeshStandardMaterial({
      color: '#9fc6d2',
      transparent: true,
      opacity: 0.32,
      roughness: 0.05,
      metalness: 0.2,
      depthWrite: false,
    }),
  )
  vidrio.renderOrder = 4
  const R = new Geo()
  R.layer = METAL
  for (const a of [0, Math.PI]) {
    R.box(0.26, 0.035, 4.4, Math.sin(a) * 2.3, 0, Math.cos(a) * 2.3, '#2a2d31', a)
  }
  R.cyl(0.14, 0.14, 0.14, 0, 0, 0, '#6d7378', 12)
  const rotor = pieza(R)
  rotor.position.set(0, 3.02, -0.35)
  const K = new Geo()
  K.layer = METAL
  K.box(0.03, 1.5, 0.12, 0, 0, 0, '#2a2d31')
  K.box(0.03, 0.12, 1.5, 0, 0, 0, '#2a2d31')
  const cola = pieza(K)
  cola.position.set(0.16, 2.35, -5.75)
  grupo.add(pieza(G), vidrio, rotor, cola)
  return { grupo, rotor, cola, gira: 0 }
}
const NOMBRE = 'Helicóptero',
  AYUDA =
    'Mantén «Subir» para despegar: el rotor tarda un par de segundos en coger fuerza. La palanca de la izquierda avanza, frena y gira.\nPara aterrizar, busca un sitio llano, frena y mantén «Bajar» con suavidad. Sobre el agua no se puede.\n«Salir» solo funciona con los patines en el suelo. Con teclado: flechas, espacio para subir y G para bajar.'
export async function vuela(g: Game, h: Heli) {
  const R = (g.state.d.record ??= {})
  if (!R.vuelo) {
    if ((await g.ui.card(NOMBRE, AYUDA, [{ t: 'Despegar', main: true }], { close: 'Ahora no' })) < 0) return
    R.vuelo = 1
  }
  const M = mandos(),
    cuadro = reloj(),
    hud = $('#hud'),
    caja = el('div', 'padel vuelo'),
    dato = el('div', 'tanteo'),
    sube = el('button', 'accion'),
    baja = el('button', 'accion b'),
    sal = el('button', 'sec') as HTMLButtonElement,
    zona = palanca(M)
  sube.textContent = 'Subir'
  baja.textContent = 'Bajar'
  sal.textContent = 'Salir'
  sal.onclick = () => M.sal()
  caja.append(dato, zona, baja, sube, ayuda(g, NOMBRE, AYUDA), sal)
  document.body.append(caja)
  M.une(sube, 'a')
  M.une(baja, 'b')
  g.mode = 'busy'
  hud.classList.add('pescando', 'volando')
  g.me.root.visible = false
  g.fondo = 'llobregat'
  const o = h.grupo,
    v = { x: 0, y: 0, z: 0 },
    ojo = new THREE.Vector3(),
    mira = new THREE.Vector3()
  let yaw = o.rotation.y,
    w = 0,
    incl = 0,
    lad = 0,
    aviso = 0,
    fuera = false
  g.audio.play('ratchet')
  const suelo = (x: number, z: number, y: number) => {
    const a = g.map.waterLevelAt(x, z),
      s = g.map.ground(x, z, y + 0.5)
    return a !== null && a > s ? { y: a + 1.6, agua: true } : { y: s, agua: false }
  }
  while (!fuera) {
    const dt = await cuadro(),
      m = M.lee(),
      p = o.position,
      S = suelo(p.x, p.z, p.y),
      alto = p.y - S.y,
      posado = alto < 0.12 && !S.agua
    if (g.ui.open) continue
    h.gira = Math.min(1, h.gira + dt * 0.55)
    aviso -= dt
    if (M.fuera && posado) {
      fuera = true
      break
    }
    sal.disabled = !posado
    const pot = h.gira > 0.8 ? 1 : 0,
      sy = (m.a ? 1 : 0) - (m.b ? 1 : 0)
    v.y += (sy * (sy > 0 ? 9 : 7) * pot - v.y) * Math.min(1, dt * 1.8)
    w += (-m.x * 1.25 * pot * (posado ? 0 : 1) - w) * Math.min(1, dt * 3)
    yaw += w * dt
    const fx = Math.sin(yaw),
      fz = Math.cos(yaw),
      emp = posado ? 0 : m.y * (m.y > 0 ? VEL : VEL * 0.4) * pot
    v.x += (fx * emp - v.x) * Math.min(1, dt * 0.9)
    v.z += (fz * emp - v.z) * Math.min(1, dt * 0.9)
    let nx = p.x + v.x * dt,
      nz = p.z + v.z * dt,
      ny = Math.min(S.y + TECHO, p.y + v.y * dt)
    if (!g.map.inside(nx, nz, 45)) {
      nx = p.x
      nz = p.z
      v.x *= -0.4
      v.z *= -0.4
      if (aviso < 0) {
        aviso = 4
        g.ui.toast('Fin del espacio aéreo de Castellbell')
      }
    }
    if (g.map.blocked(nx, nz, 2.2, ny + 0.3)) {
      if (Math.hypot(v.x, v.z) > 7 && aviso < 1) {
        aviso = 2
        g.audio.play('crash', 0.5)
        g.chispa.burst(p.x, p.y + 1, p.z, 24, 3)
      }
      nx = p.x
      nz = p.z
      v.x *= -0.35
      v.z *= -0.35
      if (g.map.blocked(nx, nz, 2.2, ny + 0.3)) ny = Math.max(p.y, ny)
    }
    const T = suelo(nx, nz, ny)
    if (ny < T.y) {
      ny = T.y
      if (v.y < -4) g.audio.play('golpe', 0.6)
      v.y = Math.max(0, v.y)
      if (T.agua && aviso < 0) {
        aviso = 4
        g.ui.toast('Aquí no se puede aterrizar: hay agua')
      }
    }
    p.set(nx, ny, nz)
    const av = v.x * fx + v.z * fz
    incl += (av * 0.009 - incl) * Math.min(1, dt * 4)
    lad += (w * 0.22 - lad) * Math.min(1, dt * 4)
    o.rotation.set(incl, yaw, -lad, 'YXZ')
    h.rotor.rotation.y += dt * h.gira * 27
    h.cola.rotation.x += dt * h.gira * 38
    g.x = nx
    g.z = nz
    g.y = ny
    g.yaw = g.camYaw = yaw
    const kmh = Math.round(Math.hypot(v.x, v.z) * 3.6)
    dato.innerHTML = `<strong>${kmh} km/h</strong><span>Altura <b>${Math.max(0, Math.round(alto))} m</b></span>`
    g.audio.engine(true, 12 + kmh * 0.05, 0.6, { base: 26, tono: 12, grano: 1.7, marchas: 1 }, 45)
    const vert = innerHeight > innerWidth,
      D = vert ? 15 : 12
    ojo.set(nx - fx * D, Math.max(ny + 5.2, g.map.terrain(nx - fx * D, nz - fz * D) + 1.5), nz - fz * D)
    mira.set(nx + fx * 6, ny + 1.2, nz + fz * 6)
    g.fija = [ojo, mira]
  }
  M.suelta()
  caja.remove()
  g.fondo = null
  g.fija = null
  hud.classList.remove('pescando', 'volando')
  g.audio.engine(false)
  g.me.root.visible = true
  const q = g.free(o.position.x + Math.cos(yaw) * 2.6, o.position.z - Math.sin(yaw) * 2.6)
  g.x = q[0]
  g.z = q[1]
  g.y = g.map.ground(q[0], q[1], o.position.y + 1)
  o.rotation.set(0, yaw, 0)
  g.state.d.heli = [o.position.x, o.position.z, yaw]
  g.mode = 'walk'
  g.me.pose = 'idle'
  g.input.take('action')
  g.save()
}
