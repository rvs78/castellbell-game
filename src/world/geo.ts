/** Constructor de geometría low-poly con color por vértice: une muchas piezas en una sola malla. */
import * as THREE from 'three'
const _c = new THREE.Color(),
  _n = new THREE.Matrix3()
export class Geo {
  pos: number[] = []
  col: number[] = []
  idx: number[] = []
  nor: number[] = []
  uv: number[] = []
  skin: number[] = []
  lay: number[] = []
  /** Capa de textura + 1 para lo que se añada a partir de ahora; 0 = liso. */
  layer = 0
  constructor(private useNormal = true) {}
  get n() {
    return this.pos.length / 3
  }
  add(g: THREE.BufferGeometry, color: THREE.ColorRepresentation, m?: THREE.Matrix4, bone = 0) {
    const src = g.index ? g : g,
      p = src.getAttribute('position'),
      nr = src.getAttribute('normal'),
      base = this.n,
      v = new THREE.Vector3()
    _c.set(color)
    if (m) _n.getNormalMatrix(m)
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      if (m) v.applyMatrix4(m)
      this.pos.push(v.x, v.y, v.z)
      if (this.useNormal) {
        v.fromBufferAttribute(nr, i)
        if (m) v.applyMatrix3(_n).normalize()
        this.nor.push(v.x, v.y, v.z)
      }
      this.col.push(_c.r, _c.g, _c.b)
      this.skin.push(bone)
      this.lay.push(this.layer)
    }
    if (src.index) for (let i = 0; i < src.index.count; i++) this.idx.push(base + src.index.getX(i))
    else for (let i = 0; i < p.count; i++) this.idx.push(base + i)
    return this
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, c: THREE.ColorRepresentation, ry = 0, bone = 0, rx = 0, rz = 0) {
    return this.add(new THREE.BoxGeometry(w, h, d), c, mat(x, y, z, rx, ry, rz), bone)
  }
  cyl(r0: number, r1: number, h: number, x: number, y: number, z: number, c: THREE.ColorRepresentation, seg = 8, bone = 0, rx = 0, rz = 0) {
    return this.add(new THREE.CylinderGeometry(r0, r1, h, seg), c, mat(x, y, z, rx, 0, rz), bone)
  }
  ball(r: number, x: number, y: number, z: number, c: THREE.ColorRepresentation, sx = 1, sy = 1, sz = 1, bone = 0, det = 1) {
    return this.add(new THREE.IcosahedronGeometry(r, det), c, mat(x, y, z).scale(new THREE.Vector3(sx, sy, sz)), bone)
  }
  tri(a: number[], b: number[], c: number[], col: THREE.Color) {
    const o = this.n
    this.pos.push(...a, ...b, ...c)
    for (let i = 0; i < 3; i++) {
      this.col.push(col.r, col.g, col.b)
      this.lay.push(this.layer)
    }
    this.idx.push(o, o + 1, o + 2)
  }
  build() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3))
    if (this.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    if (this.lay.some(v => v)) g.setAttribute('lay', new THREE.Float32BufferAttribute(this.lay, 1))
    g.setIndex(this.idx)
    if (this.nor.length === this.pos.length) g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3))
    else g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
}
export function mat(x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
  return new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)
}
export const flat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.75 })
export const smooth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })
export const glow = new THREE.MeshBasicMaterial({ vertexColors: true })
