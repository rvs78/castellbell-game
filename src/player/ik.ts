/** Cinemática inversa de dos huesos: lleva manos y pies a un punto de apoyo. Todo en coordenadas del mundo. */
import * as THREE from 'three'
import type { Apoyo } from '../vehicles/bikes'

const v = () => new THREE.Vector3(),
  q = () => new THREE.Quaternion(),
  A = v(),
  B = v(),
  C = v(),
  D = v(),
  P = v(),
  M = v(),
  R = q(),
  W = q(),
  X = v(),
  Y = v(),
  Z = v(),
  m1 = new THREE.Matrix4(),
  m2 = new THREE.Matrix4()
/** Aplica a un hueso un giro expresado en el mundo. */
function gira(o: THREE.Object3D, d: THREE.Quaternion) {
  o.parent!.getWorldQuaternion(W)
  o.quaternion.premultiply(W.clone().invert().multiply(d).multiply(W))
  o.updateWorldMatrix(false, true)
}
function hacia(o: THREE.Object3D, desde: THREE.Vector3, a: THREE.Vector3) {
  gira(o, R.setFromUnitVectors(X.copy(desde).normalize(), Y.copy(a).normalize()))
}
export function alcanza(a: THREE.Object3D, b: THREE.Object3D, c: THREE.Object3D, meta: THREE.Vector3, polo: THREE.Vector3) {
  a.getWorldPosition(A)
  b.getWorldPosition(B)
  c.getWorldPosition(C)
  const la = A.distanceTo(B),
    lb = B.distanceTo(C)
  D.copy(meta).sub(A)
  const d = Math.max(Math.abs(la - lb) + 0.01, Math.min(la + lb - 0.003, D.length()))
  D.normalize()
  P.copy(polo).addScaledVector(D, -polo.dot(D)).normalize()
  const k = Math.max(-1, Math.min(1, (la * la + d * d - lb * lb) / (2 * la * d)))
  M.copy(D)
    .multiplyScalar(la * k)
    .addScaledVector(P, la * Math.sqrt(1 - k * k))
  hacia(a, B.sub(A).clone(), M.clone())
  b.getWorldPosition(B)
  c.getWorldPosition(C)
  hacia(b, C.sub(B).clone(), v().copy(A).addScaledVector(D, d).sub(B))
}
const marco = (m: THREE.Matrix4, f: THREE.Vector3, l: THREE.Vector3) => {
  Z.copy(f).normalize()
  X.copy(l).addScaledVector(Z, -l.dot(Z)).normalize()
  Y.crossVectors(Z, X)
  return m.makeBasis(X, Y, Z)
}
/** Mano sobre el puño, con la palma hacia abajo y los dedos cerrados. `s`: 1 izquierda, −1 derecha. */
function agarra(h: Map<string, THREE.Object3D>, l: string, s: number, giro: THREE.Quaternion) {
  const mano = h.get(`${l}_Hand`),
    med = h.get(`${l}_Finger2`),
    ind = h.get(`${l}_Finger1`),
    men = h.get(`${l}_Finger4`) ?? h.get(`${l}_Finger3`)
  if (!mano || !med || !ind || !men) return
  mano.getWorldPosition(A)
  const f0 = med.getWorldPosition(v()).sub(A),
    l0 = ind.getWorldPosition(v()).sub(men.getWorldPosition(v())),
    f1 = v().set(0, -0.28, 1).applyQuaternion(giro),
    l1 = v().set(-s, 0, 0.12).applyQuaternion(giro)
  marco(m1, f0, l0)
  marco(m2, f1, l1)
  gira(mano, q().setFromRotationMatrix(m2.multiply(m1.transpose())))
  const ej = v().set(1, 0, 0).applyQuaternion(giro)
  for (let i = 1; i < 5; i++)
    for (const [n, a] of [
      [`${i}`, 0.95],
      [`${i}1`, 1.15],
      [`${i}2`, 0.8],
    ] as const) {
      const o = h.get(`${l}_Finger${n}`)
      if (o) gira(o, q().setFromAxisAngle(ej, a))
    }
}
/** Coloca a una persona ya posada (cadera inclinada, brazos aproximados) sobre los apoyos del vehículo. `reposo`: orientación de los pies de pie. */
export function monta(
  raiz: THREE.Object3D,
  cuerpo: THREE.Object3D,
  h: Map<string, THREE.Object3D>,
  reposo: Map<string, THREE.Quaternion>,
  dedos: Map<string, THREE.Quaternion>,
  a: Apoyo,
) {
  const g = (n: string) => h.get(n)!,
    T = (p: THREE.Vector3, dx = 0, dy = 0, dz = 0) =>
      v()
        .set(p.x + dx, p.y + dy, p.z + dz)
        .applyMatrix4(raiz.matrixWorld)
  raiz.updateWorldMatrix(true, true)
  const c = raiz.worldToLocal(g('Pelvis').getWorldPosition(v()))
  cuerpo.position.add(a.cadera.clone().sub(c))
  cuerpo.updateWorldMatrix(false, true)
  const giro = raiz.getWorldQuaternion(q())
  for (const [n, d] of dedos) h.get(n)!.quaternion.copy(d)
  for (const [i, l, s] of [
    [0, 'L', 1],
    [1, 'R', -1],
  ] as const) {
    alcanza(
      g(`${l}_Thigh`),
      g(`${l}_Calf`),
      g(`${l}_Foot`),
      T(a.pies[i], 0, 0.095, -0.07),
      v()
        .set(s * 0.22, 0.25, 1)
        .applyQuaternion(giro),
    )
    const pie = g(`${l}_Foot`)
    pie.getWorldQuaternion(W)
    gira(
      pie,
      giro
        .clone()
        .multiply(reposo.get(`${l}_Foot`)!)
        .multiply(W.clone().invert()),
    )
    alcanza(
      g(`${l}_UpperArm`),
      g(`${l}_Forearm`),
      g(`${l}_Hand`),
      T(a.manos[i], s * 0.01, 0.045, -0.085),
      v()
        .set(s * 0.75, -0.7, -0.25)
        .applyQuaternion(giro),
    )
    agarra(h, l, s, giro)
  }
}
