/** Árboles del pueblo y del bosque. Un mismo esqueleto da tres mallas: con ramas y ramillas para los que se tienen al lado, media y lejana. */
import * as THREE from 'three'
import { Malla } from './fractal'
import { waterUniforms } from './town'

const V = THREE.Vector3
let s = 40
const R = () => {
  s = (s * 16807) % 2147483647
  return s / 2147483647
}
const LADO = 1024
/** Dibujo de cada especie en media lámina: arriba la copa tupida, debajo la ramilla y, a su derecha, la corteza. */
const COPA = [0, 0, 512, 512],
  RAMILLA = [0, 512, 392, 392],
  CORTEZA = [400, 516, 104, 504]
function lamina() {
  const c = document.createElement('canvas')
  c.width = c.height = LADO
  const g = c.getContext('2d')!,
    hoja = (x: number, y: number, a: number, l: number, w: number, h: number, q: number, k: number) => {
      const X = x + Math.cos(a) * l,
        Y = y + Math.sin(a) * l,
        nx = -Math.sin(a) * w,
        ny = Math.cos(a) * w,
        mx = x + Math.cos(a) * l * 0.42,
        my = y + Math.sin(a) * l * 0.42
      // media hoja más clara que la otra: así se lee el nervio
      for (const e of [-1, 1]) {
        g.fillStyle = `hsl(${h} ${q}% ${k + e * 4}%)`
        g.beginPath()
        g.moveTo(x, y)
        g.quadraticCurveTo(mx + nx * e, my + ny * e, X, Y)
        g.fill()
      }
    },
    acicula = (x: number, y: number, n: number, r: number, k: number) => {
      for (let i = 0; i < n; i++) {
        const a = R() * 6.283,
          l = r * (0.7 + R() * 0.3)
        g.strokeStyle = `hsl(${74 + R() * 18} ${24 + R() * 12}% ${k + R() * 12}%)`
        g.lineWidth = 1.7
        g.beginPath()
        g.moveTo(x, y)
        g.quadraticCurveTo(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.6 - 3, x + Math.cos(a) * l, y + Math.sin(a) * l)
        g.stroke()
      }
    }
  for (const pino of [0, 1]) {
    const x0 = pino * 512,
      caja = ([x, y, w, h]: number[]) => {
        g.save()
        g.beginPath()
        g.rect(x0 + x + 2, y + 2, w - 4, h - 4)
        g.clip()
      }
    // copa: primero lo hondo y oscuro, encima lo claro
    caja(COPA)
    for (let i = 0, n = pino ? 190 : 1500; i < n; i++) {
      const t = i / n,
        a = R() * 6.283,
        d = Math.sqrt(R()) * (pino ? 168 : 180) * (1 - 0.12 * Math.sin(a * 5 + 1) - 0.08 * Math.sin(a * 9)),
        x = x0 + 256 + Math.cos(a) * d,
        y = 256 + Math.sin(a) * d
      if (pino) acicula(x, y, 24, 34 + R() * 12, 20 + t * 24 - (y - 256) * 0.02)
      else hoja(x, y, a + (R() - 0.5) * 2.6, 24 + R() * 14, 8 + R() * 4, 78 + R() * 18, 28 + R() * 12, 20 + t * 27 - (y - 256) * 0.025)
    }
    g.restore()
    // ramilla: tallos que salen del centro, con hojas o penachos
    caja(RAMILLA)
    const cx = x0 + 196,
      cy = 708
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4 + R() * 0.5,
        l = 95 + R() * 80,
        ex = cx + Math.cos(a) * l,
        ey = cy + Math.sin(a) * l
      g.strokeStyle = '#54452f'
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(cx, cy)
      g.lineTo(ex, ey)
      g.stroke()
      for (let t = 0.24; t <= 1.01; t += pino ? 0.19 : 0.125) {
        const x = cx + Math.cos(a) * l * t,
          y = cy + Math.sin(a) * l * t
        if (pino) acicula(x, y, 24, 30, 30 + t * 10)
        else
          for (const e of [-1, 1])
            hoja(x, y, a + e * (0.5 + R() * 0.6), 34 + R() * 16, 12 + R() * 6, 78 + R() * 18, 30 + R() * 10, 33 + R() * 16)
      }
    }
    g.restore()
    // corteza: placas alargadas y surcos
    caja(CORTEZA)
    const [bx, by, bw, bh] = CORTEZA
    g.fillStyle = pino ? '#4a3a2f' : '#57504a'
    g.fillRect(x0 + bx, by, bw, bh)
    for (let i = 0; i < 420; i++) {
      g.fillStyle = pino
        ? `hsl(${18 + R() * 10} ${14 + R() * 10}% ${26 + R() * 24}%)`
        : `hsl(${32 + R() * 12} ${6 + R() * 9}% ${36 + R() * 26}%)`
      g.fillRect(x0 + bx + R() * bw, by + R() * bh, 5 + R() * 9, 12 + R() * 26)
    }
    g.restore()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** Hojas recortadas, mates y traslúcidas a contraluz. El color de cada ejemplar no es un color: lleva la especie (0 frondoso, 1 pino), el tono y lo seco. */
function follaje() {
  const m = new THREE.MeshStandardMaterial({
    map: lamina(),
    vertexColors: true,
    alphaTest: 0.42,
    alphaToCoverage: true,
    side: THREE.DoubleSide,
    roughness: 0.85,
  })
  m.onBeforeCompile = q => {
    q.uniforms.uT = waterUniforms.uT
    q.vertexShader = q.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uT;varying vec3 vMira;')
      .replace(
        '#include <color_vertex>',
        `vColor=vec4(color,1.);
        #ifdef USE_INSTANCING_COLOR
        vMapUv.x+=.5*instanceColor.r;vColor.rgb*=instanceColor.g*mix(vec3(1.),vec3(1.22,1.02,.72),instanceColor.b);
        #endif`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vMira=vec3(0.);
        #ifdef USE_INSTANCING
        { vec4 o=modelMatrix*instanceMatrix*vec4(position,1.); float k=.006*max(position.y,0.);
          transformed.x+=k*sin(uT*1.7+instanceMatrix[3].x*.6+instanceMatrix[3].z*.4+position.y); transformed.z+=k*.7*sin(uT*1.3+instanceMatrix[3].z*.7+position.x); vMira=o.xyz-cameraPosition; }
        #endif`,
      )
    q.fragmentShader = q.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMira;')
      // de lejos la lámina se promedia con lo transparente: se le devuelve el color y se compensa lo que pierde de tupida
      .replace(
        '#include <map_fragment>',
        `{ vec4 h=texture2D(map,vMapUv);vec2 dx=dFdx(vMapUv)*${LADO}.,dy=dFdy(vMapUv)*${LADO}.;
          diffuseColor*=vec4(h.rgb/max(h.a,.12),min(1.,h.a*(1.+.3*max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy)))))));}`,
      )
      // la normal de las hojas es la de la copa, no la de la cartulina
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        reflectedLight.directSpecular*=.12;
        #if NUM_DIR_LIGHTS > 0
        reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.1,1.1,.6)*directionalLights[0].color*pow(max(dot((viewMatrix*vec4(normalize(vMira+1e-5),0.)).xyz,directionalLights[0].direction),0.),4.)*.07;
        #endif`,
      )
  }
  return m
}

interface Rama {
  a: THREE.Vector3
  b: THREE.Vector3
  r0: number
  r1: number
  n: number
}
/** Tronco, cuatro ramas, dos o tres por cada una y sus ramillas: la copa queda entre 2 y 6,4 m de altura. */
function esqueleto() {
  const ramas: Rama[] = [],
    puntas: THREE.Vector3[] = [],
    C = new V(0, 4.25, 0),
    crece = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, n: number) => {
      ramas.push({ a, b, r0, r1, n })
      if (n === 3) {
        puntas.push(b)
        return
      }
      const hijas = n === 1 ? 3 : 2,
        fuera = b.clone().sub(C).normalize()
      for (let i = 0; i < hijas; i++) {
        const d = new V(R() - 0.5, R() - 0.35, R() - 0.5).normalize().multiplyScalar(0.8).add(fuera)
        d.setY(Math.max(d.y, -0.15)).normalize()
        crece(b, b.clone().addScaledVector(d, n === 1 ? 0.62 + R() * 0.25 : 0.4 + R() * 0.2), r1, r1 * 0.6, n + 1)
      }
    },
    cruz = new V(0.16, 2.5, 0.06)
  s = 40
  ramas.push(
    { a: new V(0, -0.3, 0), b: new V(0.12, 1.2, -0.04), r0: 0.23, r1: 0.165, n: 0 },
    { a: new V(0.12, 1.2, -0.04), b: cruz, r0: 0.165, r1: 0.125, n: 0 },
  )
  for (let i = 0; i < 5; i++) {
    const t = i * 1.2566 + R() * 0.5,
      arriba = i === 4
    crece(cruz, arriba ? new V(0.1, 4.7, 0) : new V(Math.cos(t) * 0.85, 3.35 + R() * 0.8, Math.sin(t) * 0.85), 0.095, 0.05, 1)
  }
  return { ramas, puntas, C }
}
/** `ramillas`: cartas por punta con el dibujo fino. `copas`: cartas con el dibujo tupido. `hasta`: última categoría de rama que se modela. */
function arbol(o: { ramillas: number; copas: number; ancho: number; hasta: number; lados: number }) {
  const { ramas, puntas, C } = esqueleto(),
    m = new Malla(),
    uv = (k: number[], e: number, f: number): [number, number] => [
      (k[0] + 4 + e * (k[2] - 8)) / LADO,
      1 - (k[1] + 4 + f * (k[3] - 8)) / LADO,
    ],
    carta = (p: THREE.Vector3, lado: number, celda: number[]) => {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler((R() - 0.5) * 1.7, R() * 6.283, (R() - 0.5) * 1.5)),
        i = m.n
      for (const [e, f] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const v = new V((e * lado) / 2, (f * lado) / 2, 0).applyQuaternion(q).add(p),
          n = v.clone().sub(C),
          // por dentro y por debajo de la copa llega menos luz
          luz = 0.42 + 0.58 * THREE.MathUtils.clamp(n.length() / 2.3 / 1.6 + (v.y - 2.6) / 6.5, 0, 1)
        m.v(v, n.setY(n.y * 1.25 + 0.5).normalize(), ...uv(celda, e * 0.5 + 0.5, 0.5 - f * 0.5), luz)
      }
      m.idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
    }
  s = 91
  for (const r of ramas) {
    if (r.n > o.hasta) continue
    const lados = Math.max(3, o.lados - r.n * 2),
      i = m.n
    m.tubo(r.a, r.b, r.r0, r.r1, lados, r.n ? 0.62 : 0.85, 0, 0, 0)
    // la corteza no se repite: cada tramo coge su trozo de lámina
    for (let k = i; k < m.n; k++) {
      const v = k - i,
        [a, b] = uv(CORTEZA, (v % (lados + 1)) / lados, v > lados ? 0.05 + r.n * 0.1 : 0.4 + r.n * 0.15)
      m.uv[k * 2] = a
      m.uv[k * 2 + 1] = b
    }
  }
  for (const p of puntas)
    for (let k = 0; k < o.ramillas; k++)
      carta(p.clone().add(new V(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(k ? 0.75 : 0.1)), o.ancho * (0.85 + R() * 0.3), RAMILLA)
  for (let k = 0; k < o.copas; k++) {
    const y = 1 - (2 * (k + 0.5)) / o.copas,
      r = Math.sqrt(1 - y * y),
      l = o.ramillas ? 1 : 1.2
    carta(new V(Math.cos(k * 2.4) * r * l, C.y + y * l * 0.85, Math.sin(k * 2.4) * r * l), o.ramillas ? 2 : o.copas > 9 ? 2.3 : 3.5, COPA)
  }
  const g = m.hecha()
  g.deleteAttribute('aire')
  return g
}
export const flora = {
  mat: follaje(),
  /** Con ramillas: solo para los pocos que se tienen al lado. */ fino: arbol({ ramillas: 2, copas: 22, ancho: 1.3, hasta: 2, lados: 8 }),
  near: arbol({ ramillas: 0, copas: 22, ancho: 0, hasta: 1, lados: 5 }),
  far: arbol({ ramillas: 0, copas: 7, ancho: 0, hasta: 0, lados: 3 }),
}
