/** Personas realistas (Microsoft Rocketbox, MIT): carga, animaciones capturadas y poses propias trasladadas a su esqueleto. */
import * as THREE from 'three'
import {
  avatarUrl,
  loadAvatar,
  loadClipSet,
  clipSetUrl,
  clipSkeletonFor,
  clipInfo,
  attachToHand,
  AvatarAnimator,
  type Avatar as Rocket,
  type ClipSet,
  type ClipSkeleton,
} from 'rocketbox-threejs'
import { Avatar, Look, Pose, PRESETS, Rig, randomLook } from './avatar'
import { Geo, flat, nivel } from '../world/geo'
import { monta } from './ik'
import type { Apoyo } from '../vehicles/bikes'
import { chapa } from '../vehicles/cars'
import { LEJOS, aligera, eligeVersion, entera, preparaLigera } from './ligera'
import { HUESOS, brillo, pieza } from './coraza'
import type { Cuerpo } from '../systems/busqueda'
import { conMascaras, loadMedidas, prestaPelo, tienePiezas, vestir } from './wardrobe'

export type Kind = 'adult' | 'kid' | 'police' | 'waiter' | 'cook' | 'pharm' | 'worker' | 'courier' | 'gardener'
const n2 = (p: string, l: number[]) => l.map(i => `${p}_${String(i).padStart(2, '0')}`)
const CAST: Record<Kind, string[]> = {
  adult: [
    ...n2('Female_Adult', [1, 2, 3, 5, 6, 7, 8, 9, 11, 12, 14, 15, 17]),
    ...n2('Male_Adult', [1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 17]),
  ],
  kid: ['Female_Child_01', 'Male_Child_01', 'Male_Child_02'],
  police: ['Police_Male_03', 'Security_Male_01'],
  waiter: ['Business_Male_07'],
  cook: ['Chef_Female_01'],
  pharm: ['Medical_Female_02'],
  worker: ['Construction_Male_07', 'Construction_Male_08'],
  courier: ['Delivery_Male_01'],
  gardener: ['Gardener_Male_01'],
}
/** Protagonistas realistas que ofrece el creador. */
export const HEROES: [string, string][] = [
  ['Jordi', 'Male_Adult_05'],
  ['Montse', 'Female_Adult_08'],
  ['Paco', 'Male_Adult_03'],
  ['Aina', 'Female_Adult_12'],
  ['Marc', 'Male_Adult_01'],
  ['Mercè', 'Female_Adult_09'],
  ['Andreu', 'Male_Adult_13'],
  ['Laia', 'Female_Adult_01'],
]
export const heroLook = (i: number): Look => ({ ...PRESETS[i], name: HEROES[i][0], real: HEROES[i][1] })
const BASE = './people/',
  pool = new Map<string, Rocket>(),
  sets = new Map<ClipSkeleton, ClipSet>(),
  use = new Map<string, number>(),
  /** Figuras que ya no lleva nadie, de la más antigua a la más reciente. */ ociosas = new Set<string>(),
  /** Cuántas de ellas se quedan en la memoria gráfica, por si vuelven. */ GUARDA = 6
export const eye = new THREE.Vector3()
let simplificador: Promise<void> | null = null
/** Descargas en curso: pedir dos veces la misma figura la dejaría repetida en la memoria. */
const viene = new Map<string, Promise<void>>()
function one(id: string) {
  let q = viene.get(id)
  if (!q) {
    q = trae(id)
    viene.set(id, q)
    // si falla, se puede volver a intentar
    q.catch(() => viene.delete(id))
  }
  return q
}
async function trae(id: string) {
  const a = await loadAvatar({ id, lod: 'low', baseUrl: BASE }, { castShadow: true, receiveShadow: true })
  await (simplificador ??= preparaLigera())
  for (const m of a.skinnedMeshes) {
    aligera(m.geometry)
    // pelo y pestañas: basta una pasada para las dos caras
    for (const t of [m.material].flat()) t.forceSinglePass = true
  }
  pool.set(id, a)
}
function ocupa(id: string, n: number) {
  use.set(id, (use.get(id) ?? 0) + n)
  ociosas.delete(id)
}
/** Cuarenta figuras a la vez en la memoria gráfica son unos 170 MB. Lo que se libera vuelve a subir solo si se dibuja. */
function suelta(id: string, n: number) {
  const q = (use.get(id) ?? n) - n
  use.set(id, q)
  if (q > 0) return
  ociosas.add(id)
  if (ociosas.size <= GUARDA) return
  const [vieja] = ociosas
  ociosas.delete(vieja)
  for (const m of pool.get(vieja)?.skinnedMeshes ?? []) {
    m.geometry.dispose()
    for (const t of [m.material].flat())
      for (const v of Object.values(t)) if ((v as THREE.Texture | null)?.isTexture) (v as THREE.Texture).dispose()
  }
}
/** Deja en la caché del navegador lo que pedirá `loadPeople`, sin descomprimirlo todavía. */
export function adelanta(l: Look = heroLook(0)) {
  const L = alDia(l),
    caras = [...new Set([L.real, L.ropa])].filter(Boolean).map(id => avatarUrl({ id: id!, lod: 'low', baseUrl: BASE }))
  for (const u of [clipSetUrl('female', BASE), clipSetUrl('male', BASE), ...caras])
    void fetch(u, { priority: 'low' })
      .then(r => r.arrayBuffer())
      .catch(() => {})
}
/** Llegan con la portada ya en pantalla. `prota`: animaciones y quien se va a ver primero; `todos`: además, los demás protagonistas,
 * que son también los primeros vecinos. El resto del reparto viene después, de uno en uno. */
export function loadPeople(l: Look = heroLook(0)) {
  const prota = (async () => {
      const L = alDia(l)
      await Promise.all([
        ...(['female', 'male'] as ClipSkeleton[]).map(async s => {
          sets.set(s, await loadClipSet(clipSetUrl(s, BASE)))
        }),
        loadMedidas().catch(() => {}),
        prepara(L),
      ])
    })(),
    todos = prota
      .then(async () => {
        const cola = HEROES.map(h => h[1])
        // de dos en dos: descomprimirlos a la vez pararía la portada
        await Promise.all(
          [0, 1].map(async () => {
            for (let id = cola.shift(); id; id = cola.shift()) await one(id)
          }),
        )
        void resto()
      })
      .catch(e => {
        // sin ellas se juega con las figuras dibujadas
        console.warn('Personas realistas no disponibles', e)
        sets.clear()
      })
  return { prota: prota.catch(() => {}), todos }
}
async function resto() {
  for (const id of [
    ...CAST.kid,
    ...CAST.police,
    ...CAST.waiter,
    ...CAST.adult,
    ...CAST.cook,
    ...CAST.pharm,
    ...CAST.worker,
    ...CAST.courier,
    ...CAST.gardener,
  ]) {
    try {
      await one(id)
    } catch {
      /* se queda con los ya cargados */
    }
    await new Promise(r => setTimeout(r, 120))
  }
}
export const loaded = () => pool.size
/** Descarga lo que necesita un aspecto (cabeza, ropa y máscaras). */
export async function prepara(l: Look) {
  const c = l.real ?? HEROES[0][1],
    r = l.ropa ?? c,
    p = prestaPelo(l) || c
  await Promise.all([one(c), one(r), one(p), conMascaras(c, r, p)])
}
/** Las partidas antiguas guardaban personajes ilustrados: pasan a una persona realista con su mismo nombre. */
export const alDia = (l: Look): Look => (l.real ? l : { ...heroLook(0), name: l.name })
const PROC = new Set<Pose>([
  'run',
  'swim',
  'drive',
  'jump',
  'throw',
  'fish',
  'dance',
  'cycle',
  'moto',
  'patin',
  'caido',
  'apunta',
  'fusil',
  'golpea',
  'coge',
  'tensa',
  'lanza',
  'barre',
  'riega',
])
// hueso, articulación del muñeco que lo guía y dirección que debe quedar vertical en reposo
const MAP: [string, number, string?][] = [
  ['Pelvis', 0],
  ['Spine', 1],
  ['Head', 2],
  ['L_UpperArm', 3, 'L_Forearm'],
  ['L_Forearm', 4, 'L_Hand'],
  ['R_UpperArm', 5, 'R_Forearm'],
  ['R_Forearm', 6, 'R_Hand'],
  ['L_Thigh', 7],
  ['L_Calf', 8],
  ['R_Thigh', 9],
  ['R_Calf', 10],
]
const PARENT = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9],
  Q = () => new THREE.Quaternion(),
  tq = Q(),
  te = new THREE.Euler(),
  W = PARENT.map(Q),
  DOWN = new THREE.Vector3(0, -1, 0)
const short = (n: string) => n.replace(/^Bip01[ _]?/, '').replace(/ /g, '_')
let cupG: THREE.BufferGeometry, phoneG: THREE.BufferGeometry
const cup = () => {
  if (!cupG) {
    const g = new Geo()
    g.cyl(0.035, 0.028, 0.11, 0, 0, 0, '#d9a441', 10)
    g.cyl(0.036, 0.036, 0.02, 0, 0.06, 0, '#f4efe2', 10)
    cupG = g.build()
  }
  return new THREE.Mesh(cupG, flat)
}
const phone = () => {
  if (!phoneG) {
    const g = new Geo()
    g.box(0.07, 0.145, 0.009, 0, 0, 0, '#17181a')
    phoneG = g.build()
  }
  return new THREE.Mesh(phoneG, flat)
}

const enManos = new Map<string, THREE.BufferGeometry>()
/** Botellín sin marca o cigarrillo, para quien pasa la tarde en la puerta del bar. */
const objeto = (k: 'botella' | 'cigarro') => {
  let q = enManos.get(k)
  if (!q) {
    const g = new Geo()
    if (k === 'botella') {
      const V = '#5a3216'
      g.cyl(0.03, 0.03, 0.12, 0, 0, 0, V, 14)
      g.cyl(0.013, 0.03, 0.045, 0, 0.082, 0, V, 14)
      g.cyl(0.012, 0.013, 0.055, 0, 0.13, 0, V, 12)
      g.cyl(0.0145, 0.0145, 0.01, 0, 0.158, 0, '#3f2310', 12)
      g.cyl(0.0305, 0.0305, 0.055, 0, 0.004, 0, '#e6dcc0', 14)
    } else {
      g.cyl(0.0042, 0.0042, 0.05, 0, 0.018, 0.028, '#f1eee6', 8, 0, Math.PI / 2)
      g.cyl(0.0043, 0.0043, 0.02, 0, 0.018, -0.006, '#c98f4e', 8, 0, Math.PI / 2)
      g.cyl(0.0044, 0.0036, 0.008, 0, 0.018, 0.057, '#e0562a', 8, 0, Math.PI / 2)
    }
    enManos.set(k, (q = g.build()))
  }
  return new THREE.Mesh(q, flat)
}
const CASCOS = new Map<string, THREE.BufferGeometry>()
export class Person {
  root = new THREE.Group()
  /** Lo que lleva en la mano derecha mientras charla o bebe. */ enMano?: 'botella' | 'cigarro'
  /** Metros a los que pasa a la versión sencilla, si forma parte de un grupo grande. */ cerca: number | undefined = undefined
  pose: Pose = 'idle'
  tilt = 0
  apoyo: Apoyo | null = null
  private montado = false
  private pies = new Map<string, THREE.Quaternion>()
  private dedos = new Map<string, THREE.Quaternion>()
  private casq: THREE.Mesh | null = null
  private a: Rocket
  private an: AvatarAnimator
  private set: ClipSet
  private bones = new Map<string, THREE.Object3D>()
  private order: { b: THREE.Object3D; j: number; world: THREE.Quaternion; local: THREE.Quaternion; fix: THREE.Quaternion }[] = []
  private all: [THREE.Object3D, THREE.Quaternion][] = []
  rig = new Rig()
  private hip = 0
  private hipY = 0
  private now = ''
  private proc = false
  private t = Math.random() * 60
  private carry: THREE.Object3D | null = null
  private off: (() => void) | null = null
  private skip = 0
  private lejos = false
  private mano: THREE.Object3D | null = null
  /** Pelo y pestañas de quien lleva casco: de lejos no se ven. */
  private bajoCasco: THREE.Mesh[] = []
  private v = new THREE.Vector3()
  private base = Q()
  private trash: { dispose(): void }[] = []
  private cara: string
  private pelo: string
  constructor(
    readonly id: string,
    public seed = Math.random(),
    scale = 1,
    private hero = false,
    look?: Look,
  ) {
    ocupa(id, hero ? 3 : 1)
    // la cabeza puede ser de otra figura
    this.cara = look?.real && look.real !== id && pool.has(look.real) ? look.real : ''
    if (this.cara) ocupa(this.cara, 1)
    this.pelo = pool.has(prestaPelo(look)) ? prestaPelo(look) : ''
    if (this.pelo) ocupa(this.pelo, 1)
    const src = pool.get(id)!
    this.a = src.clone()
    this.root.add(this.a.scene)
    this.a.scene.scale.multiplyScalar(scale)
    this.set = sets.get(clipSkeletonFor(this.a) ?? (/Female/.test(id) ? 'female' : 'male'))!
    this.an = new AvatarAnimator(this.a, { inPlace: true, fade: 0.25, warnUnmatched: false })
    this.root.updateMatrixWorld(true)
    this.root.traverse(o => {
      if ((o as THREE.Bone).isBone) {
        this.bones.set(short(o.name), o)
        this.all.push([o, o.quaternion.clone()])
        const k = short(o.name)
        if (/Finger[1-4]/.test(k)) this.dedos.set(k, o.quaternion.clone())
        if (/^[LR]_Foot$/.test(k)) this.pies.set(k, o.getWorldQuaternion(new THREE.Quaternion()))
      }
    })
    const world = (o: THREE.Object3D) => {
      o.getWorldQuaternion(tq)
      return tq.clone()
    }
    const guide = new Map(MAP.map(m => [m[0], m])),
      walk = (o: THREE.Object3D) => {
        const k = short(o.name),
          m = guide.get(k)
        if (/^(Pelvis|Spine\d?|Neck|Head|[LR]_(Clavicle|UpperArm|Forearm|Thigh|Calf))$/.test(k)) {
          const w = world(o),
            fix = Q()
          if (m?.[2]) {
            const c = this.bones.get(m[2])
            if (c)
              fix.setFromUnitVectors(c.getWorldPosition(new THREE.Vector3()).sub(o.getWorldPosition(new THREE.Vector3())).normalize(), DOWN)
          }
          this.order.push({ b: o, j: m ? m[1] : -1, world: w, local: o.quaternion.clone(), fix })
        }
        for (const c of o.children) walk(c)
      }
    walk(this.a.scene)
    if (look) {
      const w = new Map(this.order.map(o => [o.b, o.world]))
      this.trash = vestir(
        this.a,
        id,
        look,
        look.real && look.real !== id ? (pool.get(look.real) ?? null) : null,
        this.bones,
        b => w.get(b) ?? world(b),
        this.pelo ? pool.get(this.pelo)! : null,
      )
    }
    this.root.traverse(o => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) eligeVersion(o as THREE.SkinnedMesh, () => this.lejos, this.hero)
    })
    const p = this.bones.get('Pelvis')!
    this.hip = p.getWorldPosition(this.v).y / scale
    this.hipY = p.position.y
    p.parent!.getWorldQuaternion(this.base)
    this.play('idle', 0)
  }
  /** Lleva un objeto en la mano derecha, siempre vertical. */
  hold(o: THREE.Object3D | null) {
    this.carry?.removeFromParent()
    this.carry = o
    if (o) this.root.add(o)
  }
  /** Casco integral abierto para la moto o ventilado para la bici y el patinete. */
  casco(t: 'moto' | 'bici' | 'militar' | null, color: string) {
    this.casq?.removeFromParent()
    this.casq = null
    for (const m of this.bajoCasco) m.visible = true
    this.bajoCasco = []
    const b = this.bones.get('Head')
    if (!b || !t) return
    const k = t + color
    let geo = CASCOS.get(k)
    if (!geo) {
      const g = new Geo(),
        add = (l: number, q: THREE.BufferGeometry, c: string, m?: THREE.Matrix4) => {
          g.layer = l
          g.add(q, c, m)
        },
        S = (r: number, a: number, z: number) =>
          new THREE.SphereGeometry(r, 24, 14, 0, Math.PI * 2, 0, a).scale(0.93, 1, 1.12).translate(0, 0, z)
      if (t === 'militar') {
        add(2, S(0.152, 1.5, -0.004), color, new THREE.Matrix4().makeRotationX(-0.12).setPosition(0, 0.095, 0.006))
        add(
          2,
          new THREE.TorusGeometry(0.15, 0.009, 5, 22).rotateX(Math.PI / 2).scale(0.93, 1, 1.12),
          '#363d29',
          new THREE.Matrix4().makeRotationX(-0.12).setPosition(0, 0.106, 0.002),
        )
      } else if (t === 'moto') {
        add(1, S(0.152, 1.92, -0.008), color, new THREE.Matrix4().makeRotationX(-0.62).setPosition(0, 0.085, 0.008))
        add(1, S(0.1535, 0.42, -0.008), '#c1272d', new THREE.Matrix4().makeRotationX(-0.62).setPosition(0, 0.085, 0.008))
        add(
          4,
          new THREE.SphereGeometry(0.16, 24, 8, 0.3, 2.54, 0.72, 0.5).scale(0.95, 1, 1.12),
          '#20303a',
          new THREE.Matrix4().setPosition(0, 0.085, 0.004),
        )
      } else {
        add(1, S(0.146, 1.38, 0), color, new THREE.Matrix4().makeRotationX(-0.16).setPosition(0, 0.098, 0.008))
        for (const s of [-2, -1, 0, 1, 2])
          add(
            2,
            new THREE.TorusGeometry(0.139, 0.012, 5, 14, 1.75)
              .rotateZ(0.7)
              .rotateY(Math.PI / 2)
              .scale(1, 1, 1.12),
            '#22262a',
            new THREE.Matrix4().makeRotationZ(s * 0.3).setPosition(0, 0.098, 0.006),
          )
      }
      CASCOS.set(k, (geo = g.build()))
    }
    const w = this.order.find(o => o.b === b)!.world,
      m = (this.casq = new THREE.Mesh(geo, chapa))
    m.quaternion.copy(w).invert()
    m.castShadow = true
    b.add(m)
    if (!this.hero) this.bajoCasco = this.a.skinnedMeshes.filter(q => q.visible && /opacity/.test((q.material as THREE.Material).name))
  }
  /** Chaleco con portacargadores vacíos, sobre el pecho. */
  chaleco(color: string) {
    const b = this.bones.get('Spine2') ?? this.bones.get('Spine1'),
      o = this.order.find(q => q.b === b)
    if (!o) return
    let q = CASCOS.get('chaleco' + color)
    if (!q) {
      const g = new Geo()
      g.layer = 2
      g.add(
        new THREE.CylinderGeometry(0.195, 0.19, 0.36, 18, 1, true).scale(1, 1, 0.78),
        color,
        new THREE.Matrix4().setPosition(0, -0.05, 0.01),
      )
      for (const x of [-0.11, 0, 0.11]) g.box(0.085, 0.13, 0.045, x, -0.13, 0.165, '#3a412c')
      g.box(0.24, 0.25, 0.09, 0, -0.02, -0.16, '#3a412c')
      for (const x of [-0.12, 0.12]) g.box(0.06, 0.025, 0.25, x, 0.13, 0.01, color, 0, 0, 0, x * 1.4)
      CASCOS.set('chaleco' + color, (q = g.build()))
    }
    const m = new THREE.Mesh(q, chapa)
    m.quaternion.copy(o.world).invert()
    m.castShadow = true
    o.b.add(m)
  }
  private placas: THREE.Mesh[] = []
  /** Armadura completa, pieza a pieza, sobre los huesos. */
  coraza(on: boolean) {
    for (const m of this.placas) {
      m.removeFromParent()
      m.geometry.dispose()
    }
    this.placas = []
    if (!on) return
    for (const h of Object.keys(HUESOS)) {
      const o = this.order.find(q => q.b === this.bones.get(h))
      if (!o) continue
      const [g, l] = pieza(h)
      for (const [q, t] of [
        [g, chapa],
        [l, brillo],
      ] as const)
        if (q) {
          const m = new THREE.Mesh(q, t)
          m.quaternion.copy(o.fix).multiply(o.world).invert()
          m.castShadow = t === chapa
          o.b.add(m)
          this.placas.push(m)
        }
    }
  }
  dispose() {
    this.coraza(false)
    suelta(this.id, this.hero ? 3 : 1)
    if (this.cara) suelta(this.cara, 1)
    if (this.pelo) suelta(this.pelo, 1)
    this.off?.()
    this.an.dispose()
    this.trash.forEach(t => t.dispose())
    this.a.dispose()
    this.root.removeFromParent()
  }
  private play(name: string, fade = 0.25) {
    if (this.now === name && !this.proc) return
    const c = this.set.clipFor(name, this.a)
    if (!c) return
    this.now = name
    this.proc = false
    this.off?.()
    this.off = null
    const act = this.an.play(c, { fade, inPlace: true, loop: true })
    if (!['walk', 'wave', 'knock_door'].includes(name)) act.time = this.rnd() * c.duration
    const h = this.enMano ? objeto(this.enMano) : name === 'drink' ? cup() : name === 'phone_text' ? phone() : null
    this.mano = h
    if (h) this.off = attachToHand(this.a, h, 'right', name === 'phone_text' ? 'phone_screen' : 'cup')
  }
  private rnd() {
    return (this.seed * 7919 + this.t) % 1
  }
  update(dt: number, speed = 0) {
    this.t += dt
    const e = this.root.matrixWorld.elements,
      d = Math.hypot(e[12] - eye.x, e[14] - eye.z)
    const L = nivel.q > 1 ? LEJOS[2] : (this.cerca ?? LEJOS[nivel.q])
    this.lejos = !this.hero && d > (this.lejos ? L - 3 : L)
    if (this.mano) this.mano.visible = d < (this.enMano === 'cigarro' ? 8 : 40)
    for (const m of this.bajoCasco) m.visible = d < 50
    this.skip += dt
    if (!this.hero && d > 28 && this.skip < (d > 80 ? 0.2 : d > 55 ? 0.09 : 0.045)) return
    dt = this.skip
    this.skip = 0
    const near = this.hero || d < 26
    const M = this.a.skinnedMeshes,
      // en un grupo grande solo da sombra el cuerpo: pelo y cabeza apenas cambian la mancha
      minimo = this.cerca === undefined ? 1800 : Math.max(1800, ...M.map(m => entera(m.geometry) - 1))
    for (const m of M) {
      // las tiras transparentes de pelo y pestañas no se distinguen a esa distancia
      if (this.cerca !== undefined && (m.material as THREE.Material).transparent) m.visible = !this.lejos || nivel.q > 1
      m.castShadow = near && (this.hero || nivel.q > 1 || entera(m.geometry) > minimo)
    }
    let p = this.pose
    if (p === 'walk' && speed > 2.6) p = 'run'
    if (!this.apoyo && this.montado) {
      this.montado = false
      this.a.scene.position.set(0, 0, 0)
      this.rig.torso = 0
      for (const [n, q] of this.dedos) this.bones.get(n)!.quaternion.copy(q)
      for (const [b, q] of this.all) b.quaternion.copy(q)
    }
    if (PROC.has(p)) {
      this.rig.torso = this.apoyo?.torso ?? 0
      this.pro(dt, p, speed)
      if (this.apoyo && this.bones.has('L_Foot')) {
        this.montado = true
        monta(this.root, this.a.scene, this.bones, this.pies, this.dedos, this.apoyo)
      }
    } else {
      if (this.proc) {
        this.proc = false
        this.now = ''
        for (const [b, q] of this.all) b.quaternion.copy(q)
        this.bones.get('Pelvis')!.position.y = this.hipY
        for (const m of this.a.skinnedMeshes) m.frustumCulled = true
      }
      const k =
        p === 'walk'
          ? 'walk'
          : p === 'sit'
            ? 'sit_chair_idle'
            : p === 'talk'
              ? Math.floor(this.t / 9 + this.seed * 2) % 2 && !this.hero
                ? 'listen'
                : 'talk'
              : p === 'drink'
                ? 'drink'
                : p === 'wave'
                  ? 'wave'
                  : p === 'knock'
                    ? 'knock_door'
                    : this.hero
                      ? 'idle'
                      : ['idle', 'idle_look_around', 'phone_text', 'idle_breathe'][Math.floor(this.seed * 97) % 4]
      this.play(k)
      const c = this.an.current
      if (c)
        c.timeScale =
          p === 'walk'
            ? Math.max(0.4, speed) / (clipInfo(this.set.get('walk')!)?.speed ?? 1.1) / this.a.scene.scale.x
            : p === 'knock'
              ? 2
              : 1
      this.an.update(dt)
      if (this.tilt) this.a.scene.rotation.z = Math.sin(this.t * 1.7) * this.tilt * 0.09
      else this.a.scene.rotation.z = 0
    }
    if (this.carry) {
      const h = this.bones.get('R_Hand')!
      this.root.updateWorldMatrix(true, false)
      h.updateWorldMatrix(true, false)
      this.root.worldToLocal(h.getWorldPosition(this.v))
      if (this.carry.userData.arma) {
        const b = p !== 'apunta' && p !== 'fusil' && p !== 'tensa'
        this.carry.position.set(this.v.x, this.v.y - 0.05, this.v.z + 0.03)
        this.carry.rotation.set(p === 'golpea' ? -1.1 + Math.sin(this.rig.t * 16) * 1.1 : b ? 1.15 : 0, 0, 0)
      } else this.carry.position.set(this.v.x, this.v.y + 0.28, this.v.z)
    }
  }
  /** Traslada los ángulos del muñeco a los huesos: orientación global = guía × corrección × reposo. */
  private pro(dt: number, p: Pose, speed: number) {
    if (!this.proc) {
      this.proc = true
      this.now = ''
      this.off?.()
      this.off = null
      this.an.stop(0)
      for (const [b, q] of this.all) b.quaternion.copy(q)
      this.a.scene.rotation.z = 0
      for (const m of this.a.skinnedMeshes) m.frustumCulled = false
      this.rig.snap = true
    }
    const r = this.rig
    r.tilt = this.tilt
    r.step(dt, p, speed)
    for (let i = 0; i < 11; i++) {
      W[i].setFromEuler(te.set(r.cur[i * 3], r.cur[i * 3 + 1], r.cur[i * 3 + 2]))
      if (PARENT[i] >= 0) W[i].premultiply(W[PARENT[i]])
    }
    const acc = new Map<THREE.Object3D, THREE.Quaternion>()
    for (const o of this.order) {
      const par = acc.get(o.b.parent!) ?? (o.b.parent ? this.up(o.b.parent, acc) : this.base),
        w = Q()
      if (o.j >= 0) {
        w.copy(W[o.j]).multiply(o.fix).multiply(o.world)
        o.b.quaternion.copy(par).invert().multiply(w)
      } else {
        o.b.quaternion.copy(o.local)
        w.copy(par).multiply(o.local)
      }
      acc.set(o.b, w)
    }
    const b = this.bones.get('Pelvis')!
    b.position.y = (this.hipY * r.hy) / 0.92
  }
  private up(o: THREE.Object3D, acc: Map<THREE.Object3D, THREE.Quaternion>): THREE.Quaternion {
    if (!(o as THREE.Bone).isBone || short(o.name) === 'Bip01' || o.name === 'Bip01') return this.base
    const w = this.up(o.parent!, acc).clone().multiply(o.quaternion)
    acc.set(o, w)
    return w
  }
}
export type Figure = Avatar | Person
/** Persona del reparto que presta la figura; la gente dibujada no tiene. */
export const quien = (a?: Figure | null) => (a instanceof Person ? a.id : undefined)
/** Crea un vecino del tipo pedido, eligiendo entre quienes menos se repiten en ese momento. Si la persona realista aún no ha llegado, usa otra ya cargada. */
/** Con `sexo`, elige una figura que concuerde, si la hay. */
export function human(kind: Kind, r: () => number, look: Partial<Look> = {}, sexo?: 'Female' | 'Male'): Figure {
  if (sets.size === 2) {
    const L = CAST[kind].filter(i => pool.has(i)),
      T = L.length ? L : kind === 'kid' ? [] : CAST.adult.filter(i => pool.has(i)),
      S = sexo ? T.filter(i => i.includes(`_${sexo}_`) || i.startsWith(`${sexo}_`)) : T,
      A = S.length ? S : T
    if (A.length) {
      const m = Math.min(...A.map(i => use.get(i) ?? 0)),
        B = A.filter(i => (use.get(i) ?? 0) === m),
        p = new Person(B[Math.floor(r() * B.length) % B.length], r(), kind === 'kid' ? 1 : 0.95 + r() * 0.08)
      if (look.hat === 4) p.casco(look.bag === 1 ? 'moto' : 'bici', look.hatColor ?? '#f2efe6')
      return p
    }
  }
  const a = new Avatar({ ...randomLook(r), ...look, ...(kind === 'kid' ? { beard: 0, body: 0.15, height: 0 } : {}) })
  if (kind === 'kid') a.root.scale.setScalar(0.66)
  return a
}
/** Uniformes: gente del reparto con la ropa teñida, gorra o casco y un texto en el pecho. Sin emblemas. */
const UNIFORME: Record<'mossos' | 'ejercito', { quien: string[]; l: Partial<Look> }> = {
  mossos: {
    quien: ['Male_Adult_05', 'Male_Adult_12'],
    l: {
      tinte: { top: '#1d2a55', bottom: '#171d33', shoes: '#15171a' },
      gorro: 1,
      gorroColor: '#171d33',
      marca: { t: 'MOSSOS', c: '#ffffff' },
    },
  },
  ejercito: {
    quien: ['Male_Adult_05', 'Male_Adult_12'],
    l: { tinte: { top: '#5a6040', bottom: '#5a6040', shoes: '#2b241b' }, tejido: { top: 7, bottom: 7 } },
  },
}
const aspecto = (c: 'mossos' | 'ejercito', q: string): Look => ({ ...PRESETS[0], real: q, ropa: q, ...UNIFORME[c].l })
/** Descarga lo que falta para vestir a los agentes. */
export const preparaUniformes = () => Promise.all(UNIFORME.mossos.quien.map(q => prepara(aspecto('mossos', q)))).catch(() => {})
export function uniformado(c: Exclude<Cuerpo, 'police'>): Figure | null {
  const L = sets.size === 2 ? UNIFORME[c].quien.filter(q => pool.has(q) && tienePiezas(aspecto(c, q))) : []
  if (!L.length) {
    void preparaUniformes()
    return null
  }
  const q = L[Math.floor(Math.random() * L.length)],
    p = new Person(q, Math.random(), 0.97 + Math.random() * 0.06, false, aspecto(c, q))
  if (c === 'ejercito') {
    p.casco('militar', '#4d5538')
    p.chaleco('#474e35')
  }
  return p
}
/** Una persona concreta del reparto, siempre la misma. Devuelve null mientras se descarga. */
export function fija(id: string): Figure | null {
  if (sets.size !== 2) return human('adult', Math.random)
  if (!pool.has(id)) {
    void one(id).catch(() => {})
    return null
  }
  return new Person(id, 0.4, 1)
}
/** Persona de aspecto fijo, como quien atiende un bar. Null mientras falte algo: queda pedido. */
export function persona(l: Look, seed = 0.4): Person | null {
  if (sets.size === 2 && pool.has(l.real!) && pool.has(l.ropa ?? l.real!) && tienePiezas(l))
    return new Person(l.ropa ?? l.real!, seed, 0.9 + (l.tall ?? 0.5) * 0.2, false, l)
  void prepara(l).catch(() => {})
  return null
}
/** Protagonista: cambia entre la persona realista y el personaje a medida. */
export class Hero {
  root = new THREE.Group()
  body!: Figure
  private key = ''
  /** Con `pide` en falso solo se pone la figura provisional: las reales se bajan después. */
  constructor(l: Look, pide = true) {
    if (pide) this.setLook(l)
    else this.mount(l, false)
  }
  private turn = 0
  /** Muestra al momento lo que ya esté cargado y completa el resto en cuanto llega. */
  setLook(l: Look) {
    l = alDia(l)
    const n = ++this.turn,
      L = structuredClone(l),
      ready = () => sets.size === 2 && pool.has(L.real!) && pool.has(L.ropa ?? L.real!)
    if (!this.body || ready()) this.mount(L, ready())
    prepara(L)
      .then(() => {
        if (n === this.turn && ready()) this.mount(L, true)
      })
      .catch(e => console.warn('Personaje incompleto', e))
  }
  private mount(l: Look, real: boolean) {
    const key = real ? JSON.stringify({ ...l, name: '' }) + tienePiezas(l) : ''
    if (this.body && key === this.key) return
    const p = this.body?.pose ?? 'idle',
      t = this.body?.tilt ?? 0
    this.body?.dispose()
    this.key = key
    this.body = real ? new Person(l.ropa ?? l.real!, 0.1, 0.9 + (l.tall ?? 0.5) * 0.2, true, l) : new Avatar(l)
    this.body.pose = p
    this.body.tilt = t
    this.root.add(this.body.root)
    if (this.lleva) this.body.hold(this.lleva)
    if (this.blindado) this.coraza(true)
  }
  /** En la vista interior del coche la cámara está donde la cabeza: se encoge para que no estorbe. */
  cabeza(on: boolean) {
    this.body.root.traverse(o => {
      if (/Head$/.test(o.name) && (o as THREE.Bone).isBone) o.scale.setScalar(on ? 1 : 0.001)
    })
  }
  get pose() {
    return this.body.pose
  }
  set pose(p: Pose) {
    this.body.pose = p
  }
  apoyo: Apoyo | null = null
  private lleva: THREE.Object3D | null = null
  /** Objeto en la mano: se conserva al cambiar de ropa. */
  hold(o: THREE.Object3D | null) {
    this.lleva = o
    this.body.hold(o)
  }
  private blindado = false
  coraza(on: boolean) {
    this.blindado = on
    if (this.body instanceof Person) this.body.coraza(on)
  }
  casco(t: 'moto' | 'bici' | null) {
    if (this.body instanceof Person) this.body.casco(t, '#e8e6df')
  }
  set tension(f: number) {
    this.body.rig.tension = f
  }
  get tilt() {
    return this.body.tilt
  }
  set tilt(t: number) {
    this.body.tilt = t
  }
  update(dt: number, speed = 0) {
    this.body.apoyo = this.apoyo
    this.body.update(dt, speed)
  }
}
