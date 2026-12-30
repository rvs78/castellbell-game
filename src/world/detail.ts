/** Detalle cercano: follaje, hierba y balcones de forja, siempre en torno al jugador. */
import * as THREE from 'three'
import { WorldMap, rnd } from './map'
import { waterUniforms } from './town'

const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}
const cutout = (map: THREE.Texture, sway: number, o: THREE.MeshStandardMaterialParameters = {}) => {
  const m = new THREE.MeshStandardMaterial({
    map,
    vertexColors: true,
    alphaTest: 0.42,
    alphaToCoverage: true,
    side: THREE.DoubleSide,
    roughness: 0.85,
    ...o,
  })
  m.onBeforeCompile = s => {
    s.uniforms.uT = waterUniforms.uT
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { vec3 o=instanceMatrix[3].xyz; float k=${sway.toFixed(3)}*max(position.y,0.); transformed.x+=k*sin(uT*1.7+o.x*.6+o.z*.4+position.y); transformed.z+=k*.7*sin(uT*1.3+o.z*.7); }
      #endif`,
    )
    // la normal de las hojas es la de la copa, no la de la cartulina
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;',
    )
  }
  return m
}
let seed = 1
const R = () => rnd(seed++ * 3.77)
/** Lámina de hojas: ramillas de pino arriba, corteza abajo a la derecha. */
const leafTex = () =>
  canvasTex(512, 512, g => {
    g.clearRect(0, 0, 512, 512)
    for (let i = 0; i < 95; i++) {
      const a = R() * 6.28,
        d = Math.sqrt(R()) * 178,
        x = 256 + Math.cos(a) * d,
        y = 226 + Math.sin(a) * d * 0.9,
        r = 24 + R() * 24,
        l = 30 + R() * 34
      for (let k = 0; k < 34; k++) {
        const b = R() * 6.28
        g.strokeStyle = `hsl(${78 + R() * 26} ${26 + R() * 18}% ${l + R() * 16 - (y - 100) * 0.03}%)`
        g.lineWidth = 2 + R() * 1.8
        g.beginPath()
        g.moveTo(x, y)
        g.quadraticCurveTo(x + Math.cos(b) * r * 0.6, y + Math.sin(b) * r * 0.6 - 5, x + Math.cos(b) * r, y + Math.sin(b) * r)
        g.stroke()
      }
    }
    g.fillStyle = '#8d7a68'
    g.fillRect(448, 448, 64, 64)
    for (let i = 0; i < 130; i++) {
      g.fillStyle = `hsl(24 ${14 + R() * 14}% ${22 + R() * 38}%)`
      g.fillRect(448 + R() * 60, 448 + R() * 60, 3 + R() * 4, 6 + R() * 12)
    }
  })
const leaves = cutout(leafTex(), 0.006)
function tree(cards: number, big: number, seg: number) {
  const pos: number[] = [],
    nor: number[] = [],
    uv: number[] = [],
    col: number[] = [],
    idx: number[] = [],
    C = new THREE.Vector3(0, 4.25, 0)
  seed = 40
  const v = (p: THREE.Vector3, n: THREE.Vector3, a: number, b: number, k: number) => {
    pos.push(p.x, p.y, p.z)
    nor.push(n.x, n.y, n.z)
    uv.push(a, b)
    col.push(k, k, k)
  }
  for (let i = 0; i <= 3; i++)
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * 6.283,
        h = (i / 3) * 4.3,
        r = 0.2 - (0.13 * i) / 3,
        bx = Math.sin(h * 0.7) * 0.14
      v(
        new THREE.Vector3(Math.cos(a) * r + bx, h, Math.sin(a) * r),
        new THREE.Vector3(Math.cos(a), 0, Math.sin(a)),
        0.885 + 0.1 * (j / seg),
        0.01 + (0.1 * i) / 3,
        0.8,
      )
      if (i && j) {
        const o = i * (seg + 1) + j
        idx.push(o, o - seg - 1, o - 1, o - 1, o - seg - 1, o - seg - 2)
      }
    }
  for (let i = 0; i < cards; i++) {
    const a = i * 2.4,
      t = cards > 1 ? i / (cards - 1) : 0.5,
      y = 1 - 2 * t,
      rr = Math.sqrt(1 - y * y),
      c = new THREE.Vector3(Math.cos(a) * rr * 1.25, 4.25 + y * 1.05, Math.sin(a) * rr * 1.25),
      q = new THREE.Quaternion().setFromEuler(new THREE.Euler((R() - 0.5) * 1.5, a + R() * 2, (R() - 0.5) * 1.2)),
      s = big * (0.85 + R() * 0.35),
      o = pos.length / 3
    for (const [e, f] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const p = new THREE.Vector3(e * s, f * s * 0.82, 0).applyQuaternion(q).add(c),
        n = p
          .clone()
          .sub(C)
          .setY((p.y - C.y) * 1.3 + 0.5)
          .normalize()
      v(p, n, 0.5 + e * 0.42, 0.56 + f * 0.42, 0.5 + 0.5 * THREE.MathUtils.clamp((p.y - 2.7) / 2.6, 0, 1))
    }
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeBoundingSphere()
  return g
}
export const flora = { mat: leaves, near: tree(26, 1.25, 7), far: tree(7, 1.95, 3) }

/** Matas de hierba alrededor del jugador. */
export class Grass {
  mesh: THREE.InstancedMesh
  private x = 1e9
  private z = 1e9
  private q = -1
  constructor(private map: WorldMap) {
    seed = 900
    const t = canvasTex(256, 128, g => {
      for (let i = 0; i < 120; i++) {
        const x = 8 + R() * 240,
          h = 40 + R() * 80,
          b = (R() - 0.5) * 46
        g.fillStyle = `hsl(${66 + R() * 30} ${22 + R() * 18}% ${28 + R() * 26}%)`
        g.beginPath()
        g.moveTo(x - 2.6, 128)
        g.quadraticCurveTo(x + b * 0.3, 128 - h * 0.6, x + b, 128 - h)
        g.quadraticCurveTo(x + b * 0.3 + 3, 128 - h * 0.6, x + 2.6, 128)
        g.fill()
      }
    })
    const pos: number[] = [],
      nor: number[] = [],
      uv: number[] = [],
      col: number[] = [],
      idx: number[] = []
    for (let k = 0; k < 3; k++) {
      const a = k * 1.047,
        c = Math.cos(a) * 0.5,
        s = Math.sin(a) * 0.5,
        o = k * 4
      for (const [e, f] of [
        [-1, 0],
        [1, 0],
        [1, 1],
        [-1, 1],
      ]) {
        pos.push(c * e, f * 0.5, s * e)
        nor.push(0, 1, 0)
        uv.push((e + 1) / 2, f)
        const v = f ? 1 : 0.55
        col.push(v, v, v)
      }
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.setIndex(idx)
    this.mesh = new THREE.InstancedMesh(g, cutout(t, 0.12), 1500)
    this.mesh.frustumCulled = false
    this.mesh.receiveShadow = true
    this.mesh.count = 0
  }
  update(x: number, z: number, quality: number) {
    if (Math.hypot(x - this.x, z - this.z) < 4 && quality === this.q) return
    this.x = x
    this.z = z
    this.q = quality
    const D = [0, 18, 28][quality],
      S = [2, 1.15, 0.95][quality],
      m = new THREE.Matrix4(),
      p = new THREE.Vector3(),
      q = new THREE.Quaternion(),
      s = new THREE.Vector3(),
      up = new THREE.Vector3(0, 1, 0),
      c = new THREE.Color()
    let n = 0
    for (let i = Math.floor((x - D) / S); i <= (x + D) / S && n < 1500; i++)
      for (let j = Math.floor((z - D) / S); j <= (z + D) / S && n < 1500; j++) {
        const r = rnd(i * 1.31 + j * 7.17),
          px = (i + r) * S,
          pz = (j + rnd(i * 5.1 + j * 2.3)) * S,
          d = Math.hypot(px - x, pz - z)
        if (d > D || r < 0.12) continue
        const k = this.map.classAt(px, pz)
        if (
          (k !== 0 && k !== 1 && k !== 5) ||
          (this.map.fino?.en(px, pz) &&
            (this.map.deckAt(px, pz) > 0 || this.map.water(px, pz) !== null || this.map.fino.roca(px, pz) > 0.4)) ||
          this.map.classAt(px + 1.6, pz) === 7 ||
          this.map.classAt(px - 1.6, pz) === 7 ||
          this.map.classAt(px, pz + 1.6) === 7 ||
          this.map.classAt(px, pz - 1.6) === 7
        )
          continue
        const h = (0.5 + rnd(i * 9.7 + j) * 0.9) * Math.min(1, (D - d) / 5)
        p.set(px, this.map.terrain(px, pz) - 0.03, pz)
        q.setFromAxisAngle(up, r * 6.28)
        s.set(1 + r * 0.4, h, 1 + r * 0.4)
        this.mesh.setMatrixAt(n, m.compose(p, q, s))
        const t = rnd(i * 3.3 + j * 4.4)
        this.mesh.setColorAt(n++, c.setRGB(0.62 + t * 0.25, 0.72 + t * 0.1, 0.55))
      }
    this.mesh.count = n
    this.mesh.visible = n > 0
    this.mesh.instanceMatrix.needsUpdate = true
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true
  }
}

/** Balcones: losa de piedra y barandilla de forja en las casas próximas. */
export class Balconies {
  group = new THREE.Group()
  private slab: THREE.InstancedMesh
  private rail: THREE.InstancedMesh
  private x = 1e9
  private z = 1e9
  private q = -1
  constructor(
    map: WorldMap,
    private list: number[],
  ) {
    // descarta los que chocarían con la casa vecina
    this.list = []
    for (let i = 0; i < list.length; i += 4) {
      const [x, y, z, a] = list.slice(i, i + 4),
        nx = Math.sin(a),
        nz = Math.cos(a),
        o = [-0.8, 0, 0.8].some(u => map.blocked(x + nx * 0.75 + nz * u, z + nz * 0.75 - nx * u, 0.15, y))
      if (!o && y > map.terrain(x + nx, z + nz) + 2.3) this.list.push(x, y, z, a)
    }
    const t = canvasTex(256, 128, g => {
      g.fillStyle = '#17181a'
      g.fillRect(0, 0, 256, 11)
      g.fillRect(0, 112, 256, 9)
      for (let i = 0; i < 16; i++) {
        g.fillRect(i * 16 + 5, 0, 5, 128)
        if (i % 2) {
          g.beginPath()
          g.arc(i * 16 + 7, 62, 7, 0, 7)
          g.lineWidth = 3
          g.strokeStyle = '#17181a'
          g.stroke()
        }
      }
    })
    const W = 0.82,
      D = 0.55,
      s = new THREE.BoxGeometry(W * 2 + 0.1, 0.11, D + 0.05).translate(0, -0.03, D / 2),
      a = new THREE.PlaneGeometry(W * 2, 1),
      f = a.clone().translate(0, 0.52, D),
      l = new THREE.PlaneGeometry(D, 1),
      uv = l.getAttribute('uv') as THREE.BufferAttribute
    for (let i = 0; i < 4; i++) uv.setX(i, uv.getX(i) * 0.32)
    const parts = [
        f,
        l
          .clone()
          .rotateY(Math.PI / 2)
          .translate(W, 0.52, D / 2),
        l
          .clone()
          .rotateY(-Math.PI / 2)
          .translate(-W, 0.52, D / 2),
      ],
      P: number[] = [],
      N: number[] = [],
      U: number[] = [],
      I: number[] = []
    for (const g of parts) {
      const o = P.length / 3
      P.push(...g.getAttribute('position').array)
      N.push(...g.getAttribute('normal').array)
      U.push(...g.getAttribute('uv').array)
      I.push(...Array.from(g.index!.array, v => v + o))
    }
    const r = new THREE.BufferGeometry()
    r.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
    r.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3))
    r.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2))
    r.setIndex(I)
    this.slab = new THREE.InstancedMesh(s, new THREE.MeshStandardMaterial({ color: '#a59a88', roughness: 0.9 }), 220)
    this.rail = new THREE.InstancedMesh(
      r,
      new THREE.MeshStandardMaterial({
        map: t,
        alphaTest: 0.4,
        alphaToCoverage: true,
        side: THREE.DoubleSide,
        roughness: 0.5,
        metalness: 0.4,
      }),
      220,
    )
    for (const m of [this.slab, this.rail]) {
      m.castShadow = true
      m.receiveShadow = true
      m.frustumCulled = false
      m.count = 0
      this.group.add(m)
    }
  }
  update(x: number, z: number, quality: number) {
    if (Math.hypot(x - this.x, z - this.z) < 12 && quality === this.q) return
    this.x = x
    this.z = z
    this.q = quality
    const L = this.list,
      near: [number, number][] = [],
      D = [45, 75, 110][quality]
    for (let i = 0; i < L.length; i += 4) {
      const d = Math.hypot(L[i] - x, L[i + 2] - z)
      if (d < D) near.push([d, i])
    }
    near.sort((a, b) => a[0] - b[0])
    const m = new THREE.Matrix4(),
      n = Math.min(near.length, 220)
    for (let k = 0; k < n; k++) {
      const i = near[k][1]
      m.makeRotationY(L[i + 3]).setPosition(L[i], L[i + 1], L[i + 2])
      this.slab.setMatrixAt(k, m)
      this.rail.setMatrixAt(k, m)
    }
    for (const o of [this.slab, this.rail]) {
      o.count = n
      o.instanceMatrix.needsUpdate = true
    }
  }
}
