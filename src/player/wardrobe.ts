/** Vestidor: combina la cabeza de una persona con la ropa de otra, cambia colores por zonas y ajusta altura, complexión y complementos. */
import { aligera, entera } from './ligera'
import * as THREE from 'three'
import type { Avatar as Rocket } from 'rocketbox-threejs'
import type { Look } from './avatar'
import { GORRO, complementos } from './complementos'
import { BARBA, aplasta, cuero, mideCara, peluca, pestanas, rapa, vello, type Cara } from './pelo'

export const TEJIDOS = ['Liso', 'Rayas', 'Cuadros', 'Vaquero', 'Punto', 'Lunares', 'Cuero', 'Camuflaje', 'Forro polar']
/** Dibujo de la tela calculado sobre la prenda: `p` y `n` son posición y normal en reposo, así no se deforma al andar. */
const RUIDO = `float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float rz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
`
export const TELA = `${RUIDO}float cerca(float v){return 1.-smoothstep(.25,.9,fwidth(v));}
vec3 tela(vec3 c,float t,vec3 p,vec3 n){if(t<.5)return c;vec3 a=abs(n);vec2 q=a.x>max(a.y,a.z)?p.zy:a.y>max(a.x,a.z)?p.xz:p.xy;float l=dot(c,vec3(.2126,.7152,.0722));vec3 o=l>.18?c*.2:mix(c,vec3(.8),.75);
if(t<1.5)return mix(c,o,smoothstep(.55,.6,fract(p.y*11.))-smoothstep(.95,1.,fract(p.y*11.)));
if(t<2.5){vec2 k=step(.5,fract(q*9.));vec2 h=step(.92,fract(q*9.+.2));return mix(mix(c,o,(k.x+k.y)*.36),vec3(.75,.68,.45),max(h.x,h.y)*.5);}
if(t<3.5){float s=(q.x+q.y)*150.;return c*(.82+.3*rz(q*7.)+.16*rz(q*vec2(160.,30.)))*(1.+.16*sin(s)*cerca(s/6.28));}
if(t<4.5){float s=q.x*210.,r=q.y*170.;return c*(.95+.1*rz(q*22.))*(1.+.2*sin(s)*(.6+.4*sin(r))*cerca(s/6.28));}
if(t<5.5){vec2 g=q*16.;g.x+=.5*mod(floor(g.y),2.);return mix(c,o,1.-smoothstep(.2,.26,length(fract(g)-.5)));}
if(t<6.5)return c*(.7+.5*rz(q*38.)*rz(q*90.+3.)+.35*rz(q*5.));
if(t<7.5){float r=rz(q*6.+2.)+.4*rz(q*14.);return r>.88?c*.32:r>.68?c*vec3(.72,.62,.5):r>.42?c:mix(c,vec3(.55,.55,.42),.45);}
return c*(.62+.62*rz(q*46.)*(.55+.45*rz(q*105.)));}`
/** Calva, rapado, rizo y barba, en metros desde el centro de la boca. */
const PELO = `{vec3 r=(vPc-uCa.xyz)*uCa.w,b=r-uBo.xyz;vec2 e=vec2(.006,0.);vec2 qm=clamp(fract(vMapUv),.002,.998)*.5+vec2(0.,.5);
float m=uPl.w,fino=rz(vec2(b.x+b.z*.7,b.y)*1500.),hebra=rz(vec2((b.x+b.z*.8)*1100.,b.y*320.));
if((m>2.5&&m<3.5)||(m>4.5&&m<8.)){if(m<4.5&&k.g<.22)discard;if(uBo.w>1.5)d*=.5+.95*rz(vec2(r.x+r.z*.8,r.y)*170.)*(.6+.8*rz(vec2(r.x-r.z,r.y)*330.));else if(uBo.w>.5)d*=.82+.36*(.5+.5*sin(r.y*150.+r.x*60.+3.*rz(r.xy*40.)));}
else if((m>.5&&m<2.5)||m>8.){float z=k.g;for(int i=0;i<8;i++){float a=float(i)*.785;vec2 w=vec2(cos(a),sin(a));z+=texture2D(uMk,qm+w*.006).g+texture2D(uMk,qm+w*.014).g;}z=smoothstep(.08,.5,z/17.);
float alto=r.y-uEy;float zona=smoothstep(.028,.05,alto)+smoothstep(.045,.02,r.z)*step(-.09,alto);z=max(z,min(1.,zona)*smoothstep(.62,.4,dot(d,vec3(.2126,.7152,.0722))/dot(uS,vec3(.2126,.7152,.0722))));if(alto<-.03&&r.z>.02)z=0.;if(m>8.)z=1.;vec3 t=uS*(.95+.1*rz(r.xz*60.));if((m>1.5&&m<8.5)||m>9.5){float pr=step(.5,uBo.w);float lim=mix(-.07,.058+pr*(.02+.014*rz(vec2(r.x*420.,3.)))-.25*max(0.,abs(r.x)-.035),smoothstep(.015,.055,r.z));float st=max(z,smoothstep(.03,.05,alto))*smoothstep(lim-.007,lim+.012,alto);t=mix(t,uPl.rgb,(uBo.w>.5?.96:.62+.25*fino)*st);z=max(z,st);}
d=mix(d,t,z);zp=z;}
if(m>3.5&&m<4.5){float v=barba(b,uBa.w);if(v*(.55+.45*fino)<.3+.55*vCa)discard;d=uBa.rgb*(.6+.55*vCa)*(.75+.5*hebra);zp=1.;}
else if(m<2.5&&uBa.w>-.5){if(uBa.w<.5){float v=barba(b,4.);d=mix(d,uS*(.97+.06*fino),v*.8);zp=max(zp,v*.7);}else{float v=barba(b,uBa.w);d=mix(d,uBa.rgb*(.75+.5*hebra),v*(uBa.w<1.5?.2+.35*fino:.8+.15*hebra));}}}`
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
export type V3 = [number, number, number]
export interface Medida {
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
/** Las caras que se enseñan primero, con aspecto de vecinos de aquí; las demás quedan en «Más caras». */
export const CERCANAS = {
  f: n2('Female', [8, 1, 2, 7, 9, 17, 14, 15, 12]),
  m: n2('Male', [1, 2, 5, 6, 7, 11, 13, 14, 3, 8, 16]),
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
export const tienePiezas = (l: Look) =>
  masks.has(l.real ?? '') && masks.has(l.ropa ?? l.real ?? '') && (!prestaPelo(l) || masks.has(prestaPelo(l)))
export const conMascaras = (...ids: string[]) => Promise.all([loadMedidas(), ...ids.map(mask)])
/** Figura que presta el peinado, si no es la propia ni una cabeza sin pelo. */
export const prestaPelo = (l?: Look) => (l?.peinado ? (/_Adult_/.test(l.peinado) ? l.peinado : '') : l?.rizo ? (l.real ?? '') : '')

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

/** Arreglo del pelo. Modo: 1 calva, 2 rapado, 3 solo el pelo, 4 capas de barba. */
interface Pelo {
  modo: number
  cara: Cara
  tono: V3
  rizo?: number
  barba?: number
  barbaTono?: V3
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
    pelo?: Pelo
  },
) {
  const m = src.clone() as THREE.MeshStandardMaterial,
    capas = c.pelo?.modo === 4,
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
      ...(c.pelo && {
        uPl: { value: new THREE.Vector4(...c.pelo.tono, c.pelo.modo) },
        uBa: { value: new THREE.Vector4(...(c.pelo.barbaTono ?? c.pelo.tono), c.pelo.barba ?? -1) },
        uEy: { value: c.pelo.cara.ey },
        uCa: { value: new THREE.Vector4(...c.pelo.cara.h.toArray(), c.pelo.cara.s) },
        uBo: { value: new THREE.Vector4(...c.pelo.cara.boca.toArray(), c.pelo.rizo ?? 0) },
      }),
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
        `#include <map_fragment>\n${c.pelo ? 'float zp=0.;' : ''}{vec2 q=clamp(fract(vMapUv),.002,.998)*.5;vec3 k=texture2D(uMk,q+${at}).rgb,d=diffuseColor.rgb;d=mix(d,uS*pow(max(d,vec3(.0005))/max(uM,vec3(.004)),vec3(uE)),k.r);d=dy(d,uH,k.g);${part === 'body' ? 'vec3 w=texture2D(uMk,q).rgb;d=dy(d,uA,w.r);d=dy(d,uB,w.g);d=dy(d,uC,w.b);if(uT.x>.5)d=mix(d,tela(d,uT.x,vPb,vNb),w.r);if(uT.y>.5)d=mix(d,tela(d,uT.y,vPb,vNb),w.g);if(uT.z>.5)d=mix(d,vec3(.78),w.b*(1.-smoothstep(-.962,-.952,vPb.y)));vec2 e=vec2(vPb.x/.31+.5,(vPb.y-uY)/.078+.5);if(vNb.z>.15&&w.r>.4&&e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.){vec4 t=texture2D(uL,e);d=mix(d,t.rgb,t.a);}' : ''}${c.pelo ? PELO : ''}diffuseColor.rgb=d;}`,
      )
    if (c.pelo) {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vPc;varying float vCa;${capas ? 'attribute float aCapa;' : ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvPc=position;vCa=${capas ? 'aCapa' : '0.'};`)
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>\nvarying vec3 vPc;varying float vCa;uniform vec4 uPl,uBa,uCa,uBo;uniform float uEy;\n${RUIDO}${BARBA}`,
        )
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nonPerturbedNormal,zp));')
    }
  }
  m.customProgramCacheKey = () => 'tinte-' + part + (c.pelo ? '-pelo' + (capas ? '-capas' : '') : '')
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
/** Mide la ropa ya montada: el punto más saliente cerca de una altura, en metros desde un hueso. */
function contorno(m: THREE.SkinnedMesh) {
  const P = m.geometry.getAttribute('position'),
    I = m.skeleton.boneInverses,
    s = new THREE.Vector3().setFromMatrixScale(I[0]).x
  return (hueso: string, x: number, y: number, lado: 'delante' | 'detras' | 'derecha') => {
    const i = m.skeleton.bones.findIndex(b => short(b.name) === hueso)
    if (i < 0) return 0
    const h = new THREE.Vector3().setFromMatrixPosition(I[i].clone().invert())
    let o = 0
    for (let k = 0; k < P.count; k++) {
      const X = (P.getX(k) - h.x) * s,
        Z = (P.getZ(k) - h.z) * s
      if (Math.abs((P.getY(k) - h.y) * s - y) > 0.055) continue
      if (lado === 'derecha') {
        // las manos quedan más abajo y más afuera que la cadera
        if (X < o && X > -0.24 && Math.abs(Z) < 0.13) o = X
      } else if (Math.abs(X - x) < 0.05) o = lado === 'delante' ? Math.max(o, Z) : Math.min(o, Z)
    }
    return o
  }
}
/** Aplica el aspecto a una persona recién clonada. Devuelve lo que hay que liberar al cambiarla. */
export function vestir(
  a: Rocket,
  ropa: string,
  l: Look,
  H: Rocket | null,
  bones: Map<string, THREE.Object3D>,
  rest: (b: THREE.Object3D) => THREE.Quaternion,
  X: Rocket | null = null,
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
  const presta = prestaPelo(l),
    // mientras no llega el peinado prestado, se queda el propio
    peinado = presta ? (X && masks.has(presta) ? presta : '') : (l.peinado ?? '')
  if (peinado || l.barba !== undefined) peina()
  if (l.gorro) {
    const mujer = /Female/.test(cab)
    for (const m of body.parent!.children as THREE.SkinnedMesh[])
      if (m.isSkinnedMesh && m !== body && m.visible && m.geometry.index?.count) {
        m.geometry = aplasta(m.geometry, mideCara(m, C.dim.eye, mujer), GORRO.borde, GORRO.pelo)
        trash.push(m.geometry)
      }
  }
  complementos(l, C, bones, rest, trash, Math.max(0, w) * 0.05, /Female/.test(cab), contorno(body))
  return trash
  /** Cambia el pelo y la barba de la cabeza ya montada. */
  function peina() {
    const mujer = /Female/.test(cab),
      cabezas = body.parent!.children.filter(o => (o as THREE.SkinnedMesh).isSkinnedMesh && o !== body && o.visible) as THREE.SkinnedMesh[],
      propias = cab !== ropa && H ? cabezas.filter(m => !own.includes(m)) : own,
      cara = propias.find(m => kind(m) === 'head')
    if (!cara) return
    const c = mideCara(cara, C!.dim.eye, mujer),
      tono = t.hair ? lin(t.hair) : (C!.hair ?? C!.lock ?? [0.02, 0.015, 0.012]),
      barbaTono = l.barbaColor ? lin(l.barbaColor) : tono,
      sin = peinado === 'calvo' || peinado === 'rapado',
      D = peinado && !sin ? medidas?.[peinado] : undefined,
      piel = div(skin, C!.face),
      entero = cara.geometry,
      fuente = (H && cab !== ropa ? H : a).skinnedMeshes.find(m => kind(m) === 'head')!.material as THREE.Material,
      nueva = (de: THREE.SkinnedMesh, g: THREE.BufferGeometry, mat: THREE.Material, sk: THREE.Skeleton) => {
        const m = new THREE.SkinnedMesh(g, mat)
        m.castShadow = m.receiveShadow = true
        m.frustumCulled = false
        m.renderOrder = de.renderOrder
        m.position.copy(de.position)
        m.quaternion.copy(de.quaternion)
        m.scale.copy(de.scale)
        body.parent!.add(m)
        m.updateMatrixWorld(true)
        m.bind(sk, de.bindMatrix)
        trash.push(g, mat)
      }
    // rizar el pelo propio lo añade por encima, sin quitar nada
    const suyo = peinado === cab
    if (peinado && !suyo) {
      cara.geometry = rapa(entero, cab, masks.get(cab)!, c, sin ? 0 : 0.004)
      trash.push(cara.geometry)
      const i = cara.skeleton.bones.indexOf(bones.get('Head') as THREE.Bone)
      nueva(
        cara,
        cuero(i, c, sin ? 0.0025 : -0.0022),
        dye(fuente, cab, 'head', { skin: piel, pelo: { modo: peinado === 'calvo' ? 9 : 10, cara: c, tono, rizo: sin ? 0 : 1 } }),
        cara.skeleton,
      )
      for (const m of propias)
        if (kind(m) === 'opacity') {
          m.geometry = pestanas(m.geometry, cab, masks.get(cab)!, mideCara(m, C!.dim.eye, mujer))
          trash.push(m.geometry)
        }
    }
    set(
      cara,
      dye(fuente, cab, 'head', {
        skin: piel,
        hair: peinado && !suyo ? undefined : col(t.hair, C!.hair ?? C!.lock),
        pelo: {
          modo: peinado && !suyo ? (peinado === 'calvo' ? 1 : 2) : 0,
          cara: c,
          tono,
          rizo: peinado && !sin ? 1 : 0,
          barba: l.barba,
          barbaTono,
        },
      }),
    )
    if ((l.barba ?? 0) > 1) {
      const m = dye(fuente, cab, 'head', { skin: piel, pelo: { modo: 4, cara: c, tono, barba: l.barba, barbaTono } })
      nueva(cara, vello(entero, c, l.barba === 4 ? 0.0065 : 0.0045), m, cara.skeleton)
    }
    if (D && X && masks.has(peinado))
      for (const h of X.skinnedMeshes) {
        const part = kind(h) as 'head' | 'body' | 'opacity'
        if (part === 'body') continue
        const de = mideCara(
            X.skinnedMeshes.find(q => kind(q) === 'head')!,
            D.dim.eye,
            /Female/.test(peinado),
          ),
          propio = part === 'head' ? de : { ...de, ...mideCara(h, D.dim.eye, de.mujer) },
          sk = new THREE.Skeleton(
            h.skeleton.bones.map(b => (bones.get(short(b.name)) ?? bones.get('Head')!) as THREE.Bone),
            h.skeleton.boneInverses.map(x => x.clone()),
          ),
          ref = lum((part === 'head' ? (D.hair ?? D.lock) : (D.lock ?? D.hair)) ?? [0.05, 0.05, 0.05])
        trash.push(sk)
        nueva(
          h,
          peluca(h.geometry, peinado, masks.get(peinado)!, part, propio, c, l.rizo ?? 0),
          dye(h.material as THREE.Material, peinado, part, {
            skin: div(skin, D.face),
            hair: [tono, ref],
            pelo: { modo: part === 'head' ? 3 : 5, cara: propio, tono, rizo: l.rizo },
          }),
          sk,
        )
      }
  }
}
