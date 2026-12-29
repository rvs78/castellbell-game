/** Vestidor: combina la cabeza de una persona con la ropa de otra, cambia colores por zonas y ajusta altura, complexión y complementos. */
import { aligera, entera } from './ligera'
import * as THREE from 'three'
import type { Avatar as Rocket } from 'rocketbox-threejs'
import type { Look } from './avatar'
import { Geo } from '../world/geo'

export const TEJIDOS = ['Liso', 'Rayas', 'Cuadros', 'Vaquero', 'Punto', 'Lunares', 'Cuero', 'Camuflaje', 'Forro polar']
/** Dibujo de la tela calculado sobre la prenda: `p` y `n` son posición y normal en reposo, así no se deforma al andar. */
const TELA = `float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float rz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float cerca(float v){return 1.-smoothstep(.25,.9,fwidth(v));}
vec3 tela(vec3 c,float t,vec3 p,vec3 n){if(t<.5)return c;vec3 a=abs(n);vec2 q=a.x>max(a.y,a.z)?p.zy:a.y>max(a.x,a.z)?p.xz:p.xy;float l=dot(c,vec3(.2126,.7152,.0722));vec3 o=l>.18?c*.2:mix(c,vec3(.8),.75);
if(t<1.5)return mix(c,o,smoothstep(.55,.6,fract(p.y*11.))-smoothstep(.95,1.,fract(p.y*11.)));
if(t<2.5){vec2 k=step(.5,fract(q*9.));vec2 h=step(.92,fract(q*9.+.2));return mix(mix(c,o,(k.x+k.y)*.36),vec3(.75,.68,.45),max(h.x,h.y)*.5);}
if(t<3.5){float s=(q.x+q.y)*150.;return c*(.82+.3*rz(q*7.)+.16*rz(q*vec2(160.,30.)))*(1.+.16*sin(s)*cerca(s/6.28));}
if(t<4.5){float s=q.x*210.,r=q.y*170.;return c*(.95+.1*rz(q*22.))*(1.+.2*sin(s)*(.6+.4*sin(r))*cerca(s/6.28));}
if(t<5.5){vec2 g=q*16.;g.x+=.5*mod(floor(g.y),2.);return mix(c,o,1.-smoothstep(.2,.26,length(fract(g)-.5)));}
if(t<6.5)return c*(.7+.5*rz(q*38.)*rz(q*90.+3.)+.35*rz(q*5.));
if(t<7.5){float r=rz(q*6.+2.)+.4*rz(q*14.);return r>.88?c*.32:r>.68?c*vec3(.72,.62,.5):r>.42?c:mix(c,vec3(.55,.55,.42),.45);}
return c*(.62+.62*rz(q*46.)*(.55+.45*rz(q*105.)));}`
const lisos = new Map<number, THREE.MeshStandardMaterial>()
/** Material de los complementos con el dibujo pedido. */
function liso(t = 0) {
  let m = lisos.get(t)
  if (m) return m
  m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: t === 6 ? 0.42 : t ? 0.88 : 0.7, side: THREE.DoubleSide })
  if (t) {
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPb,vNb;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPb=position*1.28;vNb=normal;')
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vPb,vNb;\n${TELA}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb=tela(diffuseColor.rgb,${t}.,vPb*1.6,vNb);`)
    }
    m.customProgramCacheKey = () => 'tela-' + t
  }
  lisos.set(t, m)
  return m
}
const letreros = new Map<string, THREE.Texture>()
/** Nombre de la marca escrito con letra neutra: sin logotipos. */
function letrero(t: string, c: string) {
  const k = t + c
  let x = letreros.get(k)
  if (!x) {
    const l = document.createElement('canvas')
    l.width = 512
    l.height = 128
    const g = l.getContext('2d')!
    g.fillStyle = c
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    let s = 104
    do g.font = `700 ${s}px "Barlow Semi Condensed",sans-serif`
    while (g.measureText(t).width > 490 && (s -= 4) > 20)
    g.fillText(t, 256, 68)
    x = new THREE.CanvasTexture(l)
    x.colorSpace = THREE.SRGBColorSpace
    x.anisotropy = 4
    letreros.set(k, x)
  }
  return x
}
const nada = new THREE.DataTexture(new Uint8Array(4), 1, 1)
nada.needsUpdate = true
type V3 = [number, number, number]
interface Medida {
  top?: V3
  bottom?: V3
  shoes?: V3
  skin: V3
  face: V3
  hair: V3 | null
  lock?: V3 | null
  dim: { top: number; wide: number; back: number; front: number; eye: V3; ipd: number }
}
const n2 = (p: string, l: number[]) => l.map(i => `${p}_Adult_${String(i).padStart(2, '0')}`)
/** Quien puede prestar cabeza o ropa, por cuerpo. */
export const GENTE = {
  f: n2('Female', [8, 1, 2, 3, 5, 7, 9, 11, 12, 14, 15, 17]),
  m: n2('Male', [5, 1, 2, 3, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 17]),
}
export const TONOS = {
  skin: ['#f4cdb0', '#e3ab86', '#cf8f66', '#ad6f47', '#84502f', '#5a3520', '#3d2417'],
  hair: ['#15110f', '#33201a', '#5a3522', '#8a5a35', '#b98a4f', '#e0c48a', '#8f3322', '#8c8c8c', '#e2dfd8', '#3a5f9a', '#a3487a'],
  ropa: [
    '#efece4',
    '#1f2226',
    '#6e7378',
    '#a32b30',
    '#23407f',
    '#d9a52b',
    '#2f6b4c',
    '#c4652a',
    '#6b4590',
    '#d1849a',
    '#6fa6bf',
    '#5f4a38',
    '#8c9468',
    '#cbb994',
  ],
}
export const PIEZAS = {
  gafas: ['Sin gafas', 'De pasta', 'Metálicas', 'De sol', 'Aviador'],
  gorro: ['Nada', 'Gorra', 'Gorra atrás', 'De paja', 'De lana', 'Barretina', 'Sombrero', 'Casco'],
  bolso: ['Nada', 'Mochila', 'Bandolera', 'Bolso'],
  extra: ['Nada', 'Bufanda', 'Reloj', 'Auriculares', 'Collar'],
}
const BASE = './people/mascaras/'
let medidas: Record<string, Medida> | null = null
const masks = new Map<string, THREE.Texture>()
export async function loadMedidas() {
  medidas ??= await (await fetch(BASE + 'medidas.json')).json()
}
async function mask(id: string) {
  if (masks.has(id)) return
  const t = await new THREE.TextureLoader().loadAsync(`${BASE}${id}.webp`)
  t.flipY = false
  t.colorSpace = THREE.NoColorSpace
  t.generateMipmaps = false
  t.minFilter = THREE.LinearFilter
  masks.set(id, t)
}
export const zona = (id: string, z: 'top' | 'bottom' | 'shoes') => !medidas || !!medidas[id]?.[z]
export const tienePiezas = (l: Look) => masks.has(l.real ?? '') && masks.has(l.ropa ?? l.real ?? '')
export const conMascaras = (...ids: string[]) => Promise.all([loadMedidas(), ...ids.map(mask)])

const short = (n: string) => n.replace(/^Bip01[ _]?/, '').replace(/ /g, '_'),
  kind = (m: THREE.SkinnedMesh) => ((m.material as THREE.Material).name.match(/head|body|opacity/) ?? ['body'])[0]
const HEADISH = /Head|Neck|Eye|Lid|Brow|Jaw|Lip|Cheek|Masseter|Nose|Mouth|Tongue/i,
  lin = (h: string): V3 => {
    const c = new THREE.Color(h)
    return [c.r, c.g, c.b]
  },
  lum = (c: V3) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722
const dominant = (g: THREE.BufferGeometry, i: number) => {
  const s = g.getAttribute('skinIndex'),
    w = g.getAttribute('skinWeight')
  let b = 0,
    k = 0
  for (let q = 0; q < 4; q++) {
    const v = w.getComponent(i, q)
    if (v > b) {
      b = v
      k = s.getComponent(i, q)
    }
  }
  return k
}

/** Material con recoloreado por zonas. `t` indica las casillas de la lámina de máscaras: prendas y piel/pelo. */
function dye(
  src: THREE.Material,
  id: string,
  part: string,
  c: {
    a?: [V3, number]
    b?: [V3, number]
    c?: [V3, number]
    skin: [V3, V3]
    hair?: [V3, number]
    tela?: [number, number]
    marca?: [THREE.Texture, number]
    suela?: boolean
  },
) {
  const m = src.clone() as THREE.MeshStandardMaterial,
    u = {
      uMk: { value: masks.get(id)! },
      uA: { value: new THREE.Vector4(0, 0, 0, 0) },
      uB: { value: new THREE.Vector4(0, 0, 0, 0) },
      uC: { value: new THREE.Vector4(0, 0, 0, 0) },
      uH: { value: new THREE.Vector4(0, 0, 0, 0) },
      uS: { value: new THREE.Vector3(...c.skin[0]) },
      uM: { value: new THREE.Vector3(...c.skin[1]) },
      uE: { value: 1 },
      uT: { value: new THREE.Vector3(c.tela?.[0] ?? 0, c.tela?.[1] ?? 0, c.suela ? 1 : 0) },
      uL: { value: c.marca?.[0] ?? nada },
      uY: { value: c.marca?.[1] ?? -9 },
    },
    set = (v: THREE.Vector4, q?: [V3, number]) => {
      if (q) v.set(q[0][0], q[0][1], q[0][2], Math.max(q[1], 0.012))
    }
  u.uE.value = 1 / (1 + 0.55 * Math.max(0, Math.log(lum(c.skin[0]) / lum(c.skin[1])))) // al aclarar mucho, se suaviza el contraste
  set(u.uA.value, c.a)
  set(u.uB.value, c.b)
  set(u.uC.value, c.c)
  set(u.uH.value, c.hair)
  const at = part === 'head' ? 'vec2(0.,.5)' : part === 'opacity' ? 'vec2(.5,.5)' : 'vec2(.5,0.)'
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u)
    if (part === 'body') {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPb,vNb;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPb=position;vNb=normal;')
      s.fragmentShader = s.fragmentShader.replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vPb,vNb;uniform vec3 uT;uniform sampler2D uL;uniform float uY;\n${TELA}`,
      )
    }
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform sampler2D uMk;uniform vec4 uA,uB,uC,uH;uniform vec3 uS,uM;uniform float uE;\nvec3 dy(vec3 c,vec4 t,float k){if(t.w<=0.)return c;float r=dot(c,vec3(.2126,.7152,.0722))/t.w;return mix(c,t.rgb*clamp(.12+.88*pow(r,.85),.15,2.2),k);}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>\n{vec2 q=clamp(fract(vMapUv),.002,.998)*.5;vec3 k=texture2D(uMk,q+${at}).rgb,d=diffuseColor.rgb;d=mix(d,uS*pow(max(d,vec3(.0005))/max(uM,vec3(.004)),vec3(uE)),k.r);d=dy(d,uH,k.g);${part === 'body' ? 'vec3 w=texture2D(uMk,q).rgb;d=dy(d,uA,w.r);d=dy(d,uB,w.g);d=dy(d,uC,w.b);if(uT.x>.5)d=mix(d,tela(d,uT.x,vPb,vNb),w.r);if(uT.y>.5)d=mix(d,tela(d,uT.y,vPb,vNb),w.g);if(uT.z>.5)d=mix(d,vec3(.78),w.b*(1.-smoothstep(-.962,-.952,vPb.y)));vec2 e=vec2(vPb.x/.31+.5,(vPb.y-uY)/.078+.5);if(vNb.z>.15&&w.r>.4&&e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.){vec4 t=texture2D(uL,e);d=mix(d,t.rgb,t.a);}' : ''}diffuseColor.rgb=d;}`,
      )
  }
  m.customProgramCacheKey = () => 'tinte-' + part
  return m
}
/** Reparte más o menos volumen por el cuerpo sin tocar manos, pies ni cabeza. */
const VOL: [RegExp, number][] = [
  [/^Spine1?$/, 1],
  [/^Spine2/, 0.7],
  [/^Pelvis/, 0.95],
  [/Thigh/, 0.75],
  [/UpperArm/, 0.5],
  [/Clavicle/, 0.35],
  [/Forearm/, 0.3],
  [/Calf/, 0.4],
  [/^Neck/, 0.12],
]
function swell(m: THREE.SkinnedMesh, k: number) {
  const g = m.geometry,
    P = g.getAttribute('position'),
    Nn = g.getAttribute('normal'),
    si = g.getAttribute('skinIndex'),
    sw = g.getAttribute('skinWeight'),
    n = P.count,
    vol = m.skeleton.bones.map(b => VOL.find(v => v[0].test(short(b.name).replace(/^[LR]_/, '')))?.[1] ?? 0),
    I = m.skeleton.boneInverses[0],
    s = new THREE.Vector3().setFromMatrixScale(I).x,
    out = new Float32Array(n * 3),
    key = (i: number) => [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(4)).join(),
    sum = new Map<string, THREE.Vector3>()
  for (let i = 0; i < n; i++) {
    const q = key(i),
      v = sum.get(q) ?? new THREE.Vector3()
    v.x += Nn.getX(i)
    v.y += Nn.getY(i)
    v.z += Nn.getZ(i)
    sum.set(q, v)
  }
  for (let i = 0; i < n; i++) {
    const v = sum.get(key(i))!,
      l = v.length() || 1
    let w = 0
    for (let q = 0; q < 4; q++) w += vol[si.getComponent(i, q)] * sw.getComponent(i, q)
    const d = (k * w) / s / l
    out[i * 3] = P.getX(i) + v.x * d
    out[i * 3 + 1] = P.getY(i) + v.y * d * 0.3
    out[i * 3 + 2] = P.getZ(i) + v.z * d * (k > 0 ? 1.15 : 1)
  }
  g.setAttribute('position', new THREE.BufferAttribute(out, 3))
}
const keep = (g: THREE.BufferGeometry, f: (a: number, b: number, c: number) => boolean) => {
  const I = g.index!,
    o: number[] = []
  for (let i = 0; i < entera(g); i += 3) {
    const a = I.getX(i),
      b = I.getX(i + 1),
      c = I.getX(i + 2)
    if (f(a, b, c)) o.push(a, b, c)
  }
  const q = g.clone()
  q.setIndex(o)
  q.userData = {}
  q.setDrawRange(0, Infinity)
  aligera(q)
  return q
}

/** Altura del pecho en la postura de reposo. */
function pecho(m: THREE.SkinnedMesh) {
  const i = m.skeleton.bones.findIndex(b => /Spine2$/.test(b.name))
  return i < 0 ? 0.7 : new THREE.Vector3().setFromMatrixPosition(m.skeleton.boneInverses[i].clone().invert()).y + 0.05
}
/** Aplica el aspecto a una persona recién clonada. Devuelve lo que hay que liberar al cambiarla. */
export function vestir(
  a: Rocket,
  ropa: string,
  l: Look,
  H: Rocket | null,
  bones: Map<string, THREE.Object3D>,
  rest: (b: THREE.Object3D) => THREE.Quaternion,
) {
  const trash: { dispose(): void }[] = [],
    cab = l.real ?? ropa,
    B = medidas?.[ropa],
    C = medidas?.[cab]
  if (!B || !C || !masks.has(ropa) || !masks.has(cab)) return trash
  const t = l.tinte ?? {},
    skin = t.skin ? lin(t.skin) : C.face,
    div = (x: V3, y: V3): [V3, V3] => [x, y],
    col = (h: string | undefined, m?: V3 | null): [V3, number] | undefined => (h && m ? [lin(h), lum(m)] : undefined),
    set = (m: THREE.SkinnedMesh, mat: THREE.Material) => {
      m.material = mat
      trash.push(mat)
    }
  const meshes = [...a.skinnedMeshes],
    body = meshes.find(m => kind(m) === 'body')!,
    own = meshes.filter(m => kind(m) !== 'body')
  const headMat = (src: THREE.Material, part: string) =>
    dye(src, cab, part, { skin: div(skin, C.face), hair: col(t.hair, part === 'head' ? (C.hair ?? C.lock) : (C.lock ?? C.hair)) })
  set(
    body,
    dye(body.material as THREE.Material, ropa, 'body', {
      a: col(t.top, B.top),
      b: col(t.bottom, B.bottom),
      c: col(t.shoes, B.shoes),
      skin: div(skin, B.skin),
      tela: [l.tejido?.top ?? 0, l.tejido?.bottom ?? 0],
      suela: l.suela,
      marca: l.marca && [letrero(l.marca.t, l.marca.c), pecho(body)],
    }),
  )
  if (cab !== ropa && H) {
    for (const m of own) {
      if (kind(m) === 'opacity') {
        m.visible = false
        m.geometry = keep(m.geometry, () => false)
        trash.push(m.geometry)
        continue
      } // del original solo queda el escote, bajo la ropa
      const g = m.geometry,
        uv = g.getAttribute('uv'),
        ok = (i: number) =>
          /Spine|Clavicle/.test(short(m.skeleton.bones[dominant(g, i)].name)) && uv.getY(i) > 0.42 && Math.abs(uv.getX(i) - 0.5) < 0.4,
        q = keep(g, (x, y, z) => ok(x) && ok(y) && ok(z))
      m.geometry = q
      trash.push(q)
      set(m, dye(m.material as THREE.Material, ropa, 'head', { skin: div(skin, B.face) }))
      const M = m.material as THREE.Material
      M.polygonOffset = true
      M.polygonOffsetFactor = 2
      M.polygonOffsetUnits = 2
    }
    for (const h of H.skinnedMeshes) {
      const part = kind(h)
      if (part === 'body') continue
      const m = new THREE.SkinnedMesh(h.geometry, h.material),
        sk = new THREE.Skeleton(
          h.skeleton.bones.map(b => (bones.get(short(b.name)) ?? bones.get('Head')!) as THREE.Bone),
          h.skeleton.boneInverses.map(x => x.clone()),
        )
      set(m, headMat(h.material as THREE.Material, part))
      m.castShadow = m.receiveShadow = true
      m.frustumCulled = false
      m.renderOrder = h.renderOrder
      m.position.copy(h.position)
      m.quaternion.copy(h.quaternion)
      m.scale.copy(h.scale)
      body.parent!.add(m)
      m.updateMatrixWorld(true)
      m.bind(sk, h.bindMatrix)
      trash.push(sk)
    }
  } else for (const m of own) set(m, headMat(m.material as THREE.Material, kind(m)))
  const w = ((l.wide ?? 0.5) - 0.5) * 2
  if (Math.abs(w) > 0.04) {
    body.geometry = body.geometry.clone()
    trash.push(body.geometry)
    swell(body, w > 0 ? w * 0.05 : w * 0.017)
  }
  complementos(l, C, bones, rest, trash, Math.max(0, w) * 0.05)
  return trash
}
/** Gafas, gorros, bolsos y demás, en metros y con los ejes del cuerpo (x izquierda, y arriba, z delante). */
function complementos(
  l: Look,
  C: Medida,
  bones: Map<string, THREE.Object3D>,
  rest: (b: THREE.Object3D) => THREE.Quaternion,
  trash: { dispose(): void }[],
  fat: number,
) {
  let dibujo = l.gorroTejido ?? 0
  const put = (bone: string, f: (g: Geo) => void) => {
      const b = bones.get(bone)
      if (!b) return
      const g = new Geo()
      f(g)
      if (!g.n) return
      const q = g.build(),
        m = new THREE.Mesh(q, liso(dibujo))
      m.quaternion.copy(rest(b)).invert()
      m.castShadow = true
      b.add(m)
      trash.push(q)
    },
    T = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s: V3 = [1, 1, 1]) =>
      new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
        new THREE.Vector3(...s),
      ),
    D = C.dim,
    [, ey, ez] = D.eye,
    r = D.ipd / 2,
    P = Math.PI
  const gf = l.gafas ?? 0,
    gr = l.gorro ?? 0,
    gc = l.gorroColor ?? '#23407f',
    bl = l.bolso ?? 0,
    bc = l.bolsoColor ?? '#1f2226',
    ex = l.extra ?? 0
  dibujo = 0
  if (gf)
    put('Head', g => {
      const z = ez + 0.026,
        sun = gf >= 3,
        c = ['', '#1b1512', '#a9adb0', '#141416', '#b8974e'][gf],
        th = gf === 1 || gf === 3 ? 0.0034 : 0.0014,
        sx = gf === 2 ? 0.92 : 1.18,
        sy = gf === 4 ? 0.98 : gf === 2 ? 0.92 : 0.8
      for (const s of [-1, 1]) {
        g.add(
          new THREE.TorusGeometry(0.0205, th, 6, gf === 2 ? 20 : gf === 4 ? 14 : 12),
          c,
          T(s * r, ey - 0.002, z, 0, s * 0.1, 0, [sx, sy, 1]),
        )
        if (sun) g.add(new THREE.CircleGeometry(0.02, 16), '#15191c', T(s * r, ey - 0.002, z + 0.0005, 0, s * 0.1, 0, [sx, sy, 1]))
        g.box(0.003, 0.005, 0.095, s * (r + 0.0265 * sx + 0.006), ey + 0.004, z - 0.05, c, s * -0.06)
      }
      g.box(D.ipd - 0.04 * sx, 0.003, 0.003, 0, ey + 0.003, z + 0.002, c)
    })
  const rx = D.wide + 0.009,
    zc = (D.back + Math.min(D.front, 0.125)) / 2,
    rz = Math.min((Math.min(D.front, 0.125) - D.back) / 2 + 0.006, 0.125),
    zb = Math.max(zc, -0.012),
    ry = D.top - ey - 0.03 + 0.014,
    y0 = ey + 0.034
  const dome = (g: Geo, c: string, k = 1, h = ry, y = y0) =>
      g.add(new THREE.SphereGeometry(1, 20, 9, 0, P * 2, 0, P / 2), c, T(0, y, zb, -0.08, 0, 0, [rx * k, h, rz * k])),
    ring = (g: Geo, c: string, h: number, k: number, y = y0) =>
      g.add(new THREE.CylinderGeometry(1, 1, h, 22, 1, true), c, T(0, y, zb, -0.08, 0, 0, [rx * k, 1, rz * k]))
  dibujo = l.gorroTejido ?? 0
  if (gr)
    put('Head', g => {
      const dark = '#' + new THREE.Color(gc).multiplyScalar(0.6).getHexString()
      if (gr === 1 || gr === 2) {
        dome(g, gc)
        ring(g, gc, 0.03, 1.004, y0 - 0.012)
        const s = gr === 1 ? 1 : -1,
          q = new THREE.CylinderGeometry(1, 1, 0.006, 18, 1, false, -P / 2, P)
        g.add(q, dark, T(0, y0 - 0.018, zb + s * rz * 0.72, s * 0.16, s < 0 ? P : 0, 0, [rx * 0.86, 1, 0.1]))
        g.ball(0.009, 0, y0 + ry * 0.99, zb - 0.01, dark)
      }
      if (gr === 3 || gr === 6) {
        const c = gr === 3 ? '#d9bd80' : gc,
          band = gr === 3 ? gc : dark
        dome(g, c, 1.02, ry * 1.04)
        ring(g, band, 0.026, 1.045, y0 + 0.012)
        g.add(new THREE.RingGeometry(0.86, gr === 3 ? 1.95 : 1.6, 30, 3), c, T(0, y0 - 0.001, zb, -P / 2 - 0.06, 0, 0, [rx, rz, 1]))
        g.add(new THREE.RingGeometry(0.86, gr === 3 ? 1.95 : 1.6, 30, 3), dark, T(0, y0 - 0.005, zb, P / 2 - 0.06, 0, 0, [rx, rz, 1]))
      }
      if (gr === 4) {
        dome(g, gc, 1.03, ry * 1.1)
        ring(g, dark, 0.045, 1.06, y0 + 0.004)
        g.ball(0.026, 0, y0 + ry * 1.16, zb - 0.01, dark, 1, 1, 1, 1)
      }
      if (gr === 5) {
        dome(g, '#a61f2b', 1.03, ry * 1.12)
        ring(g, '#1c1a1b', 0.036, 1.05, y0 + 0.004)
        g.add(new THREE.CapsuleGeometry(0.043, 0.07, 6, 14), '#a61f2b', T(rx * 0.62, y0 + ry * 0.82, zb, 0, 0, 1.15))
        g.add(new THREE.CapsuleGeometry(0.032, 0.05, 6, 14), '#9a1c27', T(rx * 1.12, y0 + ry * 0.42, zb + 0.005, 0, 0, 0.35))
      }
      if (gr === 7) {
        dome(g, gc, 1.1, ry * 1.12, y0 - 0.006)
        ring(g, gc, 0.06, 1.1, y0 - 0.035)
        g.add(
          new THREE.CylinderGeometry(1, 1, 0.05, 20, 1, true, -0.9, 1.8),
          '#20262b',
          T(0, y0 - 0.008, zb, 0, 0, 0, [rx * 1.13, 1, rz * 1.13]),
        )
      }
    })
  dibujo = l.bolsoTejido ?? 0
  if (bl === 1) {
    put('Spine2', g => {
      const z = -0.2 - fat * 0.7
      g.box(0.29, 0.4, 0.13, 0, -0.1, z, bc)
      g.box(0.27, 0.1, 0.11, 0, 0.135, z, bc)
      g.box(0.22, 0.17, 0.05, 0, -0.17, z - 0.085, '#' + new THREE.Color(bc).multiplyScalar(0.75).getHexString())
      g.box(0.2, 0.008, 0.004, 0, -0.08, z - 0.112, '#b9bdc0')
      for (const s of [-1, 1]) {
        g.add(
          new THREE.TorusGeometry(0.16, 0.009, 8, 22, P * 1.1),
          bc,
          T(s * 0.118, 0.0, -0.035, 0, P / 2, P * -0.05, [1.02 + fat * 3, 1.08, 2.1]),
        )
      }
    })
  }
  if (bl === 2) {
    put('Spine1', g => {
      const d = new THREE.Vector3(0.46, 0.888, 0),
        n = new THREE.Vector3(0, 0, 1).cross(d),
        m = new THREE.Matrix4()
          .makeBasis(new THREE.Vector3(0, 0, 0.142 + fat * 1.1), d.clone().multiplyScalar(0.315), n.multiplyScalar(2.4))
          .setPosition(-0.045, 0.03, 0.002)
      g.add(new THREE.TorusGeometry(1, 0.006, 6, 40).scale(1, 1, 1), '#2a211b', m)
    })
    put('Pelvis', g => {
      g.box(0.09, 0.22, 0.27, -0.235 - fat, -0.06, 0.02, bc)
      g.box(0.098, 0.12, 0.275, -0.236 - fat, 0.0, 0.02, '#' + new THREE.Color(bc).multiplyScalar(0.8).getHexString())
      g.box(0.02, 0.03, 0.03, -0.29 - fat, -0.055, 0.02, '#c8a24a')
    })
  }
  if (bl === 3)
    put('L_Hand', g => {
      const x = 0.03 + fat * 1.4
      g.add(new THREE.TorusGeometry(0.085, 0.007, 5, 16, P), bc, T(x, -0.16, 0.02, 0, P / 2, 0, [1, 1.35, 1]))
      g.box(0.1, 0.2, 0.28, x, -0.26, 0.02, bc)
      g.box(0.106, 0.03, 0.285, x, -0.17, 0.02, '#c8a24a')
    })
  dibujo = l.gorroTejido ?? 0
  if (ex === 1)
    put('Neck', g => {
      for (const [y, k, c] of [
        [0.0, 1.06, 1],
        [0.032, 1, 0.86],
        [0.06, 0.93, 1],
      ])
        g.add(
          new THREE.TorusGeometry(0.072, 0.024, 7, 20),
          '#' + new THREE.Color(gc).multiplyScalar(c).getHexString(),
          T(0, y, 0.008, P / 2 - 0.18, 0, 0, [k, 1.05 * k, 1]),
        )
      g.box(0.075, 0.3, 0.022, 0.045, -0.15, 0.118 + fat * 0.6, gc, 0, 0, -0.1)
    })
  dibujo = 0
  if (ex === 2)
    put('L_Forearm', g => {
      const h = bones.get('L_Hand')!,
        b = bones.get('L_Forearm')!,
        v = h.position.clone().applyQuaternion(rest(b)).multiplyScalar(0.93),
        d = v.clone().normalize(),
        q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)
      g.add(
        new THREE.CylinderGeometry(0.031, 0.031, 0.022, 16, 1, true),
        '#1f1a17',
        new THREE.Matrix4().compose(v, q, new THREE.Vector3(1, 1, 1)),
      )
      const up = new THREE.Vector3(0, 1, 0).addScaledVector(d, -d.y).normalize()
      g.add(
        new THREE.CylinderGeometry(0.019, 0.019, 0.01, 18),
        '#c9ccce',
        new THREE.Matrix4().compose(
          v.clone().addScaledVector(up, 0.031),
          new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up),
          new THREE.Vector3(1, 1, 1),
        ),
      )
    })
  if (ex === 3)
    put('Head', g => {
      g.add(
        new THREE.TorusGeometry(1, 0.07, 6, 24, P),
        '#1b1d20',
        T(0, ey - 0.005, zb * 0.5, 0, 0, 0, [rx + 0.012, D.top - ey + 0.018, 0.12]),
      )
      for (const s of [-1, 1]) {
        g.add(new THREE.CylinderGeometry(0.036, 0.036, 0.026, 18), '#1b1d20', T(s * 0.088, ey - 0.012, 0, 0, 0, P / 2))
        g.add(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 18), gc, T(s * 0.104, ey - 0.012, 0, 0, 0, P / 2))
      }
    })
  if (ex === 4)
    put('Neck', g => {
      g.add(new THREE.TorusGeometry(0.07, 0.0025, 5, 26), '#c8a24a', T(0, -0.005, 0.022, P / 2 - 0.6, 0, 0, [1, 1.25, 1]))
      g.ball(0.009, 0, -0.055, 0.092, '#c8a24a')
    })
}
