/** Versión sencilla de las personas lejanas: los mismos vértices, esqueleto y texturas, con la cuarta parte de los triángulos. */
import * as THREE from 'three'
import { nivel } from '../world/geo'

type Simplificador = typeof import('three/examples/jsm/libs/meshopt_simplifier.module.js').MeshoptSimplifier
let S: Simplificador | null = null
/** Descarga el simplificador. Si no está disponible, todo se dibuja completo. */
export async function preparaLigera() {
  try {
    const m = (await import('three/examples/jsm/libs/meshopt_simplifier.module.js')).MeshoptSimplifier
    await m.ready
    if (m.supported) S = m
  } catch {
    /* sin versión sencilla */
  }
}
/** Distancia a la que se pasa a la versión sencilla, por calidad; para volver a la completa hay que acercarse 3 m más. */
export const LEJOS = [25, 25, 50]
const PARTE = 0.25,
  ERROR = 0.05
/** Longitud de la lista completa: detrás de ella, el índice puede llevar la sencilla. */
export const entera = (g: THREE.BufferGeometry): number => g.userData.entera ?? g.index?.count ?? 0

/** Añade la versión sencilla al final del índice. Se calcula una vez por geometría. */
export function aligera(g: THREE.BufferGeometry) {
  if (!S || !g.index || g.userData.entera !== undefined) return
  const I = Uint32Array.from(g.index.array),
    p = g.getAttribute('position'),
    P = new Float32Array(p.count * 3)
  if (I.length < 300) return
  for (let i = 0; i < p.count; i++) {
    P[i * 3] = p.getX(i)
    P[i * 3 + 1] = p.getY(i)
    P[i * 3 + 2] = p.getZ(i)
  }
  const [L] = S.simplify(I, P, 3, Math.floor((I.length * PARTE) / 3) * 3, ERROR, [])
  if (!L.length || L.length > I.length * 0.9) return
  const J = p.count > 65535 ? new Uint32Array(I.length + L.length) : new Uint16Array(I.length + L.length)
  J.set(I)
  J.set(L, I.length)
  g.setIndex(new THREE.BufferAttribute(J, 1))
  g.userData = { ...g.userData, entera: I.length }
  g.setDrawRange(0, I.length)
}
const sencilla = (g: THREE.BufferGeometry) => {
    const n = g.userData.entera
    if (n !== undefined) g.setDrawRange(n, g.index!.count - n)
  },
  completa = (g: THREE.BufferGeometry) => {
    if (g.userData.entera !== undefined) g.setDrawRange(0, g.userData.entera)
  }
/** Cada malla elige su versión justo antes de dibujarse: la geometría la comparten personas a distinta distancia. */
export function eligeVersion(m: THREE.Mesh, lejos: () => boolean, protagonista: boolean) {
  m.onBeforeRender = (_r, _s, _c, g) => {
    if (lejos()) sencilla(g)
  }
  m.onAfterRender = (_r, _s, _c, g) => completa(g)
  m.onBeforeShadow = (_r, _o, _c, _s, g) => {
    if (!protagonista && (nivel.q < 2 || lejos())) sencilla(g)
  }
  m.onAfterShadow = (_r, _o, _c, _s, g) => completa(g)
}
