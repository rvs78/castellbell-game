/** Lo que usa el juego del simplificador incluido en three, que llega sin tipos. */
declare module 'three/examples/jsm/libs/meshopt_simplifier.module.js' {
  export const MeshoptSimplifier: {
    supported: boolean
    ready: Promise<void>
    simplify(
      indices: Uint32Array,
      positions: Float32Array,
      stride: number,
      target: number,
      error: number,
      flags?: string[],
    ): [Uint32Array, number]
  }
}
