/** Datos del panel privado: quién juega ahora, lo último y los totales por día. Exige usuario y contraseña. */
import { almacen, configurado } from './_lib/almacen.js'
import { cabeceras, FALTA, puerta } from './_lib/acceso.js'
import { directo, lee } from './_lib/cuenta.js'

const PLAZOS = [1, 7, 30, 90]

export default {
  /** @param {Request} r */
  async fetch(r) {
    const no = await puerta(r)
    if (no) return no
    const json = cabeceras({ 'Content-Type': 'application/json; charset=utf-8' })
    if (!configurado()) return new Response(JSON.stringify({ error: FALTA }), { status: 503, headers: json })
    const q = new URL(r.url).searchParams,
      n = Number(q.get('dias'))
    try {
      const x = q.has('directo') ? await directo(almacen, Date.now()) : await lee(almacen, Date.now(), PLAZOS.includes(n) ? n : 30)
      return new Response(JSON.stringify(x), { headers: json })
    } catch (e) {
      console.error('panel', e instanceof Error ? e.message : e)
      return new Response(JSON.stringify({ error: 'No se ha podido leer el almacén de estadísticas. Inténtalo de nuevo en un momento.' }), {
        status: 502,
        headers: json,
      })
    }
  },
}
