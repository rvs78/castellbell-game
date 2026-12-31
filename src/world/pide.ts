/** Archivos de la portada: index.html ya los ha pedido al abrir la página. Si aquello falló, se piden otra vez. */
export async function pide(ruta: string): Promise<ArrayBuffer> {
  const P = (globalThis as unknown as { pedido?: Record<string, Promise<Response>> }).pedido,
    antes = P?.[ruta]
  if (antes) {
    delete P[ruta]
    try {
      const r = await antes
      if (r.ok) return await r.arrayBuffer()
    } catch {
      /* se cortó: sigue abajo */
    }
  }
  const r = await fetch(import.meta.env.BASE_URL + ruta)
  if (!r.ok) throw new Error(`No se pudo cargar ${ruta}`)
  return r.arrayBuffer()
}
