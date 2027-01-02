/** Página del panel privado, en /admin. Exige usuario y contraseña antes de enseñar nada. */
import { cabeceras, puerta } from './_lib/acceso.js'
import { pagina } from './_lib/pagina.js'
import { variable } from './_lib/almacen.js'

const SEGURIDAD =
  "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"

export default {
  /** @param {Request} r */
  async fetch(r) {
    return (
      (await puerta(r)) ??
      new Response(pagina(variable('PANEL_AVISO')), {
        headers: cabeceras({ 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': SEGURIDAD }),
      })
    )
  },
}
